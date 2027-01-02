//! Scene rendering, glass-bead planets, and the refractive "liquid glass" UI.
//!
//! Each frame the scene (planets, headline, icons, arrows) is drawn twice:
//! once into a small 1x (CSS-pixel) render target, and once straight to the
//! screen at full device resolution. The glass UI on top samples the small
//! copy (and a blurred version of it) through a curved-edge lens model, so
//! light bends around its rim the way it does through real rounded glass.
//! Drawing straight to the screen avoids a full-resolution offscreen pass and
//! copy, which is what dominates on 3x phone displays.
//!
//! The browser can't do this with CSS (backdrop-filter only blurs, and Safari
//! ignores SVG displacement filters there), which is why the glass lives in
//! the renderer and the HTML on top only carries text and icons.

use macroquad::miniquad::{BlendFactor, BlendState, BlendValue, Equation};
use macroquad::models::{Mesh, Vertex};
use macroquad::prelude::*;
use std::sync::atomic::{AtomicU32, Ordering};

/// Device px per CSS px for the screen pass, as an f32's bits (0 = unset).
/// The page lowers it below the display's pixel ratio to cap or adapt the
/// render resolution. miniquad reads its dpi scale once at startup, so the
/// renderer works in CSS px and takes the scale from here instead.
static RENDER_SCALE: AtomicU32 = AtomicU32::new(0);

pub fn set_render_scale(scale: f32) {
    RENDER_SCALE.store(if scale > 0.0 { scale } else { 0.0 }.to_bits(), Ordering::Relaxed);
}

pub fn render_scale() -> f32 {
    let s = f32::from_bits(RENDER_SCALE.load(Ordering::Relaxed));
    if s > 0.0 { s } else { screen_dpi_scale() }
}

/// The canvas size in CSS px, whatever its backing resolution.
pub fn view_size() -> Vec2 {
    // screen_width() is the backing size divided by miniquad's startup dpi.
    vec2(screen_width(), screen_height()) * (screen_dpi_scale() / render_scale())
}

/// Maps CSS px onto the whole screen, y down (the default camera assumes
/// miniquad's startup dpi, which no longer matches the backing size).
struct ScreenCamera(Mat4);

impl Camera for ScreenCamera {
    fn matrix(&self) -> Mat4 {
        self.0
    }
    fn depth_enabled(&self) -> bool {
        false
    }
    fn render_pass(&self) -> Option<RenderPass> {
        None
    }
    fn viewport(&self) -> Option<(i32, i32, i32, i32)> {
        None
    }
}

/// How a glass shape treats what's behind it.
#[derive(Clone, Copy)]
pub enum GlassStyle {
    /// Small controls: mostly clear, strong edge refraction.
    Clear,
    /// Text panels: frosted and dimmed so copy stays legible, softer edge.
    Frosted,
}

#[derive(Clone, Copy)]
pub struct GlassShape {
    pub center: Vec2,
    pub half: Vec2,
    pub radius: f32,
    pub alpha: f32,
    pub style: GlassStyle,
}

impl GlassStyle {
    /// (frost, darken, lift, refraction px). Packed into the vertex color.
    fn params(self) -> [f32; 4] {
        match self {
            GlassStyle::Clear => [0.32, 0.05, 0.04, 16.0],
            GlassStyle::Frosted => [1.0, 0.55, 0.04, 22.0],
        }
    }
}

const MAX_REFRACTION: f32 = 32.0;
const MAX_LIFT: f32 = 0.25;

/// A planet, drawn as a glass bead.
#[derive(Clone, Copy)]
pub struct Planet {
    pub center: Vec2,
    pub radius: f32,
    pub color: Color,
}

/// What the scene pass draws.
pub struct Scene<'a> {
    pub planets: &'a [Planet],
    /// Headline texture, where it goes (CSS px), and its opacity; drawn with
    /// difference blending.
    pub hero: Option<(&'a Texture2D, Rect, f32)>,
    /// Icon atlas (square cells, left to right) and each icon's rect + opacity.
    pub icons: Option<(&'a Texture2D, &'a [(Rect, f32)])>,
}

const VERTEX: &str = r#"#version 100
attribute vec3 position;
attribute vec2 texcoord;
attribute vec4 color0;
attribute vec4 normal;

varying vec2 v_pos;
varying vec2 v_uv;
varying vec4 v_color;
varying vec4 v_shape;

uniform mat4 Model;
uniform mat4 Projection;

void main() {
    gl_Position = Projection * Model * vec4(position, 1.0);
    v_pos = position.xy;
    v_uv = texcoord;
    v_color = color0 / 255.0;
    v_shape = normal;
}
"#;

const GLASS_FRAGMENT: &str = include_str!("../../site/src/scripts/sim/shaders/glass.glsl");

// Planets are simple glass beads: their own color with soft shading, a thin
// lit edge, and a faint inverted view of the headline/icons behind them
// (sampled straight from those textures, so the planets don't depend on a
// render of the scene they're part of).
const PLANET_FRAGMENT: &str = include_str!("../../site/src/scripts/sim/shaders/planet.glsl");

// Separable Gaussian, 9 taps folded into 5 using bilinear filtering.
const BLUR_FRAGMENT: &str = include_str!("../../site/src/scripts/sim/shaders/blur.glsl");

// 4 bilinear taps = a 4x4 box, so the quarter-res copy doesn't shimmer.
const DOWNSAMPLE_FRAGMENT: &str = include_str!("../../site/src/scripts/sim/shaders/downsample.glsl");

// White text drawn with this blends as `difference`, matching the
// `mix-blend-mode: difference` the HTML headline used to have.
const DIFFERENCE_FRAGMENT: &str = include_str!("../../site/src/scripts/sim/shaders/difference.glsl");

fn material(fragment: &str, uniforms: Vec<UniformDesc>, textures: Vec<String>, blend: Option<BlendState>) -> Material {
    load_material(
        ShaderSource::Glsl { vertex: VERTEX, fragment },
        MaterialParams {
            uniforms,
            textures,
            pipeline_params: PipelineParams {
                color_blend: blend,
                // Without a separate alpha state the color factors apply to
                // alpha too, which would punch holes in the opaque scene.
                alpha_blend: blend.map(|_| BlendState::new(Equation::Add, BlendFactor::Zero, BlendFactor::One)),
                ..Default::default()
            },
        },
    )
    .unwrap()
}

fn alpha_blend() -> Option<BlendState> {
    Some(BlendState::new(
        Equation::Add,
        BlendFactor::Value(BlendValue::SourceAlpha),
        BlendFactor::OneMinusValue(BlendValue::SourceAlpha),
    ))
}

/// Camera that maps `rect` onto the whole of `target`.
fn target_camera(target: &RenderTarget, rect: Rect) -> Camera2D {
    Camera2D {
        render_target: Some(target.clone()),
        ..Camera2D::from_display_rect(rect)
    }
}

/// Appends an axis-aligned quad carrying per-shape data in its vertices.
fn push_quad(vertices: &mut Vec<Vertex>, indices: &mut Vec<u16>, rect: Rect, uv: Vec2, color: [u8; 4], normal: Vec4) {
    let base = vertices.len() as u16;
    for (x, y) in [(rect.x, rect.y), (rect.right(), rect.y), (rect.right(), rect.bottom()), (rect.x, rect.bottom())] {
        vertices.push(Vertex { position: vec3(x, y, 0.0), uv, color, normal });
    }
    indices.extend_from_slice(&[base, base + 1, base + 2, base, base + 2, base + 3]);
}

/// macroquad batches at most 5000 indices per draw call; stay under it.
const MAX_QUADS_PER_MESH: usize = 800;

/// Draws quads through `mesh`, a staging buffer reused every frame so the
/// steady state allocates nothing.
fn draw_quads(mesh: &mut Mesh, vertices: &[Vertex], indices: &[u16]) {
    for (v, i) in vertices.chunks(MAX_QUADS_PER_MESH * 4).zip(indices.chunks(MAX_QUADS_PER_MESH * 6)) {
        let base = i[0];
        mesh.vertices.clear();
        mesh.vertices.extend_from_slice(v);
        mesh.indices.clear();
        mesh.indices.extend(i.iter().map(|x| x - base));
        draw_mesh(mesh);
    }
}

struct Targets {
    size: (u32, u32),
    scene: RenderTarget,
    blur_a: RenderTarget,
    blur_b: RenderTarget,
}

pub struct Compositor {
    targets: Option<Targets>,
    glass: Material,
    planet: Material,
    blur: Material,
    downsample: Material,
    difference: Material,
    empty: Texture2D,
    // Per-frame geometry, rebuilt in place to avoid reallocating.
    planet_vertices: Vec<Vertex>,
    planet_indices: Vec<u16>,
    glass_vertices: Vec<Vertex>,
    glass_indices: Vec<u16>,
    mesh: Mesh,
}

impl Compositor {
    pub fn new() -> Self {
        let planet_uniforms = ["HeroRect", "Icon0", "Icon1", "Icon2", "Icon3", "Icon4", "IconAlpha", "Params"]
            .iter()
            .map(|n| UniformDesc::new(n, UniformType::Float4))
            .collect();
        Self {
            targets: None,
            glass: material(
                GLASS_FRAGMENT,
                vec![UniformDesc::new("Screen", UniformType::Float4)],
                vec!["SceneTex".to_owned(), "BlurTex".to_owned()],
                alpha_blend(),
            ),
            planet: material(
                PLANET_FRAGMENT,
                planet_uniforms,
                vec!["HeroTex".to_owned(), "IconTex".to_owned()],
                alpha_blend(),
            ),
            blur: material(BLUR_FRAGMENT, vec![UniformDesc::new("Step", UniformType::Float2)], vec![], None),
            downsample: material(
                DOWNSAMPLE_FRAGMENT,
                vec![UniformDesc::new("Texel", UniformType::Float2)],
                vec![],
                None,
            ),
            difference: material(
                DIFFERENCE_FRAGMENT,
                vec![],
                vec![],
                Some(BlendState::new(
                    Equation::Add,
                    BlendFactor::OneMinusValue(BlendValue::DestinationColor),
                    BlendFactor::OneMinusValue(BlendValue::SourceColor),
                )),
            ),
            empty: Texture2D::from_rgba8(1, 1, &[0, 0, 0, 0]),
            planet_vertices: Vec::new(),
            planet_indices: Vec::new(),
            glass_vertices: Vec::new(),
            glass_indices: Vec::new(),
            mesh: Mesh { vertices: Vec::new(), indices: Vec::new(), texture: None },
        }
    }

    /// The glass source is rendered at 1 texel per CSS px: refraction
    /// compresses what it shows and the frosted part is blurred anyway, so
    /// full device resolution would only cost fill rate.
    fn ensure_targets(&mut self) {
        let view = view_size();
        let w = (view.x.round() as u32).max(1);
        let h = (view.y.round() as u32).max(1);
        if self.targets.as_ref().map_or(true, |t| t.size != (w, h)) {
            let scene = render_target(w, h);
            let (bw, bh) = ((w / 2).max(1), (h / 2).max(1));
            let blur_a = render_target(bw, bh);
            let blur_b = render_target(bw, bh);
            for t in [&scene, &blur_a, &blur_b] {
                t.texture.set_filter(FilterMode::Linear);
            }
            self.targets = Some(Targets { size: (w, h), scene, blur_a, blur_b });
        }
    }

    fn build_planet_geometry(&mut self, planets: &[Planet]) {
        self.planet_vertices.clear();
        self.planet_indices.clear();
        for pl in planets {
            let color: [u8; 4] = pl.color.into();
            let normal = vec4(pl.center.x, pl.center.y, pl.radius, 0.0);
            // One extra px so the antialiased edge isn't clipped.
            let r = pl.radius + 1.0;
            push_quad(
                &mut self.planet_vertices,
                &mut self.planet_indices,
                Rect::new(pl.center.x - r, pl.center.y - r, r * 2.0, r * 2.0),
                Vec2::ZERO,
                color,
                normal,
            );
        }
    }

    /// Draws the scene with the current camera. `scale` is device px per
    /// CSS px for the target (used for analytic antialiasing).
    fn draw_scene(&mut self, scene: &Scene, scale: f32, overlays: &dyn Fn()) {
        let (hero_tex, hero_rect, hero_alpha) = match scene.hero {
            Some((t, r, a)) => (t.clone(), vec4(r.x, r.y, r.w, r.h), a),
            None => (self.empty.clone(), Vec4::ZERO, 0.0),
        };
        let mut icon_rects = [Vec4::ZERO; 5];
        let mut icon_alpha = [0.0; 5];
        let mut icon_cells = 0.0;
        let icon_tex = match scene.icons {
            Some((t, slots)) => {
                for (i, (r, a)) in slots.iter().take(5).enumerate() {
                    icon_rects[i] = vec4(r.x, r.y, r.w, r.h);
                    icon_alpha[i] = *a;
                }
                icon_cells = (t.width() / t.height()).round();
                t.clone()
            }
            None => self.empty.clone(),
        };
        self.planet.set_texture("HeroTex", hero_tex);
        self.planet.set_texture("IconTex", icon_tex);
        self.planet.set_uniform("HeroRect", hero_rect);
        self.planet.set_uniform("Icon0", icon_rects[0]);
        self.planet.set_uniform("Icon1", icon_rects[1]);
        self.planet.set_uniform("Icon2", icon_rects[2]);
        self.planet.set_uniform("Icon3", icon_rects[3]);
        self.planet.set_uniform("Icon4", icon_rects[4]);
        self.planet.set_uniform("IconAlpha", vec4(icon_alpha[0], icon_alpha[1], icon_alpha[2], icon_alpha[3]));
        self.planet.set_uniform("Params", vec4(scale, hero_alpha, icon_cells, icon_alpha[4]));
        gl_use_material(&self.planet);
        draw_quads(&mut self.mesh, &self.planet_vertices, &self.planet_indices);
        gl_use_default_material();

        if let Some((tex, dest, alpha)) = scene.hero.filter(|h| h.2 > 0.0) {
            gl_use_material(&self.difference);
            draw_texture_ex(tex, dest.x, dest.y, Color::new(1.0, 1.0, 1.0, alpha), DrawTextureParams {
                dest_size: Some(dest.size()),
                ..Default::default()
            });
            gl_use_default_material();
        }
        if let Some((tex, slots)) = scene.icons {
            let cell = tex.height();
            for (i, &(dest, alpha)) in slots.iter().enumerate() {
                if alpha <= 0.0 {
                    continue;
                }
                draw_texture_ex(tex, dest.x, dest.y, Color::new(1.0, 1.0, 1.0, alpha), DrawTextureParams {
                    dest_size: Some(dest.size()),
                    source: Some(Rect::new(i as f32 * cell, 0.0, cell, cell)),
                    ..Default::default()
                });
            }
        }
        overlays();
    }

    /// Draw `src` into `dst` through `mat` (a full-target pass).
    fn pass(mat: &Material, src: &RenderTarget, dst: &RenderTarget) {
        set_camera(&target_camera(dst, Rect::new(0.0, 0.0, 1.0, 1.0)));
        gl_use_material(mat);
        draw_texture_ex(&src.texture, 0.0, 0.0, WHITE, DrawTextureParams {
            dest_size: Some(vec2(1.0, 1.0)),
            flip_y: true,
            ..Default::default()
        });
        gl_use_default_material();
    }

    /// Renders a frame: the scene to the screen, plus the glass on top.
    /// `overlays` draws anything else that belongs in the scene (arrows).
    /// Leaves a screen camera in CSS px active.
    pub fn render(&mut self, scene: &Scene, overlays: &dyn Fn(), shapes: &[GlassShape]) {
        self.ensure_targets();
        self.build_planet_geometry(scene.planets);
        let view = view_size();
        let (sw, sh) = (view.x, view.y);
        let scale = render_scale();
        let any_glass = shapes.iter().any(|s| s.alpha > 0.001);

        if any_glass {
            let targets = self.targets.as_ref().unwrap();
            let target_scale = targets.size.0 as f32 / sw;
            set_camera(&target_camera(&targets.scene, Rect::new(0.0, 0.0, sw, sh)));
            clear_background(BLACK);
            self.draw_scene(scene, target_scale, overlays);
            let targets = self.targets.as_ref().unwrap();

            // Half-res blurred copy for the frosted component. Two H+V
            // iterations with growing spread give a smooth, wide falloff.
            let (w, h) = targets.size;
            let small = targets.blur_a.texture.size();
            self.downsample.set_uniform("Texel", vec2(0.5 / w as f32, 0.5 / h as f32));
            Self::pass(&self.downsample, &targets.scene, &targets.blur_a);
            for spread in [1.0, 2.0] {
                self.blur.set_uniform("Step", vec2(spread / small.x, 0.0));
                Self::pass(&self.blur, &targets.blur_a, &targets.blur_b);
                self.blur.set_uniform("Step", vec2(0.0, spread / small.y));
                Self::pass(&self.blur, &targets.blur_b, &targets.blur_a);
            }
        }

        set_camera(&ScreenCamera(Mat4::orthographic_rh_gl(0.0, sw, sh, 0.0, -1.0, 1.0)));
        clear_background(BLACK);
        self.draw_scene(scene, scale, overlays);

        if !any_glass {
            return;
        }
        let mut vertices = std::mem::take(&mut self.glass_vertices);
        let mut indices = std::mem::take(&mut self.glass_indices);
        vertices.clear();
        indices.clear();
        for s in shapes.iter().filter(|s| s.alpha > 0.001) {
            let [frost, darken, lift, refraction] = s.style.params();
            let color = [
                (frost * 255.0) as u8,
                (darken * 255.0) as u8,
                (lift / MAX_LIFT * 255.0).min(255.0) as u8,
                (refraction / MAX_REFRACTION * 255.0).min(255.0) as u8,
            ];
            let normal = vec4(s.center.x, s.center.y, s.half.x, s.half.y);
            let uv = vec2(s.radius, s.alpha.clamp(0.0, 1.0));
            // Pad by a pixel so the antialiased silhouette isn't clipped.
            let rect = Rect::new(s.center.x - s.half.x - 1.0, s.center.y - s.half.y - 1.0, s.half.x * 2.0 + 2.0, s.half.y * 2.0 + 2.0);
            push_quad(&mut vertices, &mut indices, rect, uv, color, normal);
        }

        let targets = self.targets.as_ref().unwrap();
        self.glass.set_texture("SceneTex", targets.scene.texture.clone());
        self.glass.set_texture("BlurTex", targets.blur_a.texture.clone());
        self.glass.set_uniform("Screen", vec4(sw, sh, scale, 0.0));
        gl_use_material(&self.glass);
        draw_quads(&mut self.mesh, &vertices, &indices);
        gl_use_default_material();
        self.glass_vertices = vertices;
        self.glass_indices = indices;
    }
}

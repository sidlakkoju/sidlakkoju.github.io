#![cfg_attr(target_arch = "wasm32", no_main)]

#[cfg(not(target_arch = "wasm32"))]
mod glass;
#[cfg(not(target_arch = "wasm32"))]
mod native;
#[cfg(not(target_arch = "wasm32"))]
use native::window_conf;
#[cfg(target_arch = "wasm32")]
mod web;

use glam::{vec2, Vec2};
use quad_rand as rand;
use std::cell::RefCell;
use std::sync::atomic::{AtomicI32, Ordering};

// Gravitational constant — not the real one (6.674e-11).
// Tuned to make pixel-scale bodies behave visibly.
const G: f32 = 1000.0;

// Pause state shared between Rust (canvas button) and JS (DOM overlay button).
// JS reads this via window.wasm_exports.set_paused after wasm instantiates.
static PAUSED: AtomicI32 = AtomicI32::new(0);

/// Exported to JS so the DOM-level pause button can toggle physics.
#[no_mangle]
pub extern "C" fn set_paused(p: i32) {
    PAUSED.store(p, Ordering::Relaxed);
}

#[no_mangle]
pub extern "C" fn is_paused() -> i32 {
    PAUSED.load(Ordering::Relaxed)
}

// Simulation state lives in a thread-local so the exported functions below can
// read and edit it between frames. wasm is single-threaded and the main loop
// never holds the borrow across `next_frame().await`, so this can't conflict.
thread_local! {
    static WORLD: RefCell<World> = const { RefCell::new(World {
        bodies: Vec::new(),
        accels: Vec::new(),
        cx: 0.0,
        cy: 0.0,
        drag: Drag::None,
    }) };
}

// Body getters used by JS to position the per-body HTML controls each frame.
// Out-of-range indices return 0 rather than trapping.
fn with_body(i: i32, f: impl FnOnce(&Body) -> f32) -> f32 {
    WORLD.with_borrow(|w| w.bodies.get(i as usize).map(f).unwrap_or(0.0))
}

#[no_mangle]
pub extern "C" fn body_count() -> i32 {
    WORLD.with_borrow(|w| w.bodies.len() as i32)
}

#[no_mangle]
pub extern "C" fn body_x(i: i32) -> f32 {
    with_body(i, |b| b.pos.x)
}

#[no_mangle]
pub extern "C" fn body_y(i: i32) -> f32 {
    with_body(i, |b| b.pos.y)
}

#[no_mangle]
pub extern "C" fn body_radius(i: i32) -> f32 {
    with_body(i, |b| b.radius)
}

#[no_mangle]
pub extern "C" fn body_mass(i: i32) -> f32 {
    with_body(i, |b| b.mass)
}

#[no_mangle]
pub extern "C" fn add_body() {
    WORLD.with_borrow_mut(|w| w.add_body());
}

#[no_mangle]
pub extern "C" fn remove_body(i: i32) {
    WORLD.with_borrow_mut(|w| w.remove_body(i as usize));
}

/// 1 if a press at (x, y) (CSS px) would start dragging a body or a velocity
/// handle. The page uses it to decide whether a touch belongs to the sim or
/// should scroll the page.
#[no_mangle]
pub extern "C" fn grab_at(x: f32, y: f32) -> i32 {
    if PAUSED.load(Ordering::Relaxed) == 0 {
        return 0;
    }
    let p = vec2(x, y);
    WORLD.with_borrow(|w| {
        w.bodies
            .iter()
            .any(|b| hit_circle(velocity_tip(b), TIP_HIT_RADIUS, p) || hit_circle(b.pos, b.radius, p)) as i32
    })
}

/// `dir` is +1 or -1: one MASS_STEP up or down.
#[no_mangle]
pub extern "C" fn step_mass(i: i32, dir: i32) {
    WORLD.with_borrow_mut(|w| w.step_mass(i as usize, dir.signum() as f32 * MASS_STEP));
}

// Pixels drawn per velocity unit when rendering the velocity arrow. Also used
// inversely to convert a dragged tip position back into a velocity value.
const VEL_SCALE: f32 = 0.25;

// Radius (in pixels) of the grab handle at the velocity arrow tip.
const TIP_HIT_RADIUS: f32 = 14.0;

// Mass stepper ([-] 10000 [+]) drawn below each body when paused.
const BASE_MASS: f32 = 10000.0;
const BASE_RADIUS: f32 = 30.0;
const MASS_STEP: f32 = 1000.0;
const MASS_MIN: f32 = 100.0;
// Cycled through when the user adds bodies via the + button.
// const PALETTE: &[u32] = &[YELLOW, BLUE, RED, GREEN, PURPLE, ORANGE, PINK, SKYBLUE, LIME, GOLD];
const PALETTE: &[u32] = &[
    0x00F0FF, 0x2E5BFF, 0xC0C8D8, 0x0B0F1A, 0x008B8B, 0xB22222, 0xFF4500, 0xB57EDC, 0x0A1A40, 0xFF2D95,
];

// A single gravitating body with position, velocity, mass, radius, and color.
#[derive(Clone, Copy, Debug)]
struct Body {
    pos: Vec2,
    vel: Vec2,
    mass: f32,
    radius: f32,
    color: u32,
}

impl Body {
    fn new(pos: Vec2, vel: Vec2, mass: f32, radius: f32, color: u32) -> Self {
        Self {
            pos,
            vel,
            mass,
            radius,
            color,
        }
    }
}

// What (if anything) the user is currently dragging with the mouse.
// Both variants carry an index into the `bodies` vec; callers must guard
// against the index becoming stale after a remove.
#[derive(Clone, Copy, PartialEq)]
enum Drag {
    None,
    Body { idx: usize, offset: Vec2 },
    VelTip { idx: usize },
}

struct World {
    bodies: Vec<Body>,
    accels: Vec<Vec2>,
    // Canvas center; tracked so bodies can be re-centered on resize.
    cx: f32,
    cy: f32,
    drag: Drag,
}

impl World {
    fn add_body(&mut self) {
        let jitter = vec2(rand::gen_range(-100.0, 100.0), rand::gen_range(-100.0, 100.0));
        let color = PALETTE[self.bodies.len() % PALETTE.len()];
        self.bodies.push(Body::new(
            vec2(self.cx, self.cy) + jitter,
            Vec2::ZERO,
            BASE_MASS,
            BASE_RADIUS,
            color,
        ));
    }

    fn remove_body(&mut self, i: usize) {
        if i < self.bodies.len() {
            self.bodies.remove(i);
            self.drag = Drag::None;
        }
    }

    fn step_mass(&mut self, i: usize, delta: f32) {
        if let Some(b) = self.bodies.get_mut(i) {
            b.mass = (b.mass + delta).max(MASS_MIN);
            b.radius = radius_for_mass(b.mass);
        }
    }
}

// ---------------------------------------------------------------------------
// PHYSICS
// ---------------------------------------------------------------------------

/// Computes the gravitational acceleration on each body due to all others.
/// Uses Newton's law: F = G * m1 * m2 / d². A softening factor (+1.0) prevents
/// the force from blowing up when two bodies get very close.
/// Each pair is processed once and Newton's third law gives the opposite force for free.
fn compute_accelerations(bodies: &[Body], accels: &mut [Vec2]) {
    accels.fill(Vec2::ZERO);

    for i in 0..bodies.len() {
        for j in (i + 1)..bodies.len() {
            let r = bodies[j].pos - bodies[i].pos;
            let dist_sq = r.length_squared();
            if dist_sq == 0.0 {
                continue;
            }
            let dist = dist_sq.sqrt();

            let softened_dist_sq = dist_sq + 1.0;

            let force_mag = G * bodies[i].mass * bodies[j].mass / softened_dist_sq;
            let dir = r / dist;

            accels[i] += dir * force_mag / bodies[i].mass;
            accels[j] -= dir * force_mag / bodies[j].mass;
        }
    }
}

/// Advances each body's velocity then position by `dt` seconds (semi-implicit Euler).
/// Updating velocity before position conserves energy better than plain Euler,
/// keeping orbits stable over time.
fn integrate(bodies: &mut [Body], accels: &[Vec2], dt: f32) {
    for (body, &accel) in bodies.iter_mut().zip(accels.iter()) {
        body.vel += accel * dt;
        body.pos += body.vel * dt;
    }
}

/// Detects overlapping body pairs and resolves them as elastic collisions.
/// Phase 1 pushes the bodies apart (weighted by mass) to eliminate overlap.
/// Phase 2 applies an impulse along the collision normal to reverse their
/// relative approach velocity, conserving both momentum and kinetic energy.
fn resolve_collisions(bodies: &mut [Body]) {
    for i in 0..bodies.len() {
        for j in (i + 1)..bodies.len() {
            let (left, right) = bodies.split_at_mut(j);
            let a = &mut left[i];
            let b = &mut right[0];

            let delta = b.pos - a.pos;
            let dist = delta.length();

            let overlap = (a.radius + b.radius) - dist;
            if overlap <= 0.0 {
                continue;
            }

            let n = if dist == 0.0 { Vec2::X } else { delta / dist };

            // Phase 1: positional correction.
            let total_mass = a.mass + b.mass;
            a.pos -= n * (overlap * b.mass / total_mass);
            b.pos += n * (overlap * a.mass / total_mass);

            // Phase 2: velocity impulse.
            let vel_along = (b.vel - a.vel).dot(n);
            if vel_along >= 0.0 {
                continue;
            }

            let j = -(2.0 * vel_along) / (1.0 / a.mass + 1.0 / b.mass);
            let impulse = n * j;
            a.vel -= impulse / a.mass;
            b.vel += impulse / b.mass;
        }
    }
}

// ---------------------------------------------------------------------------
// UI HELPERS
// ---------------------------------------------------------------------------

fn hit_circle(center: Vec2, radius: f32, p: Vec2) -> bool {
    (p - center).length_squared() <= radius * radius
}

/// Where the velocity-arrow tip is drawn (and the grab handle for velocity dragging).
fn velocity_tip(b: &Body) -> Vec2 {
    b.pos + b.vel * VEL_SCALE
}

/// Area-proportional size: r ∝ √mass, anchored so (BASE_MASS → BASE_RADIUS).
fn radius_for_mass(mass: f32) -> f32 {
    BASE_RADIUS * (mass / BASE_MASS).sqrt()
}

// Builds the initial 3-body configuration: an equilateral triangle inscribed
// in a circle of radius `spread` around (cx, cy), each body given a tangential
// velocity for counter-clockwise orbit.
fn initial_bodies(cx: f32, cy: f32) -> Vec<Body> {
    let spread = 100.0;
    let angle_step = 2.0 * std::f32::consts::PI / 3.0;
    let start_angle = std::f32::consts::PI / 2.0;
    let speed = 300.0;

    (0..3)
        .map(|i| {
            let angle = start_angle + i as f32 * angle_step;
            let pos = vec2(cx + spread * angle.cos(), cy - spread * angle.sin());
            let vel = vec2(-angle.sin(), -angle.cos()) * speed;
            Body::new(pos, vel, BASE_MASS, BASE_RADIUS, PALETTE[i % PALETTE.len()])
        })
        .collect()
}

// Run multiple physics steps per frame to reduce energy drift during
// close encounters and collisions.
const SUBSTEPS: u32 = 8;

impl World {
    fn recenter(&mut self, view: Vec2) {
        // If the canvas resized, translate every body by the delta between
        // the old and new center so the system stays visually centered.
        let new_cx = view.x / 2.0;
        let new_cy = view.y / 2.0;
        if (new_cx - self.cx).abs() > 0.5 || (new_cy - self.cy).abs() > 0.5 {
            let shift = vec2(new_cx - self.cx, new_cy - self.cy);
            for body in &mut self.bodies {
                body.pos += shift;
            }
            self.cx = new_cx;
            self.cy = new_cy;
        }
    }

    fn press(&mut self, mouse: Vec2) {
        if let Some(i) = self
            .bodies
            .iter()
            .position(|b| hit_circle(velocity_tip(b), TIP_HIT_RADIUS, mouse))
        {
            self.drag = Drag::VelTip { idx: i };
        } else if let Some(i) = self.bodies.iter().position(|b| hit_circle(b.pos, b.radius, mouse)) {
            self.drag = Drag::Body {
                idx: i,
                offset: mouse - self.bodies[i].pos,
            };
        }
    }

    fn drag_to(&mut self, mouse: Vec2) {
        match self.drag {
            Drag::Body { idx, offset } if idx < self.bodies.len() => {
                self.bodies[idx].pos = mouse - offset;
            }
            Drag::VelTip { idx } if idx < self.bodies.len() => {
                self.bodies[idx].vel = (mouse - self.bodies[idx].pos) / VEL_SCALE;
            }
            _ => {}
        }
    }

    fn advance(&mut self, seconds: f32) {
        let dt = seconds.min(1.0 / 30.0) / SUBSTEPS as f32;
        self.accels.resize(self.bodies.len(), Vec2::ZERO);
        for _ in 0..SUBSTEPS {
            compute_accelerations(&self.bodies, &mut self.accels);
            integrate(&mut self.bodies, &self.accels, dt);
            resolve_collisions(&mut self.bodies);
        }
    }
}

#[cfg(not(target_arch = "wasm32"))]
#[macroquad::main(window_conf)]
async fn main() {
    native::run().await;
}

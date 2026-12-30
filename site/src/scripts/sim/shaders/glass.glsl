#version 100
precision highp float;

varying vec2 v_pos;    // fragment position, CSS px
varying vec2 v_uv;     // (corner radius, alpha)
varying vec4 v_color;  // (frost, darken, lift, refraction), normalized
varying vec4 v_shape;  // (center.xy, half-size.xy)

uniform sampler2D SceneTex;
uniform sampler2D BlurTex;
uniform vec4 Screen;   // (css width, css height, device pixel ratio, unused)

float sd_round_box(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 to_uv(vec2 pos) {
    // Render targets are stored bottom-up.
    vec2 uv = clamp(pos / Screen.xy, 0.0, 1.0);
    uv.y = 1.0 - uv.y;
    return uv;
}

vec3 backdrop(vec2 pos, float frost) {
    vec2 uv = to_uv(pos);
    return mix(texture2D(SceneTex, uv).rgb, texture2D(BlurTex, uv).rgb, frost);
}

void main() {
    vec2 half_size = v_shape.zw;
    float radius = min(v_uv.x, min(half_size.x, half_size.y));
    float alpha = v_uv.y;
    float frost = v_color.x;
    float darken = v_color.y;
    float lift = v_color.z * 0.25;
    float refraction = v_color.w * 32.0;

    vec2 p = v_pos - v_shape.xy;
    float d = sd_round_box(p, half_size, radius);

    // Analytic-width antialiasing at the silhouette: one device pixel.
    float px = 1.0 / Screen.z;
    float coverage = clamp(0.5 - d / px, 0.0, 1.0);
    if (coverage <= 0.0) discard;

    // Outward surface direction from the distance field gradient.
    const float e = 0.35;
    vec2 n = vec2(
        sd_round_box(p + vec2(e, 0.0), half_size, radius) - sd_round_box(p - vec2(e, 0.0), half_size, radius),
        sd_round_box(p + vec2(0.0, e), half_size, radius) - sd_round_box(p - vec2(0.0, e), half_size, radius)
    );
    n = normalize(n + 1e-6);

    // Lens profile: a circular bevel whose width is the corner radius. For
    // circles and pills that makes the whole shape a dome; for panels it's a
    // rounded rim around a flat plate. `bend` is 1 at the silhouette and
    // falls to 0 where the surface flattens out.
    float bevel = max(radius, 1.0);
    float t = clamp(-d / bevel, 0.0, 1.0);
    float height = sqrt(1.0 - (1.0 - t) * (1.0 - t));
    float bend = 1.0 - height;

    // Steep rim surfaces tilt rays outward, so the rim shows (compressed)
    // light from just beyond the edge. A small per-channel spread gives the
    // faint dispersion fringe real glass has.
    vec2 offset = n * refraction * bend;
    vec3 color;
    color.r = backdrop(v_pos + offset * 1.08, frost).r;
    color.g = backdrop(v_pos + offset, frost).g;
    color.b = backdrop(v_pos + offset * 0.92, frost).b;

    // Adaptive dimming: over bright content the glass darkens so the white
    // labels on top stay legible, the way system glass adapts.
    float lum = dot(texture2D(BlurTex, to_uv(v_pos)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float dim = mix(darken, max(darken, 0.6), smoothstep(0.06, 0.5, lum));
    color = color * (1.0 - dim) + lift;

    // Light catching the bevel. Highlights sit on the two arcs that face the
    // light axis (both ends, so it reads as a lit edge rather than top-down
    // lighting with a shadow underneath).
    float facing = abs(dot(n, normalize(vec2(-0.6, -0.8))));
    float spec = pow(facing, 4.0);
    float edge = 1.0 - smoothstep(0.0, 1.0, -d);
    color += edge * (0.07 + 0.5 * spec);
    color += pow(bend, 3.0) * spec * 0.18;

    // Nearby light (a planet next to the glass) reflects in the bevel.
    vec3 env = texture2D(BlurTex, to_uv(v_pos + n * (bevel + 18.0))).rgb;
    color += env * pow(bend, 1.5) * 0.4;

    gl_FragColor = vec4(color, coverage * alpha);
}

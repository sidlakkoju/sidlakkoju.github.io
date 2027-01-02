#version 100
precision highp float;

varying vec2 v_pos;    // CSS px
varying vec4 v_color;  // tint
varying vec4 v_shape;  // (center.xy, radius, unused)

uniform sampler2D HeroTex;
uniform sampler2D IconTex;
uniform vec4 HeroRect;   // x, y, w, h (CSS px); w = 0 when absent
uniform vec4 Icon0;
uniform vec4 Icon1;
uniform vec4 Icon2;
uniform vec4 Icon3;
uniform vec4 Icon4;
uniform vec4 IconAlpha;
uniform vec4 Params;     // x = device px per CSS px for this pass, y = headline opacity

vec3 icon(vec4 rect, float index, float alpha, vec2 q) {
    vec2 uv = (q - rect.xy) / rect.zw;
    if (alpha <= 0.0 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
    vec4 t = texture2D(IconTex, vec2((index + uv.x) / Params.z, uv.y));
    return t.rgb * t.a * alpha;
}

// What lies behind a point: the headline and the icons, on black.
vec3 backdrop(vec2 q) {
    vec3 c = vec3(0.0);
    vec2 uv = (q - HeroRect.xy) / HeroRect.zw;
    if (HeroRect.z > 0.0 && uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) {
        vec4 t = texture2D(HeroTex, uv);
        c += t.rgb * t.a * Params.y;
    }
    if (Params.z > 0.0) {
        c += icon(Icon0, 0.0, IconAlpha.x, q);
        c += icon(Icon1, 1.0, IconAlpha.y, q);
        c += icon(Icon2, 2.0, IconAlpha.z, q);
        c += icon(Icon3, 3.0, IconAlpha.w, q);
        c += icon(Icon4, 4.0, Params.w, q);
    }
    return c;
}

void main() {
    vec2 center = v_shape.xy;
    float r = v_shape.z;
    vec2 d = v_pos - center;
    float dist = length(d);
    float coverage = clamp((r - dist) * Params.x + 0.5, 0.0, 1.0);
    if (coverage <= 0.0) discard;

    vec2 p = d / r;
    float rho2 = min(dot(p, p), 1.0);
    float rho = sqrt(rho2);
    vec3 n = vec3(p, sqrt(1.0 - rho2));
    vec3 tint = v_color.rgb;
    vec3 L = normalize(vec3(-0.45, -0.62, 0.64));

    // Mostly the planet's own color, with gentle shading for volume.
    vec3 color = tint * mix(0.8, 1.04, dot(n, L) * 0.5 + 0.5);

    // A faint, inverted view of what's behind, like looking through a bead.
    color += backdrop(center - d * mix(0.5, 1.4, rho2 * rho)) * 0.2;

    // Thin lit edge on the upper left and one soft highlight.
    float toward = max(dot(p / max(rho, 1e-4), normalize(vec2(-0.6, -0.8))), 0.0);
    float band = smoothstep(0.84, 0.92, rho) * (1.0 - smoothstep(0.95, 0.99, rho));
    color = mix(color, vec3(1.0), band * pow(toward, 3.0) * 0.35 + pow(1.0 - n.z, 3.0) * 0.08);
    color += pow(max(reflect(-L, n).z, 0.0), 50.0) * 0.35;

    gl_FragColor = vec4(color, coverage);
}

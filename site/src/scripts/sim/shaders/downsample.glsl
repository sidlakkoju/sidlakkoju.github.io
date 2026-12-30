#version 100
precision mediump float;
varying vec2 v_uv;
uniform sampler2D Texture;
uniform vec2 Texel;

void main() {
    vec3 c = texture2D(Texture, v_uv + Texel * vec2(-1.0, -1.0)).rgb;
    c += texture2D(Texture, v_uv + Texel * vec2(1.0, -1.0)).rgb;
    c += texture2D(Texture, v_uv + Texel * vec2(-1.0, 1.0)).rgb;
    c += texture2D(Texture, v_uv + Texel * vec2(1.0, 1.0)).rgb;
    gl_FragColor = vec4(c * 0.25, 1.0);
}

#version 100
precision mediump float;
varying vec2 v_uv;
varying vec4 v_color;
uniform sampler2D Texture;

void main() {
    vec4 t = texture2D(Texture, v_uv);
    float a = t.a * v_color.a;
    gl_FragColor = vec4(t.rgb * a, a);
}

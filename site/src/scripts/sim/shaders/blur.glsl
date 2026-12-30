#version 100
precision mediump float;
varying vec2 v_uv;
uniform sampler2D Texture;
uniform vec2 Step;

void main() {
    vec3 c = texture2D(Texture, v_uv).rgb * 0.2270270270;
    c += texture2D(Texture, v_uv + Step * 1.3846153846).rgb * 0.3162162162;
    c += texture2D(Texture, v_uv - Step * 1.3846153846).rgb * 0.3162162162;
    c += texture2D(Texture, v_uv + Step * 3.2307692308).rgb * 0.0702702703;
    c += texture2D(Texture, v_uv - Step * 3.2307692308).rgb * 0.0702702703;
    gl_FragColor = vec4(c, 1.0);
}

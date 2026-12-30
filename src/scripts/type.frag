#version 300 es
precision highp float;

uniform sampler2D letters;
uniform vec2 grid;
in vec3 paint;
in vec2 stroke;
in float lean;
out vec4 pixel;

void main() {
  vec2 pos = gl_FragCoord.xy/grid;
  float l = paint.g;
  float weight = floor(clamp(5.65*l-.82, 0., 4.));
  float angle = floor(clamp(5.8*lean, 0., 5.));
  vec2 within = fract(pos);
  float ink = texture(letters, (vec2(angle,weight) + vec2(within.x, 1.-within.y))/vec2(6.,5.)).a;
  vec3 color = paint*.908 + vec3(.213,.196,.093)*ink;
  float rim = smoothstep(.65,1.,abs(stroke.x));
  pixel = vec4(color * (1.-rim*.048), 1.);
}

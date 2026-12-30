#version 300 es
precision highp float;

uniform sampler2D randomMap;
uniform vec2 grid;
uniform float time;
uniform float opening;
out vec4 field;

float noise(vec2 p) {
  vec2 f = fract(p);
  vec2 uv = floor(p) + f*f*(3.0 - 2.0*f);
  return texture(randomMap, (uv + 0.5) / 256.0).r - 0.5;
}

// Wind, light and soil variation shared by the roots in each tuft.
void main() {
  vec2 p = gl_FragCoord.xy / grid;
  float t = time;
  vec2 slope = vec2(p.x, p.y - p.x*.28);
  vec2 drift = slope + vec2(.103*t, .015*t);
  float broad = noise(drift * vec2(3.6,5.));
  float curl = noise(drift * vec2(7.,11.) + broad*.8);
  float wave = sin(drift.x*12. + drift.y*21. + broad*3. + .57*sin(t*.62 + p.x*5.));
  float ripple = noise(drift * vec2(14.,25.) + .55*curl);
  float gust = .5 + .244*wave + .46*broad + .28*curl + .16*ripple;
  float tuft = noise(slope * vec2(9.,16.));
  float fine = noise(slope * vec2(33.,42.) + .43*tuft);
  float sun = noise(slope * vec2(3.,7.) + vec2(t*.065,0.));
  float light = .677 - p.y*.54 + .065*cos(p.x*3. - .47) + .43*sun + .44*(gust-.5) + .17*tuft + .12*fine;
  float footprint = (p.x-.24-.04*p.y)*4.;
  light += .18 * (opening-.35) * exp(-footprint*footprint) - .05;
  field = vec4(light, gust, tuft + .5, .5 + ripple);
}

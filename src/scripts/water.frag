#version 300 es
precision highp float;

uniform sampler2D randomMap;
uniform vec3 extent;
uniform vec2 crop;
uniform float time;
uniform float opening;
out vec4 pixel;

float noise(vec2 p) {
  vec2 f = fract(p);
  vec2 uv = floor(p) + f*f*(3.-2.*f);
  return texture(randomMap, (uv+.5)/256.).r - .5;
}

void main() {
  // Intersect a view ray with the sea plane. The far waves merge at the horizon.
  float x = gl_FragCoord.x/extent.x*crop.x + crop.y;
  float depth = (extent.y-gl_FragCoord.y)/extent.z;
  float nearWater = smoothstep(.0,.19,depth);
  float reach = 1./(.21+depth);
  vec2 sea = vec2((x-.5)*reach, reach);

  // Long swells and smaller cross-waves travel at different speeds.
  // Shade their slopes in broken strokes over the painted water.
  vec2 p = sea*vec2(3.2,9.);
  float swell = noise(p + vec2(time*.19,-time*.36));
  float broken = noise(p*vec2(2.6,1.7) + vec2(-time*.31,time*.42));
  float chop = noise(p*vec2(7.,3.2)+vec2(time*.64,-time*.53));
  float phase = sea.y*56. + sea.x*1.7 - time*1.65 + 2.6*swell + 1.4*broken;
  float slope = .42*sin(phase) + .28*sin(phase*1.68 + sea.x*7. - time*.5)
                + .58*broken + .39*chop;
  float crest = smoothstep(.31,.81,slope);
  float shade = smoothstep(.28,.84,-slope);
  float fleck = noise(p*vec2(11.,5.9) + vec2(time*.48,-time*.77));
  float edge = smoothstep(.60,1.01, slope + .78*fleck);

  // The break in the clouds lies just left of centre. Its reflection broadens
  // toward the foreground, with faint, cooler skylight on the shaded swells.
  float offset = (x-.255-.025*swell)/(.138 + depth*.45);
  float path = exp(-offset*offset);
  float sun = (.32+.68*opening)*path;
  float haze = smoothstep(.001,.022,depth);
  float body = (.078+.088*nearWater)*crest + .13*shade;
  vec3 reflected = mix(vec3(.041,.085,.111), vec3(.38,.63,.61), crest);
  float shine = min(.95, edge*(.32+.09*opening+.64*sun)+.35*sun*crest)*haze;
  vec3 glint = mix(vec3(.93,.90,.71), vec3(1.,.873,.50), min(1.,sun*2.));
  float alpha = body*haze*(1.-shine) + shine;
  pixel = vec4(reflected*body*haze*(1.-shine) + glint*shine, alpha);
}

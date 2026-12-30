#version 300 es
precision highp float;

uniform sampler2D meadow;
uniform float aspect;
uniform float count;
uniform float time;
uniform bool ground;
uniform bool sparse;
out vec3 paint;
out vec2 stroke;
out float lean;

// Deterministic variation keeps each blade anchored through the whole gust.
vec3 random3(float n) {
  vec3 p = fract(n * vec3(.1031,.1030,.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yzz) * p.zyx);
}

float crest(float x) {
  // Leave a small window of water beneath the light, even on narrow screens.
  float portrait = 1.-smoothstep(.55,1.18,aspect);
  float ridge = .52 - .235*smoothstep(-.17,.83,x) + .014*sin(10.*x + .3) + .009*cos(15.*x);
  return ridge - .065*portrait*smoothstep(.04,.68,x);
}

vec3 grassColor(float l) {
  vec3 shadow = mix(vec3(.045,.209,.135), vec3(.205,.47,.075), smoothstep(-.14,.44,l));
  vec3 sun = mix(vec3(.525,.777,.09), vec3(1.,.924,.362),smoothstep(.68,1.14,l));
  return mix(shadow,sun,smoothstep(.31,.78,l));
}

void main() {
  float id = float(gl_InstanceID);
  if (ground) {
    // A continuous slope underneath the moving stems keeps the sea behind the hill.
    float x = float(gl_VertexID / 2)/256.;
    float z = (id + float(gl_VertexID % 2))/12.;
    float y = crest(x) - z*.65;
    vec4 air = texture(meadow, vec2(x,z));
    gl_Position = vec4(x*2.-1., y*2./.65-1., .99, 1.);
    paint = grassColor(air.r-.04);
    lean = air.g;
    stroke = vec2(0.);
    return;
  }
  // More, finer strokes along the distant ridge.
  // Drop every third blade without moving the remaining roots at low detail.
  if (sparse) id = floor(id*1.5);
  id = count - 1. - id;
  float u = id / count;
  float z = u*(.36+.64*u);
  vec3 r = random3(id + 23.);
  vec3 v = random3(id + 1547.);
  float x = r.x*1.14 - .045;
  float y = crest(x) - z*.65;
  float closeUp = smoothstep(.43,.82,z);
  float edge = float(gl_VertexID % 2)*2.-1.;
  float k = float(gl_VertexID / 2)/5.;
  vec4 air = texture(meadow, vec2(x,z));
  float gust = air.g;
  float clump = air.b;
  float flutter = .052*sin(3.1*time + x*42. + z*18. + v.x*2.);
  float angle = -.19 - 1.08*gust - .31*(clump-.5) + flutter + (v.y-.5)*(.33+.83*closeUp);
  float length = (.018 + .068*z + .092*closeUp) * (.49 + .76*r.y) * (.84+.36*clump);
  float width = (.00155 + .003*z + .0031*closeUp)*(.6+.8*r.z);
  bool oat = v.z > .988 && z > .28;
  if (oat) length *= 1.39;

  // Integrate increasing curvature from the fixed root towards the free tip.
  float a = (.48+.51*k)*angle;
  vec2 stem = vec2(sin(a),cos(a)) * k*length*(1.-.05*k*abs(angle));
  float taper = oat ? (.09+.42*smoothstep(.63,.8,k))*(1.-smoothstep(.82,1.,k)) : (1.-k)*(.9+.59*k);
  vec2 offset = stem + vec2(cos(a),-sin(a))*width*edge*taper;
  gl_Position = vec4((vec2(x,y) + vec2(offset.x/aspect,offset.y)) * vec2(2., 2./.65) - 1., .96-1.92*u, 1.);

  float l = air.r + .067*closeUp + (v.x-.5)*(.15+.13*closeUp) + (k-.43)*.18 + .067*(r.z-.5);
  paint = grassColor(l) * (1.-.17*closeUp);
  paint += vec3(.052,.026,.005)*(edge-.3);
  if (oat) paint = mix(paint,vec3(.992,.90,.52)*(.75+.27*r.z),smoothstep(.60,.82,k));
  lean = gust;
  stroke = vec2(edge,k);
}

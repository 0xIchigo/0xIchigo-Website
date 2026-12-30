#version 300 es
precision highp float;
precision highp sampler3D;

uniform sampler3D volume;
uniform vec2 size;
uniform vec2 crop;
uniform float time;
uniform float light;
out vec4 pixel;

float cloudNoise(vec3 p) {
  return textureLod(volume, p/32., 0.).r;
}

// A moving density field with finer, faster eddies along its edge.
float density(vec3 p) {
  return .55*cloudNoise(p) + .255*cloudNoise(p*2.28 + vec3(2.,time*.039,0.))
       + .132*cloudNoise(p*5.17) + .063*cloudNoise(p*12.1);
}

float shaft(float x, float width) {
  return 1. - smoothstep(.04, 1., abs(x)/width);
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 sky = vec2(uv.x*crop.x+crop.y, (1.-uv.y)*.575);
  float x = sky.x, y = sky.y;
  vec3 p = vec3(x*9. + time*.091, y*5.8, time*.019+2.);
  float height = .293 + .056*sin(x*7.6+time*.14);
  float envelope = .175*smoothstep(.025,.24,abs(y-height));
  float mass = 0., rim = 0.;
  // Trace a thin volume between the viewer and the painted storm front.
  for (int i=0; i<6; i++) {
    float z = float(i)*.19-.47;
    vec3 at = p + vec3(z*.15,0.,z);
    float local = density(at);
    float d = local - envelope - .58*z*z;
    float opacity = .64*smoothstep(.475,.593,d);
    float lit = clamp((local - density(at+vec3(-.062,-.14,0.)))*5.,0.,1.);
    rim += (1.-mass)*opacity*lit;
    mass += (1.-mass)*opacity;
  }
  float mask = 1.-smoothstep(.404,.564,y);
  float shade = smoothstep(.08,.37,y);
  vec3 dark = mix(vec3(.221,.235,.236),vec3(.104,.117,.145),shade);
  vec3 silver = mix(vec3(.94,.835,.56),vec3(.44,.47,.412),shade);
  float edge = smoothstep(.07,.67,rim);
  vec3 color = mix(dark, silver, edge*(1.-.47*mass));
  float alpha = mass*.73*mask;

  // Project the same opening across the sky. The moving cloud rim controls
  // both the angle of its edge and the amount of light getting through.

  float shift = .008*(.5-light) + .003*sin(time*.52);
  float beam = .72*shaft(x-.061-.348*y-shift,.024+.023*y)
             + .39*shaft(x-.109-.438*y-shift,.018+.016*y)
             + .24*shaft(x-.034-.294*y-shift,.011+.026*y);
  float glow = shaft(x-.071-.354*y,.116+.05*y);
  float strength = (beam*(.065+.37*light)+glow*(.027+.084*light))
                 * (1.-.96*y) * smoothstep(.01,.10,y) * (1.-.43*mass)
                 * (1.-smoothstep(.49,.575,y));
  vec3 sun = vec3(1.,.937,.669);
  pixel = vec4(color*alpha*(1.-strength)+sun*strength, alpha+(1.-alpha)*strength);
}

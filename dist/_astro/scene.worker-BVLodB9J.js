(function(){let e=()=>new Promise(e=>requestAnimationFrame(e));async function t(t,n){let r=t.getExtension(`KHR_parallel_shader_compile`),i=[],a=[];function o(e,n){let r=t.createShader(e);if(!r)throw Error(`Cannot allocate shader`);return i.push(r),t.shaderSource(r,n),t.compileShader(r),r}function s(e,n){let r=t.createProgram();if(!r)throw Error(`Cannot allocate program`);return a.push(r),t.attachShader(r,e),t.attachShader(r,n),t.linkProgram(r),{program:r,uniform:e=>t.getUniformLocation(r,e)}}try{let c=o(t.VERTEX_SHADER,`#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2. - 1., 0., 1.);
}`),l=o(t.VERTEX_SHADER,`#version 300 es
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
`),u=[`#version 300 es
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
`,`#version 300 es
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
`,`#version 300 es
precision highp float;
uniform sampler2D clouds;
uniform vec3 extent;
out vec4 pixel;
void main() {
  vec2 uv = (gl_FragCoord.xy - vec2(0.,extent.y)) / extent.xz;
  pixel = texture(clouds, uv);
}`,`#version 300 es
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
`,`#version 300 es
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
`].map(e=>o(t.FRAGMENT_SHADER,e)),d={field:s(c,u[0]),sky:s(c,u[1]),overlay:s(c,u[2]),water:s(c,u[3]),type:s(l,u[4])};t.flush();for(let o of a){if(r){for(;!t.getProgramParameter(o,r.COMPLETION_STATUS_KHR);)if(await e(),n.throwIfAborted(),t.isContextLost())throw Error(`Context lost during compilation`)}else typeof document<`u`&&(await e(),n.throwIfAborted());if(!t.getProgramParameter(o,t.LINK_STATUS)){let e=[t.getProgramInfoLog(o),...i.map(e=>t.getShaderInfoLog(e))];throw Error(e.filter(Boolean).join(`
`)||`Shader link failed`)}}return d}catch(e){throw n.aborted||a.forEach(e=>t.deleteProgram(e)),e}finally{n.aborted||i.forEach(e=>t.deleteShader(e))}}let n=[{scale:1,skyScale:1,skyEvery:2,sparse:!1},{scale:.82,skyScale:.72,skyEvery:3,sparse:!1},{scale:.65,skyScale:.5,skyEvery:4,sparse:!0}],r=1e3/30;var i=class{index=0;ms=0;frames=0;busy=0;samples=0;stable=0;recovery=5;probing=!1;get current(){return n[this.index]}clearWindow(){this.ms=this.frames=this.busy=this.samples=0}reset(){this.clearWindow(),this.stable=0,this.probing=!1}record(e,t){if(this.ms+=Math.min(e,100),this.frames++,t!==void 0&&(this.samples++,t&&this.busy++),this.ms<1500)return!1;let r=this.ms/this.frames,i=this.samples>=3?this.busy/this.samples:0;return this.clearWindow(),r>39||i>=.35?(this.stable=0,this.index!==n.length-1&&(this.probing&&(this.recovery=Math.min(this.recovery*2,40)),this.probing=!1,this.index++,!0)):(this.stable=r<=34.833333333333336&&i<.12?this.stable+1:0,this.probing&&this.stable>=3&&(this.probing=!1,this.recovery=5),!this.index||this.stable<this.recovery?!1:(this.index--,this.stable=0,this.probing=!0,!0))}};function a(){let e=[`.'.,:-`,`!|i\\;=`,`li\\\\r+`,`tftfx*`,`H#%##x`],t=typeof document>`u`?new OffscreenCanvas(144,180):document.createElement(`canvas`);t.width=144,t.height=180;let n=t.getContext(`2d`);return n.textAlign=`center`,n.textBaseline=`middle`,n.font=`bold 36px Menlo, monospace`,e.forEach((e,t)=>{[...e].forEach((e,r)=>{n.setTransform(1,0,-.1+r*.125,1,24*r+12,36*t+18),n.fillText(e,0,0)})}),t}async function o(e,n,i){let{field:o,sky:s,overlay:c,water:l,type:u}=await t(n,i);function d(e,t=!1){let r=n.createTexture();n.activeTexture(n.TEXTURE0+e),n.bindTexture(n.TEXTURE_2D,r),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR);let i=t?n.REPEAT:n.CLAMP_TO_EDGE;return n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,i),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,i),r}i.throwIfAborted(),n.useProgram(o.program);let f=o.uniform(`time`),p=o.uniform(`opening`),m=o.uniform(`grid`);n.uniform1i(o.uniform(`randomMap`),0),d(0,!0);let h=137,g=Uint8Array.from({length:65536},()=>(h=Math.imul(1664525,h)+0x3c6ef35f>>>0)>>>24);n.texImage2D(n.TEXTURE_2D,0,n.R8,256,256,0,n.RED,n.UNSIGNED_BYTE,g),n.useProgram(s.program);let _=s.uniform(`light`),v=s.uniform(`time`),y=s.uniform(`size`),b=s.uniform(`crop`);n.uniform1i(s.uniform(`volume`),3),n.activeTexture(n.TEXTURE3),n.bindTexture(n.TEXTURE_3D,n.createTexture()),n.texParameteri(n.TEXTURE_3D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_3D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texImage3D(n.TEXTURE_3D,0,n.R8,32,32,32,0,n.RED,n.UNSIGNED_BYTE,g.subarray(0,32768));let x=d(4),S=n.createFramebuffer();n.useProgram(c.program),n.uniform1i(c.uniform(`clouds`),4);let C=c.uniform(`extent`),w=0,T=0,E=0,D=-1;n.useProgram(l.program);let O=l.uniform(`extent`),k=l.uniform(`crop`),A=l.uniform(`time`),j=l.uniform(`opening`);n.uniform1i(l.uniform(`randomMap`),0);let M=0;n.useProgram(u.program);let N=u.uniform(`grid`),P=u.uniform(`aspect`),F=u.uniform(`count`),I=u.uniform(`ground`),L=u.uniform(`time`);n.uniform1i(u.uniform(`letters`),1),n.uniform1i(u.uniform(`meadow`),2),d(1),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,a());let R=n.createFramebuffer(),z=d(2),B=u.uniform(`sparse`),V=0,H=0;return n.texImage2D(n.TEXTURE_2D,0,n.RGBA,256,96,0,n.RGBA,n.UNSIGNED_BYTE,null),n.bindFramebuffer(n.FRAMEBUFFER,R),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,z,0),n.useProgram(o.program),n.uniform2f(m,256,96),{draw:function(t){let r=.83+t*.091-.5,i=t*.019+1.5,a=Math.floor(r),d=Math.floor(i);function m(e){let t=(e&31)*1024,n=g[t+(a&31)];return n+(g[t+(a+1&31)]-n)*(r-a)}let h=(m(d)*(1-i+d)+m(d+1)*(i-d))/255,y=Math.min(1,Math.max(0,1.1-h*1.23+.13*Math.sin(t*.72)));t-D>=H-.002&&(n.bindFramebuffer(n.FRAMEBUFFER,S),n.viewport(0,0,w,T),n.useProgram(s.program),n.uniform1f(v,t),n.uniform1f(_,y),n.drawArrays(n.TRIANGLES,0,3),D=t),n.bindFramebuffer(n.FRAMEBUFFER,R),n.viewport(0,0,256,96),n.useProgram(o.program),n.uniform1f(f,t),n.uniform1f(p,y),n.drawArrays(n.TRIANGLES,0,3),n.bindFramebuffer(n.FRAMEBUFFER,null),n.clear(n.COLOR_BUFFER_BIT|n.DEPTH_BUFFER_BIT),n.viewport(0,E,e.width,e.height-E),n.useProgram(c.program),n.drawArrays(n.TRIANGLES,0,3),n.viewport(0,M,e.width,E-M),n.useProgram(l.program),n.uniform1f(A,t),n.uniform1f(j,y),n.drawArrays(n.TRIANGLES,0,3),n.viewport(0,0,e.width,Math.round(e.height*.65)),n.enable(n.DEPTH_TEST),n.useProgram(u.program),n.uniform1f(L,t),n.uniform1i(I,0),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,12,V),n.uniform1i(I,1),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,514,12),n.disable(n.DEPTH_TEST)},resize:function(t,i){let{width:a,height:o,dpr:d}=t,f=Math.min(d,2,Math.sqrt(3e6/(a*o)))*i.scale,p=a<600?3.7:4.5,m=Math.max(1,Math.round(a*f)),h=Math.max(1,Math.round(o*f));e.width!==m&&(e.width=m),e.height!==h&&(e.height=h),w=Math.max(1,Math.round(Math.min(720,a*.58)*i.skyScale)),T=Math.max(1,Math.round(Math.min(340,o*.29)*i.skyScale)),H=i.skyEvery*r/1e3,D=-1,E=Math.round(e.height*(1-t.horizon)),n.activeTexture(n.TEXTURE4),n.bindTexture(n.TEXTURE_2D,x),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,w,T,0,n.RGBA,n.UNSIGNED_BYTE,null),n.bindFramebuffer(n.FRAMEBUFFER,S),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,x,0),n.useProgram(s.program),n.uniform2f(y,w,T),n.uniform2f(b,t.crop,t.left),n.useProgram(c.program),n.uniform3f(C,e.width,E,e.height-E),M=Math.floor(e.height*.18),n.useProgram(l.program),n.uniform3f(O,e.width,E,e.height),n.uniform2f(k,t.crop,t.left);let g=Math.ceil(Math.min(31500,14200*a/o));V=i.sparse?Math.floor(g*2/3):g,n.useProgram(u.program),n.uniform2f(N,p*f,p*1.46*f),n.uniform1f(P,a/o),n.uniform1f(F,g),n.uniform1i(B,Number(i.sparse))}}}function s(e,t,n){let a=e.getContext(`webgl2`,{powerPreference:`low-power`,antialias:!1,alpha:!0,depth:!0});if(!a)throw Error(`WebGL 2 unavailable`);let s=a,c=new i,l=t,u,d=new AbortController,f=0,p=0,m=0,h=0,g=!0,_=null,v=0;function y(){cancelAnimationFrame(f),_&&s.deleteSync(_),_=null,v=0,c.reset()}function b(e){if(!(!u||l.hidden||s.isContextLost())){if(g)u.resize(l.view,c.current),u.draw(h),g=!1,p=e,m=e+r,n(`ready`);else if(e>=m-.5){let t=e-p,n;p=e,m=Math.max(m+r,e+r*.5),h+=Math.min(t,100)/1e3,_&&=(n=s.clientWaitSync(_,0,0)===s.TIMEOUT_EXPIRED,s.deleteSync(_),null),c.record(t,n)&&u.resize(l.view,c.current),u.draw(h),++v%5==0&&(_=s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0))}l.paused||(f=requestAnimationFrame(b))}}function x(){y(),!u||l.hidden||l.paused&&!g||(p=performance.now(),m=p+r,f=requestAnimationFrame(b))}async function S(){let{signal:t}=d;try{let n=await o(e,s,t);if(t.aborted||s.isContextLost())return;u=n,g=!0,x()}catch(e){!t.aborted&&!s.isContextLost()&&(console.warn(`Scene initialization failed`,e),n(`unavailable`))}}return e.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),d.abort(),y(),u=void 0,n(`lost`)}),e.addEventListener(`webglcontextrestored`,()=>{d=new AbortController,S()}),S(),e=>{let t=l.view,n=e.view;g||=t.width!==n.width||t.height!==n.height||t.dpr!==n.dpr||t.crop!==n.crop||t.left!==n.left||t.horizon!==n.horizon,l=e,x()}}let c,l=e=>self.postMessage(e);self.onmessage=({data:e})=>{if(e.canvas){if(typeof requestAnimationFrame>`u`)return l(`unavailable`);c=s(e.canvas,e,l)}else c?.(e)}})();
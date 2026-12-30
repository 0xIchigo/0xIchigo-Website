import water from "./water.frag?raw";
import sky from "./sky.frag?raw";
import field from "./field.frag?raw";
import blade from "./blade.vert?raw";
import type from "./type.frag?raw";

const fullscreen = `#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2. - 1., 0., 1.);
}`;
const overlay = `#version 300 es
precision highp float;
uniform sampler2D clouds;
uniform vec3 extent;
out vec4 pixel;
void main() {
  vec2 uv = (gl_FragCoord.xy - vec2(0.,extent.y)) / extent.xz;
  pixel = texture(clouds, uv);
}`;

export const nextFrame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));

export async function programs(gl: WebGL2RenderingContext, signal: AbortSignal) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const shaders: WebGLShader[] = [];
  const linked: WebGLProgram[] = [];

  function compile(kind: number, code: string) {
    const shader = gl.createShader(kind);
    if (!shader) throw Error("Cannot allocate shader");
    shaders.push(shader);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    return shader;
  }

  function link(vertex: WebGLShader, fragment: WebGLShader) {
    const program = gl.createProgram();
    if (!program) throw Error("Cannot allocate program");
    linked.push(program);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    return { program, uniform: (name: string) => gl.getUniformLocation(program, name) };
  }

  try {
    // Issue every compilation and link before requesting ANY status or location.
    const quad = compile(gl.VERTEX_SHADER, fullscreen);
    const stem = compile(gl.VERTEX_SHADER, blade);
    const fragments = [field, sky, overlay, water, type].map(s => compile(gl.FRAGMENT_SHADER, s));
    const passes = {
      field: link(quad, fragments[0]!),
      sky: link(quad, fragments[1]!),
      overlay: link(quad, fragments[2]!),
      water: link(quad, fragments[3]!),
      type: link(stem, fragments[4]!),
    };
    gl.flush();
    for (const program of linked) {
      if (parallel) {
        while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
          await nextFrame();
          signal.throwIfAborted();
          if (gl.isContextLost()) throw Error("Context lost during compilation");
        }
      } else if (typeof document !== "undefined") {
        // On older main-thread contexts, yield between potentially blocking checks.
        await nextFrame();
        signal.throwIfAborted();
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = [gl.getProgramInfoLog(program), ...shaders.map(s => gl.getShaderInfoLog(s))];
        throw Error(log.filter(Boolean).join("\n") || "Shader link failed");
      }
    }
    return passes;
  } catch (error) {
    if (!signal.aborted) linked.forEach(p => gl.deleteProgram(p));
    throw error;
  } finally {
    if (!signal.aborted) shaders.forEach(s => gl.deleteShader(s));
  }
}

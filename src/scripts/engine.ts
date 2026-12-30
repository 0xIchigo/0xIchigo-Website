import { renderer, type Surface, type View } from "./renderer";
import { frameMs, Quality } from "./quality";

export interface State { view: View; paused: boolean; hidden: boolean }
export type Status = "ready" | "lost" | "unavailable";

// The worker and the main-thread fallback share one clock and quality policy.
export function start(canvas: Surface, initial: State, notify: (status: Status) => void) {
  const context = canvas.getContext("webgl2", {
    powerPreference: "low-power", antialias: false, alpha: true, depth: true,
  });
  if (!context) throw Error("WebGL 2 unavailable");
  const gl = context as WebGL2RenderingContext;
  const quality = new Quality();
  let state = initial;
  let scene: Awaited<ReturnType<typeof renderer>> | undefined;
  let init = new AbortController();
  let frame = 0, last = 0, next = 0, seconds = 0;
  let needsLayout = true;
  let fence: WebGLSync | null = null;
  let samples = 0;

  function stop() {
    cancelAnimationFrame(frame);
    if (fence) gl.deleteSync(fence);
    fence = null;
    samples = 0;
    quality.reset();
  }

  function tick(now: number) {
    if (!scene || state.hidden || gl.isContextLost()) return;
    if (needsLayout) {
      scene.resize(state.view, quality.current);
      scene.draw(seconds);
      needsLayout = false;
      last = now;
      next = now + frameMs;
      notify("ready");
    } else if (now >= next - .5) {
      const delta = now - last;
      last = now;
      next = Math.max(next + frameMs, now + frameMs*.5);
      seconds += Math.min(delta, 100)/1000;

      // Poll a previous frame occasionally without waiting for GPU completion.
      // Wall-clock pacing also catches drivers that throttle submissions.
      let busy: boolean | undefined;
      if (fence) {
        busy = gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED;
        gl.deleteSync(fence);
        fence = null;
      }
      if (quality.record(delta, busy)) scene.resize(state.view, quality.current);
      scene.draw(seconds);
      if (++samples % 5 === 0) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    }
    if (!state.paused) frame = requestAnimationFrame(tick);
  }

  function sync() {
    stop();
    if (!scene || state.hidden || (state.paused && !needsLayout)) return;
    last = performance.now();
    next = last + frameMs;
    frame = requestAnimationFrame(tick);
  }

  async function initialize() {
    const { signal } = init;
    try {
      const ready = await renderer(canvas, gl, signal);
      if (signal.aborted || gl.isContextLost()) return;
      scene = ready;
      needsLayout = true;
      sync();
    } catch (error) {
      if (!signal.aborted && !gl.isContextLost()) {
        console.warn("Scene initialization failed", error);
        notify("unavailable");
      }
    }
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    init.abort();
    stop();
    scene = undefined;
    notify("lost");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    init = new AbortController();
    void initialize();
  });
  void initialize();

  return (update: State) => {
    const a = state.view, b = update.view;
    needsLayout ||= a.width !== b.width || a.height !== b.height || a.dpr !== b.dpr ||
      a.crop !== b.crop || a.left !== b.left || a.horizon !== b.horizon;
    state = update;
    sync();
  };
}

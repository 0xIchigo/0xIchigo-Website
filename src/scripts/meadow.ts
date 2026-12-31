import type { State, Status } from "./engine";

let canvas = document.querySelector("canvas")!;
const coast = document.querySelector<HTMLImageElement>(".coast")!;
const button = document.querySelector<HTMLButtonElement>("footer button")!;
const viewer = document.querySelector<HTMLDialogElement>("#image-viewer")!;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let paused = motion.matches;
let update: ((state: State) => void) | undefined;

function state(): State {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const image = coast.getBoundingClientRect();
  return {
    view: { width, height, dpr: devicePixelRatio, crop: width/image.width,
      left: -image.left/image.width, horizon: .575*image.height/height },
    paused, hidden: document.hidden || viewer.open,
  };
}

function sync() {
  button.classList.toggle("paused", paused);
  button.title = paused ? "Play scene" : "Pause scene";
  button.setAttribute("aria-label", button.title);
  update?.(state());
}

function display(status: Status) {
  const ready = status === "ready";
  button.hidden = !ready;
  document.body.classList.toggle("animated", ready);
  document.body.classList.toggle("still", !ready);
}

button.addEventListener("click", () => { paused = !paused; sync(); });
motion.addEventListener("change", () => { paused = motion.matches; sync(); });
document.addEventListener("visibilitychange", sync);
viewer.addEventListener("toggle", sync);
let resize = 0;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resize);
  resize = requestAnimationFrame(sync);
});

async function onPage() {
  try {
    const { start } = await import("./engine");
    update = start(canvas, state(), display);
  } catch (error) {
    console.warn("Using the static meadow", error);
    display("unavailable");
  }
}

function boot() {
  if (!canvas.transferControlToOffscreen || typeof Worker === "undefined") return onPage();
  let worker: Worker | undefined;
  let transferred = false;
  function fallback() {
    if (worker) {
      worker.onerror = worker.onmessage = null;
      worker.terminate();
    }
    update = undefined;
    if (transferred) {
      // A transferred canvas cannot be reused for an on-page context.
      const replacement = canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(replacement);
      canvas = replacement;
    }
    void onPage();
  }
  try {
    worker = new Worker(new URL("./scene.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = event => { event.preventDefault(); fallback(); };
    worker.onmessage = ({ data }: MessageEvent<Status>) => {
      if (data === "unavailable") fallback();
      else display(data);
    };
    const target = canvas.transferControlToOffscreen();
    transferred = true;
    worker.postMessage({ ...state(), canvas: target }, [target]);
    update = value => worker?.postMessage(value);
  } catch {
    fallback();
  }
}

sync();
// Give the static profile a paint opportunity before initializing graphics.
requestAnimationFrame(() => requestAnimationFrame(boot));

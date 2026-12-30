import { start, type State, type Status } from "./engine";

let update: ((state: State) => void) | undefined;
const notify = (status: Status) => self.postMessage(status);

self.onmessage = ({ data }: MessageEvent<State & { canvas?: OffscreenCanvas }>) => {
  if (data.canvas) {
    if (typeof requestAnimationFrame === "undefined") return notify("unavailable");
    update = start(data.canvas, data, notify);
  } else {
    update?.(data);
  }
};

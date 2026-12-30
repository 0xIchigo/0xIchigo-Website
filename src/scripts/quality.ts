// Keep CSS dimensions, glyph pitch, wind speed and lighting independent of resolution.
export const levels = [
  { scale: 1,    skyScale: 1,    skyEvery: 2, sparse: false },
  { scale: 0.82, skyScale: 0.72, skyEvery: 3, sparse: false },
  { scale: 0.65, skyScale: 0.50, skyEvery: 4, sparse: true },
] as const;

export const frameMs = 1000 / 30;

export class Quality {
  private index = 0;
  private ms = 0;
  private frames = 0;
  private busy = 0;
  private samples = 0;
  private stable = 0;
  private recovery = 5;
  private probing = false;

  get current() { return levels[this.index]!; }

  private clearWindow() {
    this.ms = this.frames = this.busy = this.samples = 0;
  }

  reset() {
    this.clearWindow();
    this.stable = 0;
    this.probing = false;
  }

  // A window averages over refresh-rate jitter. Ignore isolated stalls and
  // back off on recovery probes if a device cannot sustain the higher level.
  record(delta: number, gpuBusy?: boolean): boolean {
    this.ms += Math.min(delta, 100);
    this.frames++;
    if (gpuBusy !== undefined) {
      this.samples++;
      if (gpuBusy) this.busy++;
    }
    if (this.ms < 1500) return false;

    const mean = this.ms / this.frames;
    const pressure = this.samples >= 3 ? this.busy / this.samples : 0;
    this.clearWindow();
    if (mean > frameMs * 1.17 || pressure >= .35) {
      this.stable = 0;
      if (this.index === levels.length - 1) return false;
      if (this.probing) this.recovery = Math.min(this.recovery * 2, 40);
      this.probing = false;
      this.index++;
      return true;
    }
    this.stable = mean <= frameMs * 1.045 && pressure < .12 ? this.stable + 1 : 0;
    if (this.probing && this.stable >= 3) {
      this.probing = false;
      this.recovery = 5;
    }
    if (!this.index || this.stable < this.recovery) return false;
    this.index--;
    this.stable = 0;
    this.probing = true;
    return true;
  }
}

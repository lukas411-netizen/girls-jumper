// How sharp the picture is drawn, eased down only if this phone cannot keep up.
// It watches the time between frames during a climb. If that stays slow it draws a little less sharply and looks again;
// if that did not help (a phone saving battery holds every page to 30 frames, whatever it draws), it goes back and stops trying.
const SLOW = 21, WATCH = 60, LOW = 1;   // ms a frame (60 a second is 16.7), frames watched, the least sharp it goes

export class Sharpness {
  private times: number[] = []; private before = 0; private from = 0; private done = false; private skip = 30;
  constructor(public ratio: number, private set: (r: number) => void) {}
  /** a new climb: what is still settling does not count */
  rest() { this.times = []; this.skip = 30; }
  /** ms since the last frame, while she is climbing */
  frame(ms: number) {
    if (this.done || ms > 250) return;   // a long gap is the page coming back, not slow drawing
    if (this.skip > 0) { this.skip--; return; }
    if (this.times.push(ms) < WATCH) return;
    const mid = this.times.sort((a, b) => a - b)[WATCH >> 1]; this.times = [];
    if (this.before) {
      const helped = mid < this.before * 0.9; this.before = 0;
      if (!helped) { this.done = true; this.to(this.from); return; }
    }
    if (mid <= SLOW) return;
    if (this.ratio <= LOW) { this.done = true; return; }
    this.before = mid; this.from = this.ratio; this.to(Math.max(LOW, this.ratio * 0.8));
  }
  private to(r: number) { this.ratio = r; this.skip = 10; this.set(r); }
}

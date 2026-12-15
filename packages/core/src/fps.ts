// The frame meter behind an FPS counter: frames go in one at a time, with the time each was drawn,
// and every `interval` a report comes out: the frames per second over the last second, the lowest
// rate of any interval and the longest frame over the last `window`. It keeps its numbers in typed
// arrays made once, so counting a frame allocates nothing, and it reports a few times a second at most
// (a TV redraws the counter's text only then).

/** What a frame meter reports. One object, updated in place at each report. */
export interface FrameStats {
  /** Frames per second over the last second (the intervals closed within it). 0 before the first report. */
  fps: number;
  /** The lowest rate of any interval over the last `window`, in frames per second. */
  minFps: number;
  /** The longest frame over the last `window`, in milliseconds: the worst stutter. */
  worstMs: number;
  /** The longest frame of the interval that just closed, in milliseconds (a frame-time graph's next bar). */
  lastWorstMs: number;
}

export interface FrameMeterOptions {
  /** How often a report comes out, in milliseconds. Default 250 (four times a second). */
  interval?: number;
  /** How far back `minFps` and `worstMs` look, in milliseconds. Default 2000. */
  window?: number;
}

export interface FrameMeter {
  /** Counts one frame, drawn at `time` (milliseconds). True when an interval closed: `stats` is new. */
  frame(time: number): boolean;
  /** The last report, updated in place. */
  readonly stats: FrameStats;
  /** Forgets every frame: the next one starts over (after a pause, when the meter shows again). */
  reset(): void;
}

/** Default report interval, in milliseconds. */
export const FPS_INTERVAL = 250;
/** Default window of `minFps` and `worstMs`, in milliseconds. */
export const FPS_WINDOW = 2000;

/** A frame meter (see {@link FrameMeter}): call `frame(time)` once per frame the platform draws. */
export function createFrameMeter(options: FrameMeterOptions = {}): FrameMeter {
  const interval = Math.max(1, options.interval ?? FPS_INTERVAL);
  const size = Math.max(1, Math.ceil((options.window ?? FPS_WINDOW) / interval));
  // The intervals of the second `fps` reads, at most the window.
  const second = Math.min(size, Math.max(1, Math.round(1000 / interval)));
  // One entry per closed interval, newest at `head - 1`: frames counted, time spanned, longest frame.
  const counts = new Float64Array(size);
  const spans = new Float64Array(size);
  const worsts = new Float64Array(size);
  const stats: FrameStats = { fps: 0, minFps: 0, worstMs: 0, lastWorstMs: 0 };
  let head = 0;
  let filled = 0;
  let last = -1;
  let start = 0;
  let count = 0;
  let worst = 0;

  const report = () => {
    let frames = 0;
    let span = 0;
    let min = Infinity;
    let longest = 0;
    for (let i = 0; i < filled; i++) {
      const at = (head - 1 - i + size) % size;
      if (i < second) {
        frames += counts[at]!;
        span += spans[at]!;
      }
      const rate = spans[at]! > 0 ? (counts[at]! * 1000) / spans[at]! : 0;
      if (rate < min) min = rate;
      if (worsts[at]! > longest) longest = worsts[at]!;
    }
    stats.fps = span > 0 ? (frames * 1000) / span : 0;
    stats.minFps = filled ? min : 0;
    stats.worstMs = longest;
  };

  return {
    stats,
    frame(time) {
      if (last < 0) {
        last = start = time;
        return false;
      }
      const delta = time - last;
      last = time;
      count++;
      if (delta > worst) worst = delta;
      if (time - start < interval) return false;
      counts[head] = count;
      spans[head] = time - start;
      worsts[head] = worst;
      head = (head + 1) % size;
      if (filled < size) filled++;
      stats.lastWorstMs = worst;
      start = time;
      count = 0;
      worst = 0;
      report();
      return true;
    },
    reset() {
      head = filled = count = worst = 0;
      last = -1;
      stats.fps = stats.minFps = stats.worstMs = stats.lastWorstMs = 0;
    },
  };
}

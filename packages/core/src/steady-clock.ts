// The time of an endless move at a constant speed (a marquee), for a screen that shows 50 pictures a
// second under a browser that counts 60: its frames' times go 16.7, 16.7, 16.7, 16.7, 33.3 ms, while
// each picture stays on the screen for 20 ms. A move placed by those times steps 1, 1, 1, 1, 2 pixels,
// a shake ten times a second. Plain numbers: the adapter's frames give the times.

/** One tick of the browser's count, and one picture of the screen, in milliseconds. */
const TICK = 1000 / 60;
const PICTURE = 20;
/** The frames looked at: the pattern of five, three times over. */
const SEEN = 15;
/** How much of its distance to the frames' own times the clock makes up in a frame, so it never drifts from them. */
const PULL = 0.05;

/**
 * A clock that is given each frame's time, in milliseconds, and returns the time to draw that frame
 * for. That is the frame's own time, which is right on every screen that shows its frames when they
 * say (60, 50 or 30 a second, some of them dropped). Once the frames keep to the pattern of a 50 Hz
 * screen counted at 60 Hz, three times over, it goes on by 20 ms a picture instead, held to the
 * frames' times on average, until they leave the pattern. It never goes back.
 */
export function createSteadyClock(): (time: number) => number {
  // The last frames' times, the newest first.
  const times: number[] = [];
  let even = false;
  let out = 0;
  return (time) => {
    times.unshift(time);
    if (times.length > SEEN + 1) times.pop();
    // Well behind: the frames come at 60 a second again (the two counts slipping past each other leave
    // less). Far ahead: a stall, or a page that was hidden.
    const since = time - out;
    if (even && since > 5 && since < 3.5 * PICTURE) {
      // The pictures since the last frame: more than one when some were missed (over 32 ms, which the
      // pattern alone never reaches from its middle).
      out += Math.max(1, Math.floor((since + 8) / PICTURE)) * PICTURE;
      out += (time - out) * PULL;
      return out;
    }
    // It starts in the middle of the pattern, two frames after the long one, where the frame's own
    // time is the average: nothing jumps.
    even = times.length > SEEN && times.every((t, i) => i === SEEN || Math.abs(t - times[i + 1]! - (i % 5 === 2 ? 2 : 1) * TICK) < 3);
    return (out = Math.max(out, time));
  };
}

// Moves that show at once: focus given back to a screen as it shows again must be drawn in place on
// the first frame, with no scroll or focus transition. @solidtv/solid starts a transition only while
// `Config.animationsEnabled` is on, so these turn it off for the writes they make.
import { flush } from "solid-js";
import { Config } from "@solidtv/solid";
import { microtask } from "@tv-ui/core";

/** Runs `fn` with every transition off: what it writes takes its value at once. */
export function withoutAnimation(fn: () => void): void {
  const was = Config.animationsEnabled;
  Config.animationsEnabled = false;
  try {
    fn();
  } finally {
    Config.animationsEnabled = was;
  }
}

/**
 * Runs `fn`, and what it starts before the next frame (the focus @solidtv/solid applies in its
 * post-mutation pass, a microtask; the focus look and the reveal, effects), with every transition
 * off. The pass was queued before this microtask, so it has run when it comes; the effects it started
 * are flushed in it, and the transitions come back on.
 */
export function instantly(fn: () => void): void {
  const was = Config.animationsEnabled;
  Config.animationsEnabled = false;
  try {
    fn();
  } finally {
    microtask(() => {
      try {
        flush();
      } finally {
        Config.animationsEnabled = was;
      }
    });
  }
}

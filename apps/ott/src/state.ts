// What the demo remembers while it runs: the profile, the viewer's list and the settings.
import { createSignal } from "solid-js";
import { createScrollBarSetting } from "@tv-ui/app/scroll-bars";
import { profiles } from "./data";

export const [profileId, setProfileId] = createSignal(profiles[0]!.id);
export const profile = () => profiles.find((p) => p.id === profileId()) ?? profiles[0]!;

const [list, setList] = createSignal<ReadonlySet<string>>(new Set(["northern-line", "copper-sky"]));
export const inList = (id: string) => list().has(id);
export function toggleList(id: string) {
  setList((l) => {
    const next = new Set(l);
    if (!next.delete(id)) next.add(id);
    return next;
  });
}

export const [autoplay, setAutoplay] = createSignal(true);
export const [subtitles, setSubtitles] = createSignal(false);
export const [quality, setQuality] = createSignal("Auto");
export const [audio, setAudio] = createSignal("English");

// "Show scroll bars" (desktop and touch screens only), kept in the browser.
export const [showScrollBars, setShowScrollBars] = createScrollBarSetting();

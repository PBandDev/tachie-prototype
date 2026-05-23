import type { CastSlot, DialogueLine } from "./types";

const RAW_SCRIPT: ReadonlyArray<{ speaker: CastSlot; text: string }> = [
  { speaker: "A", text: "...Is this seat taken?" },
  { speaker: "B", text: "Oh — no. Please. I was about to leave anyway." },
  { speaker: "A", text: "You don't have to. The rain's coming down hard." },
  { speaker: "B", text: "...Maybe one more coffee, then." },
  { speaker: "A", text: "I'm {nameA}, by the way." },
  { speaker: "B", text: "{nameB}. Nice to meet you, {nameA}." },
];

export function renderScript(nameA: string, nameB: string): DialogueLine[] {
  return RAW_SCRIPT.map((line) => ({
    speaker: line.speaker,
    text: line.text.replaceAll("{nameA}", nameA).replaceAll("{nameB}", nameB),
  }));
}

export const PREMISE =
  "A rainy afternoon in a half-empty Tokyo cafe. Two strangers, one open seat.";

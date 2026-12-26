import { CHAPTERS } from "@/three/route";

/** Walk to a room, or to one step inside it. */
export function walkTo(chapter: number, step?: number) {
  const { id, hold, steps } = CHAPTERS[chapter];
  const section = document.getElementById(id);
  if (!section) return;
  const screens = step === undefined ? 0 : ((step + 0.6) / steps) * hold;
  window.scrollTo({ top: section.offsetTop + screens * window.innerHeight, behavior: "smooth" });
}

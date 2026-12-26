// Run with: pnpm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { CHAPTERS, ROUTE_END, WALLS, chapterOpacity, poseAt, stepAt } from "./route.ts";

test("the camera only crosses walls through doorways", () => {
  const clearance = 0.35;
  let crossings = 0;
  let previous = poseAt(0);
  for (let s = 0; s <= ROUTE_END; s += 0.001) {
    const p = poseAt(s);
    for (const w of WALLS) {
      const across = w.axis === "x" ? p.z : p.x;
      const along = w.axis === "x" ? p.x : p.z;
      const before = w.axis === "x" ? previous.z : previous.x;
      if (along < w.from - clearance || along > w.to + clearance) continue;
      if ((before - w.at) * (across - w.at) < 0) crossings++;
      if (Math.abs(across - w.at) > clearance) continue;
      const clear = w.openings?.some(
        (o) => o.kind !== "window" && along > o.from + clearance && along < o.to - clearance
      );
      assert.ok(clear, `hits wall ${w.axis}@${w.at} at progress ${s.toFixed(3)}`);
    }
    previous = p;
  }
  assert.equal(crossings, 5, "five doorways: dining, kitchen, gallery, arch room, terrace");
});

test("each chapter's text is readable on arrival and gone before the next", () => {
  CHAPTERS.forEach((_, i) => {
    assert.equal(chapterOpacity(i, i), 1);
    if (i > 0) assert.equal(chapterOpacity(i - 1, i), 0);
  });
});

test("steps run first to last while the text is held", () => {
  const { height, hold } = CHAPTERS[3];
  assert.equal(stepAt(3, 2.5, 4), 0);
  assert.equal(stepAt(3, 3 + (hold / height) * 0.3, 4), 1);
  assert.equal(stepAt(3, 3.99, 4), 3);
});

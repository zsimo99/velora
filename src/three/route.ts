/**
 * Floor plan and camera route of the house. Pure data and maths (no three.js), so
 * route.test.ts can prove the camera only ever crosses a wall through its doorway.
 *
 * Units are metres. The camera starts facing -z (north). Yaw is in degrees and grows
 * to the left: 0 = north, 90 = west (-x), 180 = south (+z).
 */

/** Scroll height of each chapter and how long its text stays, both in screens. */
export const CHAPTERS = [
  { id: "hero", room: "Living room", height: 3, hold: 0.45 },
  { id: "about", room: "Dining room", height: 3.4, hold: 0.9 },
  { id: "services", room: "Kitchen", height: 3.6, hold: 1.1 },
  { id: "projects", room: "Gallery", height: 7, hold: 5 },
  { id: "process", room: "Arch room", height: 5, hold: 3.2 },
  { id: "contact", room: "Terrace", height: 2, hold: 1 },
] as const;

export const EYE = 1.6;

/** A doorway or window, measured along the wall from its lower coordinate. */
export interface Opening {
  from: number;
  to: number;
  height: number;
  kind: "door" | "window" | "arch";
}

export interface Wall {
  /** Axis the wall runs along; `at` is its fixed coordinate on the other axis. */
  axis: "x" | "z";
  at: number;
  from: number;
  to: number;
  openings?: Opening[];
}

export const WALLS: Wall[] = [
  // Living room: x -6..6, z -12..2
  { axis: "x", at: 2, from: -6, to: 6 },
  { axis: "z", at: 6, from: -12, to: 2, openings: [{ from: -11.8, to: -1.5, height: 3.7, kind: "window" }] },
  { axis: "x", at: -12, from: -6, to: 6, openings: [{ from: -3.4, to: 5.8, height: 3.7, kind: "window" }] },
  { axis: "z", at: -6, from: -13, to: 2, openings: [{ from: -9.8, to: -7.2, height: 2.8, kind: "door" }] },
  // Dining room: x -18..-6, z -13..-3
  { axis: "x", at: -13, from: -18, to: -6, openings: [{ from: -17.8, to: -7.6, height: 3.2, kind: "window" }] },
  { axis: "z", at: -18, from: -13, to: -3, openings: [{ from: -12.8, to: -5.6, height: 3.2, kind: "window" }] },
  { axis: "x", at: -3, from: -18, to: -6, openings: [{ from: -15.5, to: -12.9, height: 2.7, kind: "door" }] },
  // Kitchen: x -18..-8, z -3..7
  { axis: "z", at: -8, from: -3, to: 7 },
  { axis: "x", at: 7, from: -18, to: -8 },
  { axis: "z", at: -18, from: -3, to: 7, openings: [{ from: 0.6, to: 3, height: 2.7, kind: "door" }] },
  // Gallery hall: x -36..-18, z -0.9..4.5
  { axis: "x", at: -0.9, from: -36, to: -18 },
  { axis: "x", at: 4.5, from: -36, to: -18 },
  // Arch room: x -48..-36, z -4.2..7.8
  { axis: "z", at: -36, from: -4.2, to: 7.8, openings: [{ from: 0.6, to: 3, height: 2.7, kind: "door" }] },
  { axis: "x", at: -4.2, from: -48, to: -36 },
  { axis: "x", at: 7.8, from: -48, to: -36 },
  { axis: "z", at: -48, from: -4.2, to: 7.8, openings: [{ from: -1.5, to: 1.5, height: 3.3, kind: "arch" }] },
];

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** [progress, x, y, z, yaw, pitch]. Progress 0..5.5: whole numbers are chapter starts. */
const KEYS: number[][] = [
  // Living room, then left through the first doorway
  [0, -2.4, 1.6, 0.9, -13, -1],
  [0.18, -2.3, 1.6, -0.2, -11, -1],
  [0.5, -3, 1.56, -4.6, 8, -2],
  [0.72, -4.1, 1.58, -7.7, 66, -2],
  [0.84, -6, 1.6, -8.4, 88, -1],
  // Dining room
  [1, -7.6, 1.6, -7.7, 80, -2],
  [1.28, -8.5, 1.6, -7, 79, -2],
  [1.58, -11.6, 1.58, -5.4, 108, -3],
  [1.76, -13.9, 1.58, -4.5, 160, -2],
  [1.86, -14.2, 1.6, -3, 180, -1],
  // Kitchen
  [2, -14.5, 1.62, -1.7, 194, -4],
  [2.32, -14.7, 1.62, -0.9, 191, -4],
  [2.6, -15.4, 1.6, 0.8, 150, -3],
  [2.78, -16.8, 1.6, 1.75, 98, -1],
  [2.87, -18, 1.6, 1.8, 90, 0],
  // Gallery hall: swings from picture to picture
  [3, -19.4, 1.6, 2.7, 46, 0],
  [3.12, -19.7, 1.6, 2.9, 40, 0],
  [3.23, -23, 1.6, 0.9, 136, 0],
  [3.3, -23.4, 1.6, 0.7, 149, 0],
  [3.41, -26.7, 1.6, 2.7, 44, 0],
  [3.48, -27.1, 1.6, 2.9, 38, 0],
  [3.59, -30.4, 1.6, 0.9, 136, 0],
  [3.68, -30.8, 1.6, 0.7, 149, 0],
  [3.84, -34.4, 1.6, 1.7, 94, 0],
  [3.9, -36, 1.6, 1.8, 90, 0],
  // Arch room, then out through the arch
  [4, -37.4, 1.6, 2.2, 82, 1],
  [4.6, -41.4, 1.6, 1.4, 84, 1],
  [4.8, -45, 1.6, 0.3, 90, 1],
  [4.9, -48, 1.62, 0, 90, 1],
  // Terrace
  [5, -50, 1.68, 0.3, 88, 1],
  [5.5, -52.6, 1.75, 0.3, 90, 2],
];

export const ROUTE_END = KEYS[KEYS.length - 1][0];

/** Monotone (Fritsch-Carlson) slopes: smooth, and never overshoots into a wall. */
const SLOPES: number[][] = KEYS.map((_, i) =>
  [1, 2, 3, 4, 5].map((c) => {
    if (i === 0 || i === KEYS.length - 1) return 0;
    const h0 = KEYS[i][0] - KEYS[i - 1][0];
    const h1 = KEYS[i + 1][0] - KEYS[i][0];
    const d0 = (KEYS[i][c] - KEYS[i - 1][c]) / h0;
    const d1 = (KEYS[i + 1][c] - KEYS[i][c]) / h1;
    if (d0 * d1 <= 0) return 0;
    const w0 = 2 * h1 + h0;
    const w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  })
);

export function poseAt(progress: number): Pose {
  const s = Math.min(ROUTE_END, Math.max(0, progress));
  let i = 0;
  while (i < KEYS.length - 2 && s > KEYS[i + 1][0]) i++;
  const h = KEYS[i + 1][0] - KEYS[i][0];
  const t = (s - KEYS[i][0]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const [x, y, z, yaw, pitch] = [1, 2, 3, 4, 5].map(
    (c) =>
      (2 * t3 - 3 * t2 + 1) * KEYS[i][c] +
      (t3 - 2 * t2 + t) * h * SLOPES[i][c - 1] +
      (3 * t2 - 2 * t3) * KEYS[i + 1][c] +
      (t3 - t2) * h * SLOPES[i + 1][c - 1]
  );
  return { x, y, z, yaw, pitch };
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Text opacity of a chapter: in as the camera arrives, out before it walks on. */
export function chapterOpacity(index: number, progress: number): number {
  const { height, hold } = CHAPTERS[index];
  const isLast = index === CHAPTERS.length - 1;
  const local = progress - index;
  const screens = local * (local < 0 ? CHAPTERS[Math.max(0, index - 1)].height : height);
  const fadeIn = index === 0 ? 1 : smooth(-0.3, -0.02, screens);
  return fadeIn * (isLast ? 1 : 1 - smooth(hold, hold + 0.35, screens));
}

/** Which of `count` steps is showing while a chapter's text is held. */
export function stepAt(index: number, progress: number, count: number): number {
  const { height, hold } = CHAPTERS[index];
  const t = ((progress - index) * height) / hold;
  return Math.min(count - 1, Math.max(0, Math.floor(t * count)));
}

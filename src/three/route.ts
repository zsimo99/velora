/**
 * Floor plan and camera route of the house. Pure data and maths (no three.js), so
 * route.test.ts can prove the camera only ever crosses a wall through its doorway.
 *
 * Units are metres. The camera starts facing -z (north). Yaw is in degrees and grows
 * to the left: 0 = north, 90 = west (-x), 180 = south (+z).
 */

/** Scroll height of each chapter and how long its text stays, both in screens. */
export const CHAPTERS = [
  { id: "hero", room: "Living room", topic: "Welcome", height: 2.5, hold: 0.45, steps: 1 },
  { id: "about", room: "Dining room", topic: "About us", height: 3.2, hold: 1.7, steps: 2 },
  { id: "services", room: "Kitchen", topic: "Services", height: 3.8, hold: 2.4, steps: 3 },
  { id: "projects", room: "Gallery", topic: "Projects", height: 5.6, hold: 4.2, steps: 4 },
  { id: "process", room: "Studio", topic: "How we work", height: 4.6, hold: 3.4, steps: 4 },
  { id: "contact", room: "Terrace", topic: "Contact", height: 1.8, hold: 0.8, steps: 1 },
] as const;

/** Room outlines for the floor plan: [x0, z0, x1, z1], in chapter order. */
export const FOOTPRINTS = [
  [-6, -12, 6, 2],
  [-18, -13, -6, -3],
  [-18, -3, -8, 7],
  [-36, -0.9, -18, 4.5],
  [-48, -4.2, -36, 7.8],
  [-63, -8.8, -48, 8.8],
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
  [1.5, -8.5, 1.6, -7, 79, -2],
  [1.7, -11.6, 1.58, -5.4, 108, -3],
  [1.83, -13.9, 1.58, -4.5, 160, -2],
  [1.9, -14.2, 1.6, -3, 180, -1],
  // Kitchen
  [2, -14.5, 1.62, -1.7, 194, -4],
  [2.6, -14.7, 1.62, -0.9, 191, -4],
  [2.76, -15.4, 1.6, 0.8, 150, -3],
  [2.87, -16.8, 1.6, 1.75, 98, -1],
  [2.93, -18, 1.6, 1.8, 90, 0],
  // Gallery hall: swings from picture to picture
  [3.01, -19.4, 1.6, 2.7, 46, 0],
  [3.14, -19.7, 1.6, 2.9, 40, 0],
  [3.24, -23, 1.6, 0.9, 136, 0],
  [3.33, -23.4, 1.6, 0.7, 149, 0],
  [3.43, -26.7, 1.6, 2.7, 44, 0],
  [3.52, -27.1, 1.6, 2.9, 38, 0],
  [3.62, -30.4, 1.6, 0.9, 136, 0],
  [3.72, -30.8, 1.6, 0.7, 149, 0],
  [3.87, -34.4, 1.6, 1.7, 94, 0],
  [3.92, -36, 1.6, 1.8, 90, 0],
  // Arch room, then out through the arch
  [4, -37.4, 1.6, 2.2, 82, 1],
  [4.72, -41.4, 1.6, 1.4, 84, 1],
  [4.86, -45, 1.6, 0.3, 90, 1],
  [4.92, -48, 1.62, 0, 90, 1],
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

/** Which step is showing while a chapter's text is held. */
export function stepAt(index: number, progress: number): number {
  const { height, hold, steps } = CHAPTERS[index];
  const t = ((progress - index) * height) / hold;
  return Math.min(steps - 1, Math.max(0, Math.floor(t * steps)));
}

/** Fades something in and out between two points on the route. */
export const windowOpacity = (from: number, to: number, progress: number) =>
  smooth(from, from + 0.04, progress) * (1 - smooth(to - 0.04, to, progress));

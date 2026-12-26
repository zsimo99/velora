/**
 * Renders the view from the house: a ray-marched alpine valley with a lake, haze and
 * town lights, once per mood. Run with: npm run sky
 */
import { mkdirSync } from "node:fs";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import sharp from "sharp";
import { mulberry } from "./kit.ts";

const OUT = new URL("../../public/house/", import.meta.url).pathname;
/** Must match the sky dome in stage.ts: full turn, and this many degrees up and down. */
const UP = 48;
const DOWN = 22;
const W = process.argv.includes("draft") ? 2048 : 6144;
const H = Math.round((W * (UP + DOWN)) / 360);
const EYE = 430; // metres above the lake

type RGB = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

interface Mood {
  zenith: RGB;
  middle: RGB;
  horizon: RGB;
  /** Glow around the place where the sun went down, or will come up. */
  glow: RGB;
  sun: number; // compass angle, degrees from north towards west
  ambient: RGB;
  lights: number;
  stars: number;
  cloud: RGB;
  haze: number;
  exposure: number;
}
const MOODS: Record<string, Mood> = {
  dusk: { zenith: [0.055, 0.085, 0.19], middle: [0.2, 0.2, 0.34], horizon: [0.62, 0.4, 0.38], glow: [1.5, 0.62, 0.24], sun: 62, ambient: [0.15, 0.16, 0.25], lights: 1, stars: 0.12, cloud: [1.25, 0.52, 0.36], haze: 1, exposure: 1 },
  nocturne: { zenith: [0.004, 0.007, 0.018], middle: [0.011, 0.016, 0.036], horizon: [0.045, 0.045, 0.07], glow: [0.12, 0.05, 0.035], sun: 62, ambient: [0.012, 0.016, 0.03], lights: 1.5, stars: 1, cloud: [0.03, 0.03, 0.045], haze: 0.8, exposure: 1 },
  dawn: { zenith: [0.17, 0.27, 0.47], middle: [0.42, 0.5, 0.64], horizon: [0.92, 0.8, 0.74], glow: [1.5, 1.0, 0.66], sun: 320, ambient: [0.36, 0.42, 0.54], lights: 0.25, stars: 0, cloud: [1.3, 1.0, 0.86], haze: 1.5, exposure: 1 },
};

/* Gradient noise on a plain lattice, enough range for the whole landscape */
const random = mulberry(9);
const PERM = Uint16Array.from({ length: 65536 }, () => Math.floor(random() * 65536));
const hash = (x: number, y: number) => PERM[(PERM[x & 65535] + y) & 65535] / 65535;
function noise(x: number, y: number) {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  let [tx, ty] = [x - x0, y - y0];
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  return mix(mix(hash(x0, y0), hash(x0 + 1, y0), tx), mix(hash(x0, y0 + 1), hash(x0 + 1, y0 + 1), tx), ty);
}
function fbm(x: number, y: number, octaves: number) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x, y) * amp;
    total += amp;
    amp *= 0.5;
    [x, y] = [x * 1.62 + y * 1.18 + 17.3, y * 1.62 - x * 1.18 + 9.1];
  }
  return sum / total;
}

/** Ground height in metres; the lake is at zero. */
function ground(x: number, y: number, octaves: number) {
  const r = Math.hypot(x, y);
  const [wx, wy] = [x + (fbm(x / 5200, y / 5200, 3) - 0.5) * 4200, y + (fbm(x / 5200 + 40, y / 5200, 3) - 0.5) * 4200];
  let ridge = 0, amp = 0.5, total = 0, last = 1;
  let [u, v] = [wx / 7400 + 3.1, wy / 7400 + 7.7];
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise(u, v) * 2 - 1);
    const s = n * n * last;
    ridge += s * amp;
    last = clamp(s * 1.9);
    total += amp;
    amp *= 0.49;
    [u, v] = [u * 1.6 + v * 1.2, v * 1.6 - u * 1.2];
  }
  ridge /= total;
  // A valley around the viewer, peaks beyond
  const rise = smooth(1900, 9500, r + (fbm(x / 3000 + 9, y / 3000, 2) - 0.5) * 3800);
  const far = smooth(9000, 26000, r);
  return -70 + rise * (90 + Math.pow(ridge, 1.25) * (1000 + far * 2300)) + (fbm(x / 900, y / 900, 3) - 0.5) * 150 * (0.35 + rise);
}

if (isMainThread) {
  mkdirSync(OUT, { recursive: true });
  const names = Object.keys(MOODS).filter((k) => !process.argv.some((a) => a in MOODS) || process.argv.includes(k));
  const image = new SharedArrayBuffer(W * H * 4 * 4 * 1); // distance, slope light, height, wetness per pixel
  const next = new Int32Array(new SharedArrayBuffer(4));
  const pool = Array.from({ length: 7 }, () => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }));
  const all = (job: object) => {
    next[0] = 0;
    return Promise.all(pool.map((w) => new Promise((done, fail) => {
      w.once("message", done);
      w.once("error", fail);
      w.postMessage({ ...job, image, next });
    })));
  };
  const out = new SharedArrayBuffer(W * H * 3 * 4);
  await all({ march: true });
  for (const name of names) {
    await all({ mood: name, out });
    const light = new Float32Array(out);
    lamps(light, new Float32Array(image), MOODS[name]);
    const px = Buffer.alloc(W * H * 3);
    for (let i = 0; i < px.length; i++) {
      const v = light[i];
      const srgb = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - 0.055;
      px[i] = Math.max(0, Math.min(255, Math.floor(srgb * 255 + Math.random())));
    }
    const file = await sharp(px, { raw: { width: W, height: H, channels: 3 } }).blur(0.6).avif({ quality: 66, effort: 4 }).toFile(`${OUT}sky-${name}.avif`);
    console.log(`sky-${name}.avif ${W}x${H} ${Math.round(file.size / 1024)} KB`);
  }
  await Promise.all(pool.map((w) => w.terminate()));
} else parentPort!.on("message", (job) => {
  const data = new Float32Array(job.image as SharedArrayBuffer);
  const next = job.next as Int32Array;
  for (;;) {
    const start = Atomics.add(next, 0, 32);
    if (start >= W) break;
    for (let x = start; x < Math.min(W, start + 32); x++) {
      if (job.march) march(x, data);
      else paint(x, data, new Float32Array(job.out), MOODS[job.mood]);
    }
  }
  parentPort!.postMessage(0);
});

/** Walks outward along one compass direction, filling the column from the bottom up. */
function march(x: number, data: Float32Array) {
  const angle = (x / W) * Math.PI * 2;
  const [dx, dy] = [Math.sin(angle), Math.cos(angle)];
  let row = H - 1;
  const slopeAt = (r: number) => Math.tan(((UP - ((r + 0.5) / H) * (UP + DOWN)) * Math.PI) / 180);
  for (let i = 0; i < H; i++) data[(i * W + x) * 4] = 0;
  for (let d = 260; d < 46000 && row >= 0; d *= 1.0032) {
    const [px, py] = [dx * d, dy * d];
    const h = Math.max(0, ground(px, py, d < 14000 ? 9 : 7));
    const curve = (d * d) / 12742000;
    const slope = (h - curve - EYE) / d;
    let light = 0;
    let steep = 0;
    let first = true;
    while (row >= 0 && slopeAt(row) < slope) {
      if (first) {
        first = false;
        const e = Math.max(14, d * 0.0022);
        const gx = (ground(px + e, py, 8) - ground(px - e, py, 8)) / (2 * e);
        const gy = (ground(px, py + e, 8) - ground(px, py - e, 8)) / (2 * e);
        const l = Math.hypot(gx, gy, 1);
        light = Math.atan2(gy, gx) + 10; // direction the slope faces
        steep = 1 / l;
      }
      const k = (row * W + x) * 4;
      data[k] = d;
      data[k + 1] = light;
      data[k + 2] = steep;
      data[k + 3] = h;
      row--;
    }
  }
}

function skyColour(m: Mood, azimuth: number, elevation: number): RGB {
  const e = Math.max(0, elevation);
  const toSun = Math.cos(((azimuth - m.sun) * Math.PI) / 180);
  let c = lerp(m.middle, m.zenith, smooth(6, 46, e));
  c = lerp(c, m.horizon, Math.exp(-e / 9));
  const near = Math.pow(clamp(toSun * 0.5 + 0.5), 2.6);
  const g = near * (Math.exp(-e / 5.5) * 0.9 + Math.exp(-e / 16) * 0.28);
  return [c[0] + m.glow[0] * g, c[1] + m.glow[1] * g, c[2] + m.glow[2] * g];
}

function paint(x: number, data: Float32Array, out: Float32Array, m: Mood) {
  // Pixels run clockwise from north; moods count towards west
  const azimuth = -(x / W) * 360;
  const a = (x / W) * Math.PI * 2;
  const sun = (-m.sun * Math.PI) / 180;
  const [sx, sy] = [Math.sin(sun), Math.cos(sun)];
  const air = skyColour(m, azimuth, 1.2);
  const hazeColour: RGB = lerp(air, [m.ambient[0] * 1.5, m.ambient[1] * 1.6, m.ambient[2] * 1.7], 0.62);
  for (let y = 0; y < H; y++) {
    const elevation = UP - ((y + 0.5) / H) * (UP + DOWN);
    const k = (y * W + x) * 4;
    const d = data[k];
    let c: RGB;
    if (!d) {
      c = skyColour(m, azimuth, elevation);
      // Long high cloud, drawn on a plane overhead so it converges at the horizon
      const t = 1 / Math.tan((Math.max(1.6, elevation) * Math.PI) / 180);
      const [u, v] = [Math.sin(a) * t, Math.cos(a) * t];
      const n = fbm(u * 0.62 + 5, v * 1.9 + u * 0.4, 7);
      const veil = smooth(0.5, 0.78, n) * smooth(1.5, 7, elevation) * (1 - smooth(26, 46, elevation) * 0.6);
      const near = Math.pow(clamp(Math.cos(((azimuth - m.sun) * Math.PI) / 180) * 0.5 + 0.5), 1.4);
      const lit: RGB = [mix(c[0], m.cloud[0], near), mix(c[1], m.cloud[1], near), mix(c[2], m.cloud[2], near)];
      c = lerp(c, lerp([c[0] * 1.12, c[1] * 1.08, c[2] * 1.1], lit, 0.75), veil * 0.62);
      if (m.stars) {
        const s = hash(x * 3 + 11, y * 5 + 7);
        if (s > 0.9988) c = lerp(c, [1, 0.95, 0.86], m.stars * smooth(6, 24, elevation) * Math.pow(hash(x, y), 3));
      }
    } else {
      const height = data[k + 3];
      const [px, py] = [Math.sin(a) * d, Math.cos(a) * d];
      if (height <= 0.01) {
        // Lake: mirrors the sky just above the far shore, broken by ripples
        const ripple = fbm(px / 46, py / 46, 3) - 0.5;
        const up = skyColour(m, azimuth, Math.abs(elevation) + 3 + ripple * 9);
        c = lerp([up[0] * 0.62, up[1] * 0.66, up[2] * 0.72], m.ambient, 0.12);
      } else {
        const facing = data[k + 1] - 10;
        const steep = data[k + 2];
        const flat = Math.sqrt(Math.max(0, 1 - steep * steep));
        const toward = -(Math.cos(facing) * sx + Math.sin(facing) * sy) * flat + steep * 0.12;
        const snowLine = 1050 + (fbm(px / 700, py / 700, 4) - 0.5) * 900;
        const snow = smooth(snowLine, snowLine + 420, height) * smooth(0.5, 0.78, steep);
        const woods = 1 - smooth(560, 1050, height + (fbm(px / 240, py / 240, 4) - 0.5) * 520);
        const grain = 0.72 + fbm(px / (18 + d / 90), py / (18 + d / 90), 3) * 0.56;
        const rock: RGB = lerp([0.2, 0.18, 0.17], [0.045, 0.06, 0.042], woods);
        const albedo = lerp([rock[0] * grain, rock[1] * grain, rock[2] * grain], [0.78, 0.8, 0.84], snow);
        const key = Math.max(0, toward) * 1.5;
        c = [0, 1, 2].map((i) => albedo[i] * (m.ambient[i] * (0.6 + steep * 1.5) + (m.glow[i] * 0.55 + m.horizon[i] * 0.3) * key)) as RGB;
      }
      const thick = m.haze * (d / 34000) * Math.exp(-Math.max(0, height) / 2600) + m.haze * 0.35 * Math.exp(-height / 130) * smooth(1500, 9000, d);
      c = lerp(c, hazeColour, 1 - Math.exp(-thick));
    }
    const o = (y * W + x) * 3;
    for (let i = 0; i < 3; i++) out[o + i] = (c[i] * m.exposure * (1 + c[i] * 0.12)) / (1 + c[i] * 0.55);
  }
}

/** Villages along the shore: soft points of light with a small halo. */
function lamps(out: Float32Array, data: Float32Array, m: Mood) {
  const pick = mulberry(77);
  let placed = 0;
  for (let tries = 0; tries < 400000 && placed < 1500 * m.lights; tries++) {
    const x = Math.floor(pick() * W);
    const y = Math.floor(H * (UP / (UP + DOWN)) + pick() * H * 0.16);
    const k = (Math.min(H - 1, y) * W + x) * 4;
    const [d, h] = [data[k], data[k + 3]];
    if (!d || h < 1 || h > 420 || d > 12500) continue;
    const a = (x / W) * Math.PI * 2;
    const town = fbm((Math.sin(a) * d) / 1300 + 3, (Math.cos(a) * d) / 1300, 3);
    if (pick() > smooth(0.5, 0.66, town)) continue;
    placed++;
    const s = (W / 6144) * (0.55 + pick() * 0.75);
    const power = (0.5 + pick()) * Math.min(1.6, 4200 / d) * Math.min(1, 0.45 + m.lights * 0.55);
    const warm = pick() > 0.12 ? [1, 0.62, 0.28] : [0.85, 0.92, 1];
    const reach = Math.ceil(s * 5);
    for (let j = -reach; j <= reach; j++)
      for (let i = -reach; i <= reach; i++) {
        const [qx, qy] = [(x + i + W) % W, y + j];
        if (qy < 0 || qy >= H) continue;
        const r2 = (i * i + j * j) / (s * s);
        const g = Math.exp(-r2 * 0.9) * 0.95 + Math.exp(-r2 * 0.12) * 0.09;
        for (let c = 0; c < 3; c++) out[(qy * W + qx) * 3 + c] += g * power * warm[c];
      }
  }
}

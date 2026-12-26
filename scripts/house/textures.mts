/**
 * Paints the house's materials: colour, surface relief (normal map) and gloss.
 * Every texture tiles. Run with: npm run textures
 */
import { mkdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import sharp from "sharp";
import { mulberry } from "./kit.ts";
import { SURFACES } from "./surfaces.ts";

const OUT = new URL("../../public/house/", import.meta.url).pathname;
type RGB = [number, number, number];
type Field = Float32Array;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgb = (hex: number): RGB => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const tint = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Tiling value noise; `fx`/`fy` are whole cells across the tile. */
function noise(fx: number, fy: number, seed: number) {
  const random = mulberry(seed);
  const grid = Float32Array.from({ length: fx * fy }, random);
  return (u: number, v: number) => {
    const x = (((u % 1) + 1) % 1) * fx;
    const y = (((v % 1) + 1) % 1) * fy;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    let tx = x - x0;
    let ty = y - y0;
    tx *= tx * tx * (tx * (tx * 6 - 15) + 10) / tx || 0;
    ty *= ty * ty * (ty * (ty * 6 - 15) + 10) / ty || 0;
    const a = x0 % fx, b = (x0 + 1) % fx, c = (y0 % fy) * fx, d = ((y0 + 1) % fy) * fx;
    return mix(mix(grid[c + a], grid[c + b], tx), mix(grid[d + a], grid[d + b], tx), ty);
  };
}
function fbm(fx: number, fy: number, octaves: number, seed: number, gain = 0.5) {
  const layers = Array.from({ length: octaves }, (_, i) => noise(fx << i, fy << i, seed + i * 17));
  const norm = layers.reduce((s, _, i) => s + gain ** i, 0);
  return (u: number, v: number) => layers.reduce((s, n, i) => s + n(u, v) * gain ** i, 0) / norm;
}

interface Paint {
  size: number;
  /** Tile size in metres, only used to scale the relief. */
  metres: number;
  /** Returns colour, height in millimetres, and roughness. */
  at: (u: number, v: number) => [RGB, number, number];
  gloss?: boolean;
  relief?: boolean;
}

const PAINTS: Record<string, () => Paint> = {
  plaster: () => {
    const cloud = fbm(2, 2, 6, 11);
    const warp = fbm(3, 3, 3, 31);
    const trowelA = fbm(5, 26, 5, 47);
    const trowelB = fbm(26, 5, 5, 53);
    const pick = fbm(4, 4, 2, 61);
    const grit = noise(420, 420, 71);
    const base = rgb(SURFACES.plaster);
    return {
      size: 1024, metres: 3,
      at: (u, v) => {
        const w = warp(u, v) * 0.16;
        const stroke = mix(trowelA(u + w, v + w * 0.6), trowelB(u - w * 0.7, v + w), smooth(0.4, 0.6, pick(u, v)));
        const c = cloud(u + w, v - w);
        const k = 0.84 + c * 0.24 + (stroke - 0.5) * 0.07 + (grit(u, v) - 0.5) * 0.05;
        return [blend(tint(base, k), [120, 104, 88], 0.12 * smooth(0.55, 0.75, c)), stroke * 1.1 + c * 1.6 + grit(u, v) * 0.16, 0.8];
      },
    };
  },
  floor: () => {
    // Honed stone in 1.2 m slabs, each cut from a different part of the block
    const cloud = fbm(5, 5, 6, 101);
    const vein = fbm(4, 4, 6, 131);
    const fine = fbm(60, 60, 3, 151);
    const wear = fbm(6, 6, 4, 171);
    const base = rgb(SURFACES.floor);
    return {
      size: 1536, metres: 2.4, gloss: true,
      at: (u, v) => {
        const [sx, sy] = [Math.floor(u * 2), Math.floor(v * 2)];
        const id = sx + sy * 2;
        const [fu, fv] = [(u * 2) % 1, (v * 2) % 1];
        const edge = Math.min(fu, 1 - fu, fv, 1 - fv) * 1200; // mm to the joint
        const joint = smooth(1.2, 2.6, edge);
        const [a, b] = id % 3 === 0 ? [u + id * 0.37, v + id * 0.21] : [v + id * 0.41, u + id * 0.13];
        const c = cloud(a, b);
        const line = Math.pow(1 - Math.abs(vein(a * 1, b * 1) - 0.5) * 2, 26);
        const k = 0.8 + c * 0.36 + (fine(u, v) - 0.5) * 0.14 + [0.03, -0.035, 0.0, -0.015][id];
        const stone = blend(tint(base, k), [170, 160, 148], line * 0.3);
        const rough = 0.2 + (wear(u, v) - 0.5) * 0.26 + (1 - joint) * 0.5;
        return [blend([38, 35, 32], stone, joint), joint * 0.9 + smooth(2, 9, edge) * 0.25 + fine(u, v) * 0.03, clamp(rough)];
      },
    };
  },
  walnut: () => {
    // Quarter-sawn boards: long grain, darker late wood, pores
    const bend = fbm(2, 1, 3, 211);
    const grain = fbm(26, 1, 4, 221, 0.62);
    const streak = fbm(130, 2, 3, 231, 0.6);
    const pore = noise(560, 14, 241);
    const tone = fbm(3, 1, 3, 251);
    const base = rgb(SURFACES.walnut);
    return {
      size: 1024, metres: 1.2, gloss: true,
      at: (u, v) => {
        const x = u + (bend(u, v) - 0.5) * 0.07;
        const g = grain(x, v);
        const ring = 0.5 + 0.5 * Math.sin((x * 17 + g * 5.5) * Math.PI * 2);
        const s = streak(x, v);
        const p = smooth(0.74, 0.95, pore(x, v)) * 0.8;
        const k = 0.68 + tone(u, v) * 0.42 + Math.pow(ring, 2.2) * 0.17 + (s - 0.5) * 0.5;
        const c = blend(tint(base, k), tint([84, 60, 44], k), 0.3 * ring);
        return [tint(c, 1 - p * 0.24), -p * 0.35 + s * 0.12, clamp(0.46 + p * 0.3 + (s - 0.5) * 0.2)];
      },
    };
  },
  travertine: () => {
    const strata = fbm(1, 13, 6, 301, 0.58);
    const drift = fbm(3, 3, 4, 311);
    const hole = fbm(22, 90, 3, 321);
    const patch = fbm(5, 12, 3, 331);
    const base = rgb(SURFACES.travertine);
    return {
      size: 1024, metres: 1.6, gloss: true,
      at: (u, v) => {
        const y = v + (drift(u, v) - 0.5) * 0.09;
        const s = strata(u, y);
        const band = strata(u + 0.3, y * 1 + 0.5);
        const pit = smooth(0.66, 0.73, hole(u, y)) * smooth(0.45, 0.62, patch(u, y));
        const c = blend(tint(base, 0.8 + s * 0.4), [176, 148, 114], smooth(0.5, 0.72, band) * 0.5);
        return [tint(c, 1 - pit * 0.26), -pit * 1.6 + s * 0.1, clamp(0.44 + pit * 0.45 + (s - 0.5) * 0.2)];
      },
    };
  },
  marble: () => {
    // Dark emperador: broken brown ground with fine pale crackle
    const ground = fbm(4, 4, 6, 401);
    const w1 = fbm(3, 3, 5, 411);
    const w2 = fbm(3, 3, 5, 421);
    const a = fbm(4, 4, 4, 431);
    const b = fbm(9, 9, 4, 441);
    const mask = fbm(3, 3, 3, 451);
    const base = rgb(SURFACES.marble);
    return {
      size: 1536, metres: 1.8,
      at: (u, v) => {
        const [x, y] = [u + (w1(u, v) - 0.5) * 0.34, v + (w2(u, v) - 0.5) * 0.34];
        const thick = Math.pow(1 - clamp(Math.abs(a(x, y) - 0.5) * 11), 3) * smooth(0.42, 0.66, mask(u, v));
        const thin = Math.pow(1 - clamp(Math.abs(b(x, y) - 0.5) * 19), 4) * 0.55;
        const g = ground(x, y);
        const c = blend(tint(base, 0.55 + g * 0.95), [98, 70, 50], smooth(0.5, 0.8, g) * 0.22);
        return [blend(c, [196, 170, 140], clamp(thick * 0.62 + thin * 0.5)), 0, 0.12];
      },
      relief: false,
    };
  },
  boucle: () => {
    // Looped yarn: scattered soft knots at two sizes
    const loops = (cells: number, seed: number) => {
      const random = mulberry(seed);
      const px = Float32Array.from({ length: cells * cells * 3 }, random);
      return (u: number, v: number) => {
        const x = u * cells, y = v * cells;
        const [x0, y0] = [Math.floor(x), Math.floor(y)];
        let h = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const k = ((((y0 + j) % cells) + cells) % cells) * cells + ((((x0 + i) % cells) + cells) % cells);
            const d = Math.hypot(x0 + i + px[k * 3] - x, y0 + j + px[k * 3 + 1] - y);
            const ring = 1 - Math.abs(d - 0.36) * 2.6;
            h = Math.max(h, ring * (0.7 + px[k * 3 + 2] * 0.3), (0.8 - d) * 0.7);
          }
        return clamp(h);
      };
    };
    const big = loops(30, 501);
    const small = loops(62, 511);
    const shade = fbm(3, 3, 3, 521);
    const base = rgb(SURFACES.boucle);
    return {
      size: 768, metres: 0.42,
      at: (u, v) => {
        const h = Math.max(big(u, v), small(u, v) * 0.72);
        return [tint(base, 0.8 + h * 0.2 + (shade(u, v) - 0.5) * 0.1), h * 4.2, 1];
      },
    };
  },
  rug: () => {
    const wander = fbm(6, 6, 3, 601);
    const tone = fbm(4, 4, 5, 611);
    const fleck = noise(150, 150, 621);
    const base = rgb(SURFACES.rug);
    return {
      size: 1024, metres: 0.8,
      at: (u, v) => {
        const row = v * 58;
        const offset = Math.floor(row) % 2 ? 0.5 : 0;
        const x = u * 40 + offset + (wander(u, v) - 0.5) * 0.7;
        const [a, b] = [(x % 1) - 0.5, (row % 1) - 0.5];
        const h = clamp(1 - (a * a * 3.4 + b * b * 4.4));
        const k = 0.52 + h * 0.4 + (tone(u, v) - 0.5) * 0.4 + (fleck(u, v) - 0.5) * 0.24;
        return [tint(base, k * 1.18), h * 5.5, 1];
      },
    };
  },
  linen: () => {
    const slubX = fbm(4, 150, 2, 701);
    const slubY = fbm(150, 4, 2, 711);
    const base = rgb(SURFACES.linen);
    return {
      size: 768, metres: 0.3,
      at: (u, v) => {
        const [x, y] = [u * 150, v * 150];
        const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
        const wx = Math.sin((x % 1) * Math.PI) * (0.7 + slubY(u, v) * 0.6);
        const wy = Math.sin((y % 1) * Math.PI) * (0.7 + slubX(u, v) * 0.6);
        const h = over ? wx : wy;
        return [tint(base, 0.74 + h * 0.2 + (over ? slubY(u, v) : slubX(u, v)) * 0.16), h * 0.5, 1];
      },
    };
  },
  leaf: () => {
    // Sixteen leaves side by side, from young grey-green to old bronze-green
    const random = mulberry(801);
    const hue = Array.from({ length: 16 }, () => blend([104, 118, 82], random() > 0.75 ? [128, 116, 70] : [66, 82, 54], random()));
    return {
      size: 512, metres: 0.1, relief: false,
      at: (u, v) => {
        const k = u * 16;
        const across = Math.abs((k % 1) - 0.5) * 2;
        const rib = 1 - smooth(0.02, 0.1, across);
        return [blend(tint(hue[Math.floor(k) % 16], 0.82 + v * 0.25 - across * 0.1), [168, 172, 132], rib * 0.45), 0, 0.5];
      },
    };
  },
};

if (isMainThread) {
  mkdirSync(OUT, { recursive: true });
  const jobs = Object.keys(PAINTS).filter((k) => process.argv.length < 3 || process.argv.includes(k));
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism() - 1) }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url));
    const next = () => {
      const job = jobs.shift();
      if (job) worker.postMessage(job);
      else void worker.terminate().then(() => done());
    };
    worker.on("message", (text) => {
      console.log(text);
      next();
    });
    worker.on("error", fail);
    next();
  })));
} else {
  parentPort!.on("message", async (name: string) => {
    const { size, metres, at, gloss = false, relief = true } = PAINTS[name]();
    const height: Field = new Float32Array(size * size);
    const colour = Buffer.alloc(size * size * 3);
    const rough = Buffer.alloc(size * size * 3);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const [c, h, r] = at((x + 0.5) / size, 1 - (y + 0.5) / size);
        for (let k = 0; k < 3; k++) colour[i * 3 + k] = Math.min(255, Math.max(0, c[k]));
        height[i] = h;
        rough.fill(Math.round(r * 255), i * 3, i * 3 + 3);
      }
    const raw = { raw: { width: size, height: size, channels: 3 as const } };
    const files = [await sharp(colour, raw).avif({ quality: 68, effort: 4 }).toFile(`${OUT}${name}.avif`)];
    if (gloss) files.push(await sharp(rough, raw).resize(512).avif({ quality: 60 }).toFile(`${OUT}${name}-rough.avif`));
    if (relief) {
      const px = Buffer.alloc(size * size * 3);
      const mm = (metres * 1000) / size; // millimetres per pixel
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const q = (dx: number, dy: number) => height[((y + dy + size) % size) * size + ((x + dx + size) % size)];
          const [nx, ny] = [(q(-1, 0) - q(1, 0)) / (2 * mm), (q(0, 1) - q(0, -1)) / (2 * mm)];
          const l = Math.hypot(nx, ny, 1);
          px.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, (1 / l) * 127 + 128].map(Math.round), (y * size + x) * 3);
        }
      files.push(await sharp(px, raw).avif({ quality: 70, chromaSubsampling: "4:4:4", effort: 4 }).toFile(`${OUT}${name}-normal.avif`));
    }
    parentPort!.postMessage(`${name}: ${files.map((f) => `${Math.round(f.size / 1024)} KB`).join(", ")}`);
  });
}

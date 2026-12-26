/**
 * Builds the house once and ray-traces its light, so the page only has to draw it.
 * Writes public/house/house.bin (geometry) and light-*.avif (light maps).
 *
 *   npm run bake            full quality, a few minutes
 *   npm run bake -- draft   quick look
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { gzipSync } from "node:zlib";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import sharp from "sharp";
import * as THREE from "three";
import { ROUTE_END, poseAt } from "../../src/three/route.ts";
import { buildRooms } from "./rooms.ts";
import { SURFACES, type SurfaceName } from "./surfaces.ts";
import { buildBVH, createTracer, skyRadiance, type SceneData } from "./trace.ts";
import type { Materials } from "./kit.ts";

const OUT = new URL("../../public/house/", import.meta.url).pathname;
const LAYERS = 3; // lamps, sky, fire
const LAMP = [1, 0.6, 0.29];
const DOWNLIGHT = [1, 0.68, 0.4];
const FIRE = [1, 0.36, 0.09];
const PAD = 2;

interface Shared {
  scene: SceneData;
  /** Per texel: position, normal. */
  texel: Float32Array;
  flags: Uint8Array; // 1 = two-sided leaf
  lookup: Int32Array;
  size: number;
  direct: Float32Array;
  from: Float32Array;
  to: Float32Array;
  heading: Float32Array;
  bad: Float32Array;
  lines: Float32Array; // ax ay az bx by bz power
  spots: Float32Array; // from, to, power, cosOuter, cosInner
  fires: Float32Array; // x y z power radius
  next: Int32Array;
}

const shared = <T extends Float32Array | Int32Array | Uint8Array>(Type: new (b: SharedArrayBuffer) => T, n: number) =>
  new Type(new SharedArrayBuffer(n * (Type as unknown as { BYTES_PER_ELEMENT: number }).BYTES_PER_ELEMENT));

if (isMainThread) await main();
else work(workerData as Shared);

/* ------------------------------------------------------------------ workers */

function work(s: Shared) {
  const { cast, hit } = createTracer(s.scene);
  const count = s.flags.length;
  let seed = 1;
  const rnd = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };

  function direct(i: number) {
    const k = i * 6;
    const [px, py, pz, nx, ny, nz] = s.texel.subarray(k, k + 6);
    const ox = px + nx * 0.003, oy = py + ny * 0.003, oz = pz + nz * 0.003;
    const leaf = s.flags[i] === 1;
    const out = s.direct;
    const head = s.heading;
    const add = (layer: number, e: number, tint: number[], dx: number, dy: number, dz: number) => {
      const o = i * 9 + layer * 3;
      out[o] += e * tint[0];
      out[o + 1] += e * tint[1];
      out[o + 2] += e * tint[2];
      const w = e * 0.7;
      head[i * 4] += dx * w;
      head[i * 4 + 1] += dy * w;
      head[i * 4 + 2] += dz * w;
      head[i * 4 + 3] += w;
    };
    const facing = (c: number) => (leaf ? 0.25 + Math.abs(c) * 0.5 : c);

    // Line lights, sampled evenly by angle so nearby strips stay smooth
    for (let l = 0; l < s.lines.length; l += 7) {
      const ax = s.lines[l], ay = s.lines[l + 1], az = s.lines[l + 2];
      let ux = s.lines[l + 3] - ax, uy = s.lines[l + 4] - ay, uz = s.lines[l + 5] - az;
      const len = Math.hypot(ux, uy, uz);
      ux /= len;
      uy /= len;
      uz /= len;
      const t0 = (px - ax) * ux + (py - ay) * uy + (pz - az) * uz;
      const cx = ax + ux * t0 - px, cy = ay + uy * t0 - py, cz = az + uz * t0 - pz;
      const D = Math.max(0.03, Math.hypot(cx, cy, cz));
      const near = Math.hypot(D, Math.max(0, -t0, t0 - len));
      const power = s.lines[l + 6];
      if ((power * Math.min(len, 2 * near)) / (near * near) < 0.0025) continue;
      const a0 = Math.atan2(-t0, D);
      const a1 = Math.atan2(len - t0, D);
      const n = Math.min(10, Math.max(1, Math.ceil((a1 - a0) / 0.28)));
      for (let j = 0; j < n; j++) {
        const a = a0 + ((j + rnd()) / n) * (a1 - a0);
        const t = Math.tan(a) * D;
        let dx = cx + ux * t, dy = cy + uy * t, dz = cz + uz * t;
        const d = Math.hypot(dx, dy, dz);
        dx /= d;
        dy /= d;
        dz /= d;
        const c = facing(dx * nx + dy * ny + dz * nz);
        if (c <= 0) continue;
        const e = (power * c * (a1 - a0)) / (n * D);
        if (e < 1e-5 || cast(ox, oy, oz, dx, dy, dz, d - 0.045, true)) continue;
        add(0, e, LAMP, dx, dy, dz);
      }
    }
    for (let l = 0; l < s.spots.length; l += 9) {
      const S = s.spots;
      const reach = Math.hypot(S[l] - px, S[l + 1] - py, S[l + 2] - pz);
      if (S[l + 6] / (reach * reach) < 0.004) continue;
      const n = 10;
      for (let j = 0; j < n; j++) {
        const a = ((j + rnd()) / n) * Math.PI * 2;
        const r = Math.sqrt(rnd()) * 0.045;
        let dx = S[l] + Math.cos(a) * r - px, dy = S[l + 1] - py, dz = S[l + 2] + Math.sin(a) * r - pz;
        const d = Math.hypot(dx, dy, dz);
        dx /= d;
        dy /= d;
        dz /= d;
        const c = facing(dx * nx + dy * ny + dz * nz);
        const beam = -(dx * S[l + 3] + dy * S[l + 4] + dz * S[l + 5]);
        if (c <= 0 || beam < S[l + 7]) continue;
        const f = Math.min(1, (beam - S[l + 7]) / (S[l + 8] - S[l + 7]));
        if (cast(ox, oy, oz, dx, dy, dz, d - 0.03, true)) continue;
        add(0, (S[l + 6] * f * f * (3 - 2 * f) * c) / (d * d * n), DOWNLIGHT, dx, dy, dz);
      }
    }
    for (let l = 0; l < s.fires.length; l += 5) {
      const F = s.fires;
      if (F[l + 3] / ((F[l] - px) ** 2 + (F[l + 1] - py) ** 2 + (F[l + 2] - pz) ** 2) < 0.004) continue;
      const n = 14;
      for (let j = 0; j < n; j++) {
        const z = 1 - (2 * (j + rnd())) / n;
        const a = rnd() * Math.PI * 2;
        const q = Math.sqrt(1 - z * z) * F[l + 4];
        let dx = F[l] + Math.cos(a) * q - px, dy = F[l + 1] + z * F[l + 4] * 0.7 - py, dz = F[l + 2] + Math.sin(a) * q - pz;
        const d = Math.max(0.08, Math.hypot(dx, dy, dz));
        dx /= d;
        dy /= d;
        dz /= d;
        const c = facing(dx * nx + dy * ny + dz * nz);
        if (c <= 0 || cast(ox, oy, oz, dx, dy, dz, d - 0.02, true)) continue;
        add(2, (F[l + 3] * c) / (d * d * n), FIRE, dx, dy, dz);
      }
    }
  }

  const sky = [0, 0, 0];
  function gather(i: number, rays: number, last: boolean) {
    const k = i * 6;
    const [px, py, pz] = s.texel.subarray(k, k + 3);
    let [nx, ny, nz] = s.texel.subarray(k + 3, k + 6);
    const leaf = s.flags[i] === 1;
    const sum = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    let hx = 0, hy = 0, hz = 0, hw = 0;
    let back = 0;
    const side = Math.floor(Math.sqrt(rays));
    const total = side * side;
    const { lm, albedo, twoSided } = s.scene;
    for (let r = 0; r < total; r++) {
      if (leaf && r === total >> 1) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      // Cosine-weighted direction, one jittered sample per cell
      const u = ((r % side) + rnd()) / side;
      const v = (Math.floor(r / side) + rnd()) / side;
      const m = Math.sqrt(leaf ? rnd() : u);
      const phi = v * Math.PI * 2;
      const lx = Math.cos(phi) * m, ly = Math.sin(phi) * m, lz = Math.sqrt(Math.max(0, 1 - m * m));
      const sg = nz >= 0 ? 1 : -1;
      const a = -1 / (sg + nz);
      const b = nx * ny * a;
      const dx = (1 + sg * nx * nx * a) * lx + b * ly + nx * lz;
      const dy = sg * b * lx + (sg + ny * ny * a) * ly + ny * lz;
      const dz = -sg * nx * lx - ny * ly + nz * lz;
      if (!cast(px + nx * 0.003, py + ny * 0.003, pz + nz * 0.003, dx, dy, dz, 200, false)) {
        skyRadiance(dx, dy, dz, sky);
        for (let c = 0; c < 3; c++) sum[3 + c] += sky[c] * Math.PI;
        const w = sky[0] + sky[1] + sky[2];
        hx += dx * w;
        hy += dy * w;
        hz += dz * w;
        hw += w;
        continue;
      }
      if (hit.back && !twoSided[hit.tri]) {
        back++;
        continue;
      }
      const q = hit.tri * 6;
      if (lm[q] < 0) continue;
      const w0 = 1 - hit.u - hit.v;
      const x = Math.floor(lm[q] * w0 + lm[q + 2] * hit.u + lm[q + 4] * hit.v);
      const y = Math.floor(lm[q + 1] * w0 + lm[q + 3] * hit.u + lm[q + 5] * hit.v);
      const at = s.lookup[y * s.size + x];
      if (at < 0) continue;
      let w = 0;
      for (let layer = 0; layer < LAYERS; layer++)
        for (let c = 0; c < 3; c++) {
          const e = albedo[hit.tri * 3 + c] * s.from[at * 9 + layer * 3 + c];
          sum[layer * 3 + c] += e;
          w += e * 0.318;
        }
      hx += dx * w;
      hy += dy * w;
      hz += dz * w;
      hw += w;
    }
    for (let c = 0; c < 9; c++) s.to[i * 9 + c] = sum[c] / total;
    s.bad[i] = leaf ? 0 : back / total;
    if (last) {
      s.heading[i * 4] += (hx / total) * Math.PI;
      s.heading[i * 4 + 1] += (hy / total) * Math.PI;
      s.heading[i * 4 + 2] += (hz / total) * Math.PI;
      s.heading[i * 4 + 3] += (hw / total) * Math.PI;
    }
  }

  parentPort!.on("message", (job: { rays: number; last: boolean }) => {
    for (;;) {
      const start = Atomics.add(s.next, 0, 512);
      if (start >= count) break;
      for (let i = start; i < Math.min(count, start + 512); i++) {
        seed = (Math.imul(i + 1, 2654435761) ^ (job.rays * 7919)) | 1;
        rnd();
        if (job.rays) gather(i, job.rays, job.last);
        else direct(i);
      }
    }
    parentPort!.postMessage(0);
  });
}

/* --------------------------------------------------------------------- main */

interface Chart {
  tris: number[];
  axis: number;
  lo: [number, number];
  span: [number, number];
  density: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

async function main() {
  const draft = process.argv.includes("draft");
  const size = draft ? 1024 : 2048;
  const started = performance.now();
  const log = (text: string) => console.log(`${((performance.now() - started) / 1000).toFixed(1)}s  ${text}`);

  const names = Object.keys(SURFACES) as SurfaceName[];
  const stand = Object.fromEntries(names.map((name) => [name, new THREE.MeshBasicMaterial({ name })])) as unknown as Materials;
  const built = buildRooms(stand);

  // Everything becomes one flat list of world-space triangles
  const pos: number[] = [];
  const nrm: number[] = [];
  const uvs: number[] = [];
  const mat: number[] = [];
  const roomOf: number[] = [];
  const meshOf: number[] = [];
  const lines: number[] = [];
  const v = new THREE.Vector3();
  let meshId = 0;
  built.forEach(({ room }, r) => {
    room.group.updateMatrixWorld(true);
    room.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      meshId++;
      const name = (o.material as THREE.Material).name as SurfaceName;
      const g: THREE.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const normal = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(normal).normalize();
        nrm.push(v.x, v.y, v.z);
        uvs.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
        if (i % 3 === 0) {
          mat.push(names.indexOf(name));
          roomOf.push(r);
          meshOf.push(meshId);
        }
      }
      if (name === "glow" || name === "glowSoft") {
        const power = o.userData.power ?? 0.5;
        let path = o.userData.path as THREE.Vector3[] | undefined;
        // Paths are given in the mesh's own room space, offset only by its height
        if (path) path = path.map((q) => q.clone().setY(q.y + (name === "glow" ? o.position.y : 0)));
        else {
          // A box strip shines from its long axis
          const box = new THREE.Box3().setFromObject(o);
          const s = box.getSize(new THREE.Vector3());
          const c = box.getCenter(new THREE.Vector3());
          const long = s.x > s.y && s.x > s.z ? "x" : s.y > s.z ? "y" : "z";
          const a = c.clone();
          const b = c.clone();
          a[long] -= s[long] / 2;
          b[long] += s[long] / 2;
          path = [a, b];
        }
        for (let i = 0; i < path.length - 1; i++) lines.push(...path[i].toArray(), ...path[i + 1].toArray(), power);
      }
    });
  });
  const T = mat.length;
  const surface = (t: number) => names[mat[t]];
  const lit = (t: number) => SURFACES[surface(t)] !== null;

  /* Unwrap: connected triangles facing the same way are laid flat together */
  const axisOf = new Int8Array(T);
  for (let t = 0; t < T; t++) {
    const [a, b, c] = [0, 1, 2].map((i) => new THREE.Vector3().fromArray(pos, t * 9 + i * 3));
    const n = b.sub(a).cross(c.sub(a));
    const m = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const a0 = m[0] >= m[1] && m[0] >= m[2] ? 0 : m[1] >= m[2] ? 1 : 2;
    axisOf[t] = a0 * 2 + (n.getComponent(a0) > 0 ? 1 : 0);
    // Ribs and curtains are one sheet: project them straight on
    if (surface(t) === "linen" || surface(t) === "walnut") axisOf[t] = -1;
  }
  const meshAxis = new Map<number, number[]>();
  for (let t = 0; t < T; t++) {
    if (axisOf[t] !== -1) continue;
    const sum = meshAxis.get(meshOf[t]) ?? [0, 0, 0, 0];
    for (let c = 0; c < 3; c++) sum[c] += nrm[t * 9 + c];
    sum[3]++;
    meshAxis.set(meshOf[t], sum);
  }
  for (let t = 0; t < T; t++) {
    if (axisOf[t] !== -1) continue;
    const s = meshAxis.get(meshOf[t])!;
    const m = s.slice(0, 3).map((x) => Math.abs(x) / s[3]);
    const a0 = m[0] >= m[1] && m[0] >= m[2] ? 0 : m[1] >= m[2] ? 1 : 2;
    if (m[a0] > 0.3) axisOf[t] = a0 * 2 + (s[a0] > 0 ? 1 : 0);
    else {
      const n = [0, 1, 2].map((c) => nrm[t * 9 + c]);
      const q = n.map(Math.abs);
      const b0 = q[0] >= q[1] && q[0] >= q[2] ? 0 : q[1] >= q[2] ? 1 : 2;
      axisOf[t] = b0 * 2 + (n[b0] > 0 ? 1 : 0);
    }
  }
  const parent = Int32Array.from({ length: T }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const seen = new Map<string, number>();
  const leafStart = new Map<number, number>();
  for (let t = 0; t < T; t++) {
    if (!lit(t)) continue;
    if (surface(t) === "leaf") {
      // Eight triangles make one leaf, and one leaf needs just one light-map pixel
      if (!leafStart.has(meshOf[t])) leafStart.set(meshOf[t], t);
      parent[t] = t - ((t - leafStart.get(meshOf[t])!) % 8);
      continue;
    }
    for (let c = 0; c < 3; c++) {
      const key = `${meshOf[t]},${axisOf[t]},${[0, 1, 2].map((d) => Math.round(pos[t * 9 + c * 3 + d] * 2000)).join()}`;
      const other = seen.get(key);
      if (other === undefined) seen.set(key, t);
      else parent[find(t)] = find(other);
    }
  }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < T; t++) if (lit(t)) (groups.get(find(t)) ?? groups.set(find(t), []).get(find(t))!).push(t);
  const planes = [[2, 1], [0, 2], [0, 1]];
  const charts: Chart[] = [...groups.values()].map((tris) => {
    const axis = axisOf[tris[0]] >> 1;
    const lo: [number, number] = [Infinity, Infinity];
    const hi = [-Infinity, -Infinity];
    for (const t of tris)
      for (let c = 0; c < 3; c++)
        for (let d = 0; d < 2; d++) {
          const q = pos[t * 9 + c * 3 + planes[axis][d]];
          lo[d] = Math.min(lo[d], q);
          hi[d] = Math.max(hi[d], q);
        }
    return { tris, axis, lo, span: [hi[0] - lo[0], hi[1] - lo[1]], density: 0, x: 0, y: 0, w: 0, h: 0 };
  });

  /* Rays */
  const tri = shared(Float32Array, T * 9);
  const lm = shared(Float32Array, T * 6).fill(-1);
  const albedo = shared(Float32Array, T * 3);
  const twoSided = shared(Uint8Array, T);
  const solid: number[] = [];
  const colour = new THREE.Color();
  for (let t = 0; t < T; t++) {
    for (let d = 0; d < 3; d++) {
      tri[t * 9 + d] = pos[t * 9 + d];
      tri[t * 9 + 3 + d] = pos[t * 9 + 3 + d] - pos[t * 9 + d];
      tri[t * 9 + 6 + d] = pos[t * 9 + 6 + d] - pos[t * 9 + d];
    }
    const hex = SURFACES[surface(t)];
    if (hex === null) tri.fill(0, t * 9, t * 9 + 9); // lights and glass do not block rays
    else {
      solid.push(t);
      colour.setHex(hex).toArray(albedo, t * 3);
    }
    twoSided[t] = Number(["leaf", "linen", "walnut"].includes(surface(t)));
  }
  const scene: SceneData = { tri, lm, albedo, twoSided, ...buildBVH(tri) };
  const { cast } = createTracer(scene);
  log(`${T} triangles, ${charts.length} charts, ${lines.length / 7} light segments`);

  /* Sharper light maps where the visitor comes close, coarse ones out of sight */
  const poses = Array.from({ length: Math.ceil(ROUTE_END / 0.06) }, (_, i) => ({ s: i * 0.06, ...poseAt(i * 0.06) }));
  for (const chart of charts) {
    if (surface(chart.tris[0]) === "leaf") {
      chart.density = 0;
      continue;
    }
    const { from, to } = built[roomOf[chart.tris[0]]];
    let nearest = Infinity;
    const step = Math.max(1, Math.floor(chart.tris.length / 14));
    for (let i = 0; i < chart.tris.length; i += step) {
      const t = chart.tris[i] * 9;
      for (let k = 0; k < 4; k++) {
        const [a, b] = k ? [[0.9, 0.05], [0.05, 0.9], [0.05, 0.05]][k - 1] : [0.33, 0.33];
        const q = [0, 1, 2].map((d) => tri[t + d] + tri[t + 3 + d] * a + tri[t + 6 + d] * b + nrm[t + d] * 0.004);
        for (const p of poses) {
          if (p.s < from || p.s > to) continue;
          const [dx, dy, dz] = [q[0] - p.x, q[1] - p.y, q[2] - p.z];
          const d = Math.hypot(dx, dy, dz);
          if (d >= nearest || dx * nrm[t] + dy * nrm[t + 1] + dz * nrm[t + 2] > 0) continue;
          const yaw = (p.yaw * Math.PI) / 180;
          if ((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d < 0.45) continue;
          if (!cast(p.x, p.y, p.z, dx / d, dy / d, dz / d, d - 0.01, true)) nearest = d;
        }
      }
    }
    chart.density = nearest === Infinity ? 2.5 : Math.min(75, Math.max(9, 175 / nearest));
  }

  let scale = 1.6;
  let height = 0;
  const pack = () => {
    for (const c of charts) {
      if (c.density === 0) {
        c.w = c.h = 1;
        continue;
      }
      const d = c.density * scale;
      c.w = Math.max(1, Math.ceil(c.span[0] * d)) + PAD * 2;
      c.h = Math.max(1, Math.ceil(c.span[1] * d)) + PAD * 2;
    }
    const sorted = [...charts].sort((a, b) => b.h - a.h || b.w - a.w);
    let x = 0;
    let y = 0;
    let row = 0;
    for (const c of sorted) {
      if (c.w > size) return false;
      if (x + c.w > size) {
        x = 0;
        y += row;
        row = 0;
      }
      c.x = x;
      c.y = y;
      row = Math.max(row, c.h);
      x += c.w;
      if (y + row > size) return false;
    }
    height = y + row;
    return true;
  };
  while (!pack()) if ((scale *= 0.97) < 0.05) throw new Error("The light map is too small for this house");

  /* Texels: where each light-map pixel sits in the house */
  const lookup = shared(Int32Array, size * size).fill(-1);
  const owner = new Int32Array(size * size).fill(-1);
  const found = new Float32Array(size * size * 6);
  const miss = new Float32Array(size * size).fill(1e9);
  charts.forEach((c, id) => {
    const [pu, pv] = planes[c.axis];
    const sx = (c.w - PAD * 2) / Math.max(c.span[0], 1e-6);
    const sy = (c.h - PAD * 2) / Math.max(c.span[1], 1e-6);
    if (c.density === 0) {
      const at = c.y * size + c.x;
      const mid = c.tris[4] * 9;
      owner[at] = id;
      for (let d = 0; d < 3; d++) {
        found[at * 6 + d] = tri[mid + d];
        found[at * 6 + 3 + d] = nrm[mid + d];
      }
      for (const t of c.tris) for (let k = 0; k < 3; k++) lm.set([c.x + 0.5, c.y + 0.5], t * 6 + k * 2);
      return;
    }
    for (const t of c.tris) {
      const q: number[] = [];
      for (let k = 0; k < 3; k++) q.push(c.x + PAD + (pos[t * 9 + k * 3 + pu] - c.lo[0]) * sx, c.y + PAD + (pos[t * 9 + k * 3 + pv] - c.lo[1]) * sy);
      lm.set(q, t * 6);
      const det = (q[2] - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (q[3] - q[1]);
      const x0 = Math.max(c.x, Math.floor(Math.min(q[0], q[2], q[4]) - 1.6));
      const x1 = Math.min(c.x + c.w - 1, Math.ceil(Math.max(q[0], q[2], q[4]) + 1.6));
      const y0 = Math.max(c.y, Math.floor(Math.min(q[1], q[3], q[5]) - 1.6));
      const y1 = Math.min(c.y + c.h - 1, Math.ceil(Math.max(q[1], q[3], q[5]) + 1.6));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const [fx, fy] = [x + 0.5, y + 0.5];
          let u = 0.333;
          let w = 0.333;
          let off = 0;
          if (Math.abs(det) > 1e-9) {
            u = ((fx - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (fy - q[1])) / det;
            w = ((q[2] - q[0]) * (fy - q[1]) - (fx - q[0]) * (q[3] - q[1])) / det;
          }
          if (u < 0 || w < 0 || u + w > 1) {
            // Outside: use the closest point on the triangle's edges
            off = 1e9;
            for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
              const [ax, ay, bx, by] = [q[a * 2], q[a * 2 + 1], q[b * 2], q[b * 2 + 1]];
              const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-9;
              const k = Math.min(0.995, Math.max(0.005, ((fx - ax) * (bx - ax) + (fy - ay) * (by - ay)) / l2));
              const d = Math.hypot(ax + (bx - ax) * k - fx, ay + (by - ay) * k - fy);
              if (d < off) {
                off = d;
                const bary = [0, 0, 0];
                bary[a] = 1 - k;
                bary[b] = k;
                u = bary[1];
                w = bary[2];
              }
            }
            if (off > 2.3) continue;
          }
          const at = y * size + x;
          if (off >= miss[at]) continue;
          miss[at] = off;
          owner[at] = id;
          for (let d = 0; d < 3; d++) {
            found[at * 6 + d] = tri[t * 9 + d] + tri[t * 9 + 3 + d] * u + tri[t * 9 + 6 + d] * w;
            found[at * 6 + 3 + d] = nrm[t * 9 + d] * (1 - u - w) + nrm[t * 9 + 3 + d] * u + nrm[t * 9 + 6 + d] * w;
          }
        }
    }
  });
  const cells: number[] = [];
  for (let i = 0; i < size * size; i++) if (owner[i] >= 0) lookup[i] = cells.push(i) - 1;
  const n = cells.length;
  const texel = shared(Float32Array, n * 6);
  const flags = shared(Uint8Array, n);
  cells.forEach((at, i) => {
    texel.set(found.subarray(at * 6, at * 6 + 6), i * 6);
    const l = Math.hypot(texel[i * 6 + 3], texel[i * 6 + 4], texel[i * 6 + 5]) || 1;
    for (let d = 3; d < 6; d++) texel[i * 6 + d] /= l;
    flags[i] = Number(surface(charts[owner[at]].tris[0]) === "leaf");
  });
  log(`${n} light-map pixels, scale ${scale.toFixed(2)}, ${size}x${height}`);

  const spots = built.flatMap(({ room }) =>
    room.spots.flatMap((s) => {
      const d = s.to.clone().sub(s.from).normalize();
      return [...s.from.toArray(), ...d.toArray(), s.power, Math.cos(s.angle), Math.cos(s.angle * 0.45)];
    })
  );
  const fires = built.flatMap(({ room }) => room.fires.flatMap((f) => [f.at[0], f.at[1] + f.height * 0.42, f.at[2], 7, f.width * 0.26]));
  const data: Shared = {
    scene, texel, flags, lookup, size,
    direct: shared(Float32Array, n * 9),
    from: shared(Float32Array, n * 9),
    to: shared(Float32Array, n * 9),
    heading: shared(Float32Array, n * 4),
    bad: shared(Float32Array, n),
    lines: shared(Float32Array, lines.length),
    spots: shared(Float32Array, spots.length),
    fires: shared(Float32Array, fires.length),
    next: shared(Int32Array, 1),
  };
  data.lines.set(lines);
  data.spots.set(spots);
  data.fires.set(fires);
  const workers = Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Worker(new URL(import.meta.url), { workerData: data }));
  const run = (rays: number, last = false) => {
    data.next[0] = 0;
    return Promise.all(workers.map((w) => new Promise((done, fail) => {
      w.once("message", done);
      w.once("error", fail);
      w.postMessage({ rays, last });
    })));
  };

  await run(0);
  log("direct light");
  for (const [i, rays] of (draft ? [16, 25, 64] : [25, 36, 49, 196]).entries()) {
    const last = i === (draft ? 2 : 3);
    for (let k = 0; k < n * 9; k++) data.from[k] = data.direct[k] + data.to[k];
    await run(rays, last);
    log(`bounce ${i + 1} (${rays} rays)`);
  }
  await Promise.all(workers.map((w) => w.terminate()));

  /* Smooth the leftover grain in bounced light, never across edges or charts */
  let soft = Float32Array.from(data.to);
  for (const step of draft ? [1, 2] : [1, 2, 4]) {
    const next = new Float32Array(soft.length);
    for (let i = 0; i < n; i++) {
      const at = cells[i];
      const [x, y] = [at % size, Math.floor(at / size)];
      const total = new Float64Array(9);
      const lum = [0, 1, 2].map((l) => soft[i * 9 + l * 3] + soft[i * 9 + l * 3 + 1] + soft[i * 9 + l * 3 + 2]);
      const weight = [0, 0, 0];
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const [qx, qy] = [x + dx * step, y + dy * step];
          if (qx < 0 || qy < 0 || qx >= size || qy >= size) continue;
          const j = lookup[qy * size + qx];
          if (j < 0 || owner[qy * size + qx] !== owner[at] || data.bad[j] > 0.35) continue;
          const c = texel[i * 6 + 3] * texel[j * 6 + 3] + texel[i * 6 + 4] * texel[j * 6 + 4] + texel[i * 6 + 5] * texel[j * 6 + 5];
          if (c <= 0) continue;
          const base = Math.exp(-(dx * dx + dy * dy) / 3) * Math.pow(c, 12);
          for (let l = 0; l < 3; l++) {
            const q = soft[j * 9 + l * 3] + soft[j * 9 + l * 3 + 1] + soft[j * 9 + l * 3 + 2];
            const w = base * Math.exp(-Math.abs(q - lum[l]) / (0.3 * lum[l] + 0.01));
            weight[l] += w;
            for (let d = 0; d < 3; d++) total[l * 3 + d] += soft[j * 9 + l * 3 + d] * w;
          }
        }
      for (let k = 0; k < 9; k++) next[i * 9 + k] = weight[Math.floor(k / 3)] ? total[k] / weight[Math.floor(k / 3)] : soft[i * 9 + k];
    }
    soft = next;
  }

  // The same smoothing for the light's direction, which only shapes fine relief
  const aim = new Float32Array(data.heading.length);
  for (let i = 0; i < n; i++) {
    const at = cells[i];
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const q = at + dy * size + dx;
        if (q < 0 || q >= size * size || lookup[q] < 0 || owner[q] !== owner[at]) continue;
        const j = lookup[q];
        const w = Math.exp(-(dx * dx + dy * dy) / 4) / (data.heading[j * 4 + 3] + 1e-4);
        for (let k = 0; k < 4; k++) aim[i * 4 + k] += data.heading[j * 4 + k] * w;
      }
  }

  /* Pixels buried inside other objects borrow from their visible neighbours */
  const image = new Float32Array(size * height * 13);
  const good = new Uint8Array(size * height);
  for (let i = 0; i < n; i++) {
    const at = cells[i];
    if (data.bad[i] > 0.35) continue;
    good[at] = 1;
    for (let k = 0; k < 9; k++) image[at * 13 + k] = data.direct[i * 9 + k] + soft[i * 9 + k];
    for (let k = 0; k < 4; k++) image[at * 13 + 9 + k] = aim[i * 4 + k];
  }
  for (let pass = 0; pass < 24; pass++) {
    const fill: [number, number[]][] = [];
    for (let i = 0; i < n; i++) {
      const at = cells[i];
      if (good[at]) continue;
      const sum = new Array(13).fill(0);
      let c = 0;
      for (const q of [at - 1, at + 1, at - size, at + size, at - size - 1, at - size + 1, at + size - 1, at + size + 1])
        if (q >= 0 && q < size * height && good[q] && owner[q] === owner[at]) {
          c++;
          for (let k = 0; k < 13; k++) sum[k] += image[q * 13 + k];
        }
      if (c) fill.push([at, sum.map((x) => x / c)]);
    }
    if (!fill.length) break;
    for (const [at, value] of fill) {
      image.set(value, at * 13);
      good[at] = 1;
    }
  }
  log("cleaned");

  /* Write */
  mkdirSync(OUT, { recursive: true });
  const range: number[] = [];
  for (let layer = 0; layer < LAYERS; layer++) {
    const values: number[] = [];
    for (let i = 0; i < n; i += 7) values.push(Math.max(...image.subarray(cells[i] * 13 + layer * 3, cells[i] * 13 + layer * 3 + 3)));
    values.sort((a, b) => a - b);
    const top = Math.min(24, Math.max(1, values[Math.floor(values.length * 0.9998)]));
    range.push(+top.toFixed(3));
    const px = Buffer.alloc(size * height * 3);
    for (let i = 0; i < size * height; i++)
      for (let c = 0; c < 3; c++) {
        // Cube root spends the 8 bits on the shadows, a little noise hides the steps
        const e = Math.cbrt(Math.min(1, image[i * 13 + layer * 3 + c] / top)) * 255;
        px[i * 3 + c] = Math.max(0, Math.min(255, Math.floor(e + Math.random())));
      }
    const file = await sharp(px, { raw: { width: size, height, channels: 3 } }).avif({ quality: 82, chromaSubsampling: "4:4:4", effort: 4 }).toFile(`${OUT}light-${layer}.avif`);
    log(`light-${layer}.avif ${(file.size / 1024).toFixed(0)} KB, range ${top.toFixed(2)}, median ${values[values.length >> 1].toFixed(3)}`);
  }
  const px = Buffer.alloc(size * height * 3, 128);
  for (let i = 0; i < size * height; i++) {
    const w = image[i * 13 + 12];
    if (w > 0) for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.round(Math.max(-1, Math.min(1, image[i * 13 + 9 + c] / w)) * 127 + 128);
  }
  await sharp(px, { raw: { width: size, height, channels: 3 } }).avif({ quality: 70, chromaSubsampling: "4:4:4", effort: 4 }).toFile(`${OUT}light-dir.avif`);

  /* Geometry, merged per room and surface so each is a single draw call */
  const parts: { room: number; surface: string; start: number; count: number; base: number; vertices: number }[] = [];
  const index: number[] = [];
  const P: number[] = [];
  const N: number[] = [];
  const U: number[] = [];
  const L: number[] = [];
  const frames = built.map((_, r) => {
    const box = new THREE.Box3();
    for (let t = 0; t < T; t++) if (roomOf[t] === r) for (let c = 0; c < 3; c++) box.expandByPoint(v.fromArray(pos, t * 9 + c * 3));
    const s = box.getSize(new THREE.Vector3());
    return { min: box.min.toArray(), scale: Math.max(s.x, s.y, s.z) };
  });
  built.forEach((_, r) => names.forEach((name, m) => {
    const base = P.length / 4;
    const start = index.length;
    const known = new Map<string, number>();
    for (let t = 0; t < T; t++) {
      if (roomOf[t] !== r || mat[t] !== m) continue;
      for (let c = 0; c < 3; c++) {
        const k = t * 9 + c * 3;
        const p = [0, 1, 2].map((d) => Math.round(((pos[k + d] - frames[r].min[d]) / frames[r].scale) * 65535));
        const q = [0, 1, 2].map((d) => Math.round(nrm[k + d] * 127));
        const w = [0, 1].map((d) => Math.max(-32767, Math.min(32767, Math.round((uvs[t * 6 + c * 2 + d] / 32) * 32767))));
        const l = [lm[t * 6 + c * 2] / size, lm[t * 6 + c * 2 + 1] / height].map((x) => Math.max(0, Math.round(x * 65535)));
        const key = [...p, ...q, ...w, ...l].join();
        let id = known.get(key);
        if (id === undefined) {
          id = P.length / 4 - base;
          known.set(key, id);
          P.push(...p, 0);
          N.push(...q, 0);
          U.push(...w);
          L.push(...l);
        }
        index.push(id);
      }
    }
    if (index.length > start) parts.push({ room: r, surface: name, start, count: index.length - start, base, vertices: P.length / 4 - base });
  }));
  const head = {
    vertices: P.length / 4,
    indices: index.length,
    lightRange: range,
    frames,
    parts,
    rooms: built.map(({ room, from, to }) => {
      const box = new THREE.Box3().setFromObject(room.group);
      return { from, to, min: box.min.toArray(), max: box.max.toArray(), fires: room.fires, signs: room.signs, photos: room.photos };
    }),
  };
  const json = Buffer.from(JSON.stringify(head));
  const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
  const intro = Buffer.alloc(4);
  intro.writeUInt32LE(padded.length);
  const bin = gzipSync(Buffer.concat([intro, padded, ...[new Uint32Array(index), new Uint16Array(P), new Int8Array(N), new Int16Array(U), new Uint16Array(L)].map((a) => Buffer.from(a.buffer))]), { level: 9 });
  writeFileSync(`${OUT}house.bin`, bin);
  log(`house.bin ${(bin.length / 1024).toFixed(0)} KB, ${parts.length} draw calls, ${head.vertices} vertices`);
}

/**
 * Ray tracing kernel. Runs in worker threads on shared memory: a BVH over the whole
 * house, direct light from lamps, then bounced light gathered over several passes.
 */
export interface SceneData {
  /** Per triangle: v0, edge1, edge2 (9 floats). */
  tri: Float32Array;
  /** Per triangle corner: light-map pixel coordinates (6 floats); x < 0 means unlit. */
  lm: Float32Array;
  /** Per triangle: linear albedo. */
  albedo: Float32Array;
  twoSided: Uint8Array;
  nodes: Float32Array; // 6 bounds
  links: Int32Array; // left child or -(first+1), triangle count
  order: Uint32Array;
}

/** Binned surface-area BVH. Leaves hold up to four triangles. */
export function buildBVH(tri: Float32Array) {
  const n = tri.length / 9;
  const lo = new Float32Array(n * 3);
  const hi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++)
    for (let a = 0; a < 3; a++) {
      const v = tri[i * 9 + a];
      const v1 = v + tri[i * 9 + 3 + a];
      const v2 = v + tri[i * 9 + 6 + a];
      lo[i * 3 + a] = Math.min(v, v1, v2) - 1e-5;
      hi[i * 3 + a] = Math.max(v, v1, v2) + 1e-5;
    }
  const order = new Uint32Array(new SharedArrayBuffer(n * 4)).map((_, i) => i) as Uint32Array;
  const nodes = new Float32Array(new SharedArrayBuffer(n * 2 * 24));
  const links = new Int32Array(new SharedArrayBuffer(n * 2 * 8));
  let used = 1;
  const BINS = 16;
  const stack: [number, number, number][] = [[0, 0, n]];
  while (stack.length) {
    const [node, start, end] = stack.pop()!;
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    const c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = start; i < end; i++) {
      const t = order[i] * 3;
      for (let a = 0; a < 3; a++) {
        b[a] = Math.min(b[a], lo[t + a]);
        b[a + 3] = Math.max(b[a + 3], hi[t + a]);
        const m = lo[t + a] + hi[t + a];
        c[a] = Math.min(c[a], m);
        c[a + 3] = Math.max(c[a + 3], m);
      }
    }
    nodes.set(b, node * 6);
    let best = Infinity;
    let axis = -1;
    let split = 0;
    if (end - start > 4) {
      for (let a = 0; a < 3; a++) {
        const width = c[a + 3] - c[a];
        if (width < 1e-6) continue;
        const count = new Float64Array(BINS);
        const box = Array.from({ length: BINS }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
        for (let i = start; i < end; i++) {
          const t = order[i] * 3;
          const k = Math.min(BINS - 1, Math.floor(((lo[t + a] + hi[t + a] - c[a]) / width) * BINS));
          count[k]++;
          for (let d = 0; d < 3; d++) {
            box[k][d] = Math.min(box[k][d], lo[t + d]);
            box[k][d + 3] = Math.max(box[k][d + 3], hi[t + d]);
          }
        }
        const sweep = (dir: 1 | -1) => {
          const acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
          let total = 0;
          const cost = new Float64Array(BINS);
          for (let s = 0; s < BINS; s++) {
            const k = dir > 0 ? s : BINS - 1 - s;
            total += count[k];
            for (let d = 0; d < 3; d++) {
              acc[d] = Math.min(acc[d], box[k][d]);
              acc[d + 3] = Math.max(acc[d + 3], box[k][d + 3]);
            }
            const [x, y, z] = [acc[3] - acc[0], acc[4] - acc[1], acc[5] - acc[2]];
            cost[k] = total ? total * (x * y + y * z + z * x) : 0;
          }
          return cost;
        };
        const left = sweep(1);
        const right = sweep(-1);
        for (let k = 0; k < BINS - 1; k++)
          if (left[k] && right[k + 1] && left[k] + right[k + 1] < best) {
            best = left[k] + right[k + 1];
            axis = a;
            split = c[a] + ((k + 1) / BINS) * width;
          }
      }
    }
    if (axis < 0) {
      links[node * 2] = -(start + 1);
      links[node * 2 + 1] = end - start;
      continue;
    }
    let i = start;
    let j = end - 1;
    while (i <= j) {
      const t = order[i] * 3 + axis;
      if (lo[t] + hi[t] < split) i++;
      else {
        const s = order[i];
        order[i] = order[j];
        order[j--] = s;
      }
    }
    if (i === start || i === end) i = (start + end) >> 1;
    const left = used;
    used += 2;
    links[node * 2] = left;
    links[node * 2 + 1] = 0;
    stack.push([left, start, i], [left + 1, i, end]);
  }
  return { nodes, links, order };
}

export interface Hit {
  t: number;
  tri: number;
  u: number;
  v: number;
  back: boolean;
}

export function createTracer(scene: SceneData) {
  const { tri, nodes, links, order } = scene;
  const stack = new Int32Array(96);
  const entry = new Float64Array(96);
  const hit: Hit = { t: 0, tri: -1, u: 0, v: 0, back: false };

  /** Nearest hit within `far`, or any hit at all when `any` is set. */
  function cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, any: boolean): boolean {
    const ix = 1 / (dx || 1e-12);
    const iy = 1 / (dy || 1e-12);
    const iz = 1 / (dz || 1e-12);
    let best = far;
    hit.tri = -1;
    let top = 0;
    entry[0] = 0;
    stack[top++] = 0;
    while (top) {
      const node = stack[--top];
      if (entry[top] > best) continue;
      const l = links[node * 2];
      if (l < 0) {
        const first = -l - 1;
        const last = first + links[node * 2 + 1];
        for (let i = first; i < last; i++) {
          const id = order[i];
          const k = id * 9;
          const e1x = tri[k + 3], e1y = tri[k + 4], e1z = tri[k + 5];
          const e2x = tri[k + 6], e2y = tri[k + 7], e2z = tri[k + 8];
          const px = dy * e2z - dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-12 && det < 1e-12) continue;
          const inv = 1 / det;
          const tx = ox - tri[k], ty = oy - tri[k + 1], tz = oz - tri[k + 2];
          const u = (tx * px + ty * py + tz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y;
          const qy = tz * e1x - tx * e1z;
          const qz = tx * e1y - ty * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t > 1e-4 && t < best) {
            if (any) return true;
            best = t;
            hit.tri = id;
            hit.u = u;
            hit.v = v;
            hit.back = det < 0;
          }
        }
        continue;
      }
      // Visit the nearer child first
      let near = l;
      let nearT = Infinity;
      let farT = Infinity;
      for (let c = 0; c < 2; c++) {
        const k = (l + c) * 6;
        const x0 = (nodes[k] - ox) * ix, x1 = (nodes[k + 3] - ox) * ix;
        const y0 = (nodes[k + 1] - oy) * iy, y1 = (nodes[k + 4] - oy) * iy;
        const z0 = (nodes[k + 2] - oz) * iz, z1 = (nodes[k + 5] - oz) * iz;
        const a = Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1, 0);
        const b = Math.min(x0 < x1 ? x1 : x0, y0 < y1 ? y1 : y0, z0 < z1 ? z1 : z0, best);
        if (a > b) continue;
        if (a < nearT) {
          farT = nearT;
          nearT = a;
          near = l + c;
        } else farT = a;
      }
      if (farT < Infinity) {
        entry[top] = farT;
        stack[top++] = near === l ? l + 1 : l;
      }
      if (nearT < Infinity) {
        entry[top] = nearT;
        stack[top++] = near;
      }
    }
    hit.t = best;
    return hit.tri >= 0;
  }
  return { cast, hit };
}

/** Light arriving from outside, by direction: a dusk sky, brightest over the western ridge. */
export function skyRadiance(x: number, y: number, z: number, out: number[]) {
  if (y < -0.02) {
    out[0] = 0.02;
    out[1] = 0.022;
    out[2] = 0.03;
    return;
  }
  const west = Math.pow(Math.max(0, 0.5 - x * 0.45 - z * 0.12), 1.5);
  const low = Math.exp(-Math.max(0, y) * 5);
  out[0] = 0.2 + low * (0.42 + west * 2.3);
  out[1] = 0.28 + low * (0.34 + west * 1.15);
  out[2] = 0.48 + low * (0.36 + west * 0.55);
}

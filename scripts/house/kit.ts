import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Wall } from "../../src/three/route.ts";
import type { SurfaceName } from "./surfaces.ts";

/** Seeded random, so every bake builds the same house. */
export function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build-time stand-ins: only the name matters, the page owns the real materials. */
export type Materials = Record<SurfaceName, THREE.Material>;

export interface SpotSpec {
  from: THREE.Vector3;
  to: THREE.Vector3;
  /** Candela, and half-angle in radians. */
  power: number;
  angle: number;
}

export interface FireSpec {
  at: [number, number, number];
  width: number;
  height: number;
}

export interface SignSpec {
  index: string;
  title: string;
  detail: string;
  at: [number, number, number];
  width: number;
  turn: number;
}

const WALL_HEIGHT = 4.8;
const WALL_DEPTH = 0.3;

const rad = THREE.MathUtils.degToRad;

/** Stretch 0..1 UVs to metres so every surface shares one texture scale. */
function scaleUV(geometry: THREE.BufferGeometry, u: number, v: number) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return geometry;
}

function boxGeometry(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
  return g;
}

/** Builds one room: a group of meshes plus the lights that belong to it. */
export class Room {
  readonly group = new THREE.Group();
  readonly spots: SpotSpec[] = [];
  readonly fires: FireSpec[] = [];
  readonly signs: SignSpec[] = [];
  readonly photos: { index: number; at: [number, number, number]; turn: number; width: number; height: number }[] = [];

  readonly m: Materials;

  constructor(m: Materials) {
    this.m = m;
  }

  add(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = this.group) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  /** Box centred on x/z with its underside at y. */
  box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) {
    return this.add(boxGeometry(w, h, d), material, x, y + h / 2, z, parent);
  }

  soft(w: number, h: number, d: number, r: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) {
    return this.add(scaleUV(new RoundedBoxGeometry(w, h, d, 4, r), Math.max(w, d), Math.max(h, Math.min(w, d))), material, x, y + h / 2, z, parent);
  }

  cylinder(r: number, h: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, top = r) {
    const g = new THREE.CylinderGeometry(top, r, h, r > 1 ? 96 : 40);
    const { uv, normal } = g.attributes;
    for (let i = 0; i < uv.count; i++) {
      const cap = Math.abs(normal.getY(i)) > 0.99;
      uv.setXY(i, uv.getX(i) * (cap ? 2 * r : Math.PI * 2 * r), uv.getY(i) * (cap ? 2 * r : h));
    }
    return this.add(g, material, x, y + h / 2, z, parent);
  }

  /** Turned profile given as [radius, height] pairs. */
  lathe(profile: number[][], material: THREE.Material, x: number, y: number, z: number, start = 0, length = 360, parent?: THREE.Object3D) {
    const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
    const radius = Math.max(...profile.map(([q]) => q));
    const g = scaleUV(new THREE.LatheGeometry(points, 56, rad(start), rad(length)), radius * rad(length), Math.abs(profile.at(-1)![1] - profile[0][1]) + radius);
    return this.add(g, material, x, y, z, parent);
  }

  /** Upholstered ring segment; angles in degrees, 0 = east, 90 = north. */
  arc(inner: number, outer: number, from: number, to: number, h: number, bevel: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outer, rad(from), rad(to), false);
    shape.absarc(0, 0, inner, rad(to), rad(from), true);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: h - bevel * 2,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 6,
      curveSegments: 28,
    });
    g.rotateX(-Math.PI / 2).translate(0, bevel, 0);
    return this.add(toCreasedNormals(g, 0.7), material, x, y, z, parent);
  }

  /** Flat horizontal slab from plan points [x, z]. */
  slab(points: number[][], y: number, h: number, material: THREE.Material) {
    const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    return this.add(g.rotateX(-Math.PI / 2), material, 0, y, 0);
  }

  /** Floor and ceiling for a rectangular room. */
  shell(x0: number, x1: number, z0: number, z1: number, height: number) {
    this.box(x1 - x0, 0.2, z1 - z0, this.m.floor, (x0 + x1) / 2, -0.2, (z0 + z1) / 2);
    this.box(x1 - x0, 0.3, z1 - z0, this.m.ceiling, (x0 + x1) / 2, height, (z0 + z1) / 2);
  }

  wall(w: Wall) {
    const g = new THREE.Group();
    if (w.axis === "x") g.position.z = w.at;
    else {
      g.position.x = w.at;
      g.rotation.y = -Math.PI / 2;
    }
    this.group.add(g);
    const m = this.m;
    const span = (from: number, to: number, y: number, h: number) =>
      to - from > 0.01 && this.box(to - from, h, WALL_DEPTH, m.plaster, (from + to) / 2, y, 0, g);

    let cursor = w.from;
    for (const o of w.openings ?? []) {
      span(cursor, o.from, 0, WALL_HEIGHT);
      cursor = o.to;
      const width = o.to - o.from;
      const mid = (o.from + o.to) / 2;
      if (o.kind === "arch") {
        const r = width / 2;
        const spring = o.height - r;
        const shape = new THREE.Shape();
        shape.moveTo(-r, spring).lineTo(-r, WALL_HEIGHT).lineTo(r, WALL_HEIGHT).lineTo(r, spring);
        shape.absarc(0, spring, r, 0, Math.PI, false);
        const geo = new THREE.ExtrudeGeometry(shape, { depth: WALL_DEPTH, bevelEnabled: false, curveSegments: 40 });
        this.add(geo, m.plaster, mid, 0, -WALL_DEPTH / 2, g);
        continue;
      }
      span(o.from, o.to, o.height, WALL_HEIGHT - o.height);
      if (o.kind === "window") {
        this.box(width, 0.1, 0.14, m.black, mid, 0, 0, g);
        this.box(width, 0.1, 0.14, m.black, mid, o.height - 0.1, 0, g);
        const bays = Math.round(width / 2);
        for (let i = 0; i <= bays; i++) {
          const x = Math.min(o.to - 0.035, Math.max(o.from + 0.035, o.from + (width * i) / bays));
          this.box(0.07, o.height, 0.14, m.black, x, 0, 0, g);
        }
        this.add(new THREE.PlaneGeometry(width, o.height), m.glass, mid, o.height / 2, 0, g);
      } else {
        for (const x of [o.from + 0.03, o.to - 0.03]) this.box(0.06, o.height, 0.44, m.black, x, 0, 0, g);
        this.box(width, 0.06, 0.44, m.black, mid, o.height - 0.06, 0, g);
        for (const x of [o.from + 0.065, o.to - 0.065]) this.box(0.012, o.height - 0.07, 0.025, m.glow, x, 0, 0, g);
        this.box(width - 0.13, 0.012, 0.025, m.glow, mid, o.height - 0.075, 0, g);
      }
    }
    span(cursor, w.to, 0, WALL_HEIGHT);
  }

  /** Light strip tucked against a wall, washing up or down it. */
  cove(axis: "x" | "z", at: number, from: number, to: number, y: number, side: 1 | -1, up: boolean) {
    const length = to - from;
    const mid = (from + to) / 2;
    const face = at + side * (WALL_DEPTH / 2);
    const strip = this.box(length, 0.025, 0.03, this.m.glow, 0, 0, 0);
    // An aluminium lip hides the strip itself, as in a real cove
    const lip = this.box(length, 0.05, 0.012, this.m.black, 0, 0, 0);
    if (axis === "x") {
      strip.position.set(mid, y, face + side * 0.085);
      lip.position.set(mid, y - (up ? 0.012 : -0.012), face + side * 0.112);
    } else {
      strip.rotation.y = lip.rotation.y = Math.PI / 2;
      strip.position.set(face + side * 0.085, y, mid);
      lip.position.set(face + side * 0.112, y - (up ? 0.012 : -0.012), mid);
    }
  }

  /** Marks a glowing mesh as a line light: its path in world space, and candela per metre. */
  emit(mesh: THREE.Mesh, path: THREE.Vector3[], power: number) {
    mesh.userData = { path, power };
    return mesh;
  }

  tube(curve: THREE.Curve<THREE.Vector3>, radius: number, path: THREE.Vector3[], power: number) {
    return this.emit(this.add(new THREE.TubeGeometry(curve, 140, radius, 6), this.m.glow), path, power);
  }

  /** Up-and-down wall lamp. */
  wallLamp(x: number, y: number, z: number) {
    for (const end of [0, 4]) this.spots.push({ from: new THREE.Vector3(x - 0.05, y, z), to: new THREE.Vector3(x + 0.12, end, z), power: 14, angle: rad(46) });
  }

  /** Ribbed sheet standing in front of a wall: timber flutes, or a hanging curtain. */
  ribs(axis: "x" | "z", at: number, from: number, to: number, y: number, h: number, side: 1 | -1, material: THREE.Material, pitch: number, depth: number, wander = 0) {
    const length = to - from;
    const steps = Math.round((length / pitch) * 6);
    const rows = wander ? 10 : 1;
    const g = new THREE.PlaneGeometry(length, h, steps, rows);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const drop = 0.5 - p.getY(i) / h;
      const phase = (u / pitch) * Math.PI * 2 + wander * (Math.sin(u * 2.3) * 2 + Math.sin(u * 5.1 + drop * 1.5) * drop);
      const wave = wander ? 0.5 + 0.5 * Math.sin(phase) : Math.sqrt(Math.max(0, 1 - Math.pow((((u / pitch) % 1) + 1.5) % 1 * 2 - 1, 2)));
      p.setZ(i, wave * depth * (wander ? 0.75 + 0.35 * drop : 1));
    }
    scaleUV(g, length, h);
    g.computeVertexNormals();
    const face = at + side * (WALL_DEPTH / 2 + 0.01);
    const mesh = this.add(g, material, axis === "x" ? (from + to) / 2 : face, y + h / 2, axis === "x" ? face : (from + to) / 2);
    mesh.rotation.y = axis === "x" ? (side > 0 ? 0 : Math.PI) : (side * Math.PI) / 2;
    return mesh;
  }

  flutes(axis: "x" | "z", at: number, from: number, to: number, y: number, h: number, side: 1 | -1) {
    this.ribs(axis, at, from, to, y, h, side, this.m.walnut, 0.085, 0.045);
  }

  /** Recessed downlight in the ceiling at y, aimed at a point. */
  spot(x: number, y: number, z: number, tx: number, ty: number, tz: number, power: number, angle = 45) {
    this.spots.push({ from: new THREE.Vector3(x, y - 0.03, z), to: new THREE.Vector3(tx, ty, tz), power, angle: rad(angle) });
    this.lathe([[0.045, -0.004], [0.062, -0.004], [0.062, 0.01]], this.m.black, x, y, z);
    const lens = this.add(new THREE.CircleGeometry(0.045, 24), this.m.lens, x, y - 0.002, z);
    lens.rotation.x = Math.PI / 2;
  }

  fire(x: number, y: number, z: number, width: number, height: number) {
    this.fires.push({ at: [x, y, z], width, height });
    for (let i = 0; i < 6; i++) {
      const log = this.cylinder(0.045 - i * 0.002, width * (0.62 + (i % 3) * 0.08), this.m.bark, x, y, z);
      log.rotation.set(Math.PI / 2, i * 1.26, 0.12 * (i % 2), "YXZ");
      log.position.y = y + 0.045 + Math.floor(i / 2) * 0.05;
    }
  }

  pillow(x: number, y: number, z: number, size: number, turn: number, material: THREE.Material, parent?: THREE.Object3D) {
    const g = new THREE.SphereGeometry(1, 40, 28);
    const p = g.attributes.position;
    const squash = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < p.count; i++) {
      const [x0, y0] = [squash(p.getX(i), 0.45), squash(p.getY(i), 0.45)];
      const corner = Math.pow(Math.abs(x0 * y0), 3);
      p.setXYZ(i, x0 * (0.93 + 0.1 * corner), y0 * (0.93 + 0.1 * corner), p.getZ(i) * 0.4);
    }
    g.computeVertexNormals();
    const mesh = this.add(g, material, x, y + size / 2, z, parent);
    mesh.scale.setScalar(size / 2);
    mesh.rotation.set(-0.32, rad(turn), 0, "YXZ");
    return mesh;
  }

  /** Branching plant. `spread` is the crown radius. */
  plant(x: number, y: number, z: number, height: number, spread: number, leaves: number, seed: number) {
    const random = mulberry(seed);
    const tips: THREE.Vector3[] = [];
    const branch = (start: THREE.Vector3, dir: THREE.Vector3, length: number, r: number, depth: number) => {
      const bend = new THREE.Vector3(random() - 0.5, random() * 0.4, random() - 0.5).multiplyScalar(length * 0.4);
      const end = start.clone().addScaledVector(dir, length);
      const mid = start.clone().lerp(end, 0.5).add(bend);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      this.add(new THREE.TubeGeometry(curve, 6, r, 5), this.m.bark);
      if (depth < 2) for (let i = 1; i <= 3; i++) tips.push(curve.getPoint(0.3 + i * 0.23));
      if (depth === 0) return;
      const forks = depth > 1 ? 4 : 3;
      for (let i = 0; i < forks; i++) {
        const angle = (i / forks) * Math.PI * 2 + random() * 1.2;
        const out = new THREE.Vector3(Math.cos(angle), 0.55 + random() * 0.8, Math.sin(angle)).normalize();
        branch(curve.getPoint(0.72 + random() * 0.28), out, spread * (0.4 + random() * 0.3), r * 0.55, depth - 1);
      }
    };
    branch(new THREE.Vector3(x, y, z), new THREE.Vector3(0.05, 1, 0.03).normalize(), height * 0.55, 0.006 + height * 0.008, 2);

    // Slim olive leaves, arched along the midrib, merged into one mesh
    const position: number[] = [];
    const uv: number[] = [];
    const dummy = new THREE.Object3D();
    const v = new THREE.Vector3();
    const outline = [[0, 0, 0], [0.42, 1, 0.014], [1, 0, -0.012]];
    for (let i = 0; i < leaves; i++) {
      const tip = tips[Math.floor(random() * tips.length)];
      dummy.position.set(tip.x + (random() - 0.5) * 0.24, tip.y + (random() - 0.5) * 0.24, tip.z + (random() - 0.5) * 0.24);
      dummy.rotation.set((random() - 0.3) * 2.4, random() * 6.3, (random() - 0.5) * 1.6);
      dummy.scale.setScalar(0.75 + random() * 0.6);
      dummy.updateMatrix();
      const shade = (Math.floor(random() * 16) + 0.5) / 16;
      const corner = (row: number, side: number) => {
        const [t, w, arch] = outline[row];
        v.set(side * w * 0.017, t * 0.13, arch + Math.abs(side) * 0.004).applyMatrix4(dummy.matrix);
        position.push(v.x, v.y, v.z);
        uv.push(shade + side * w * 0.026, t);
      };
      for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
          const quad = side > 0 ? [[row, 0], [row, 1], [row + 1, 1], [row, 0], [row + 1, 1], [row + 1, 0]] : [[row, 0], [row + 1, 1], [row, 1], [row, 0], [row + 1, 0], [row + 1, 1]];
          for (const [q, e] of quad) corner(q, e * side);
        }
      }
    }
    const crown = new THREE.BufferGeometry();
    crown.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    crown.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    crown.computeVertexNormals();
    this.add(crown, this.m.leaf);
  }

  pottedTree(x: number, z: number, height: number, seed: number) {
    this.lathe([[0, 0], [0.2, 0], [0.29, 0.12], [0.31, 0.34], [0.27, 0.5], [0.24, 0.5], [0.24, 0.44], [0, 0.44]], this.m.black, x, 0, z);
    this.plant(x, 0.42, z, height - 0.5, height * 0.32, 1100, seed);
  }

  vase(x: number, y: number, z: number, h: number, material: THREE.Material = this.m.ceramic) {
    const r = h * 0.36;
    this.lathe([[0, 0], [r * 0.6, 0], [r, h * 0.35], [r * 0.95, h * 0.55], [r * 0.4, h * 0.85], [r * 0.48, h], [r * 0.38, h], [r * 0.3, h * 0.85]], material, x, y, z);
  }

  bowl(x: number, y: number, z: number, r: number, material: THREE.Material) {
    this.lathe([[0, 0], [r * 0.45, 0], [r * 0.85, r * 0.3], [r, r * 0.6], [r * 0.95, r * 0.6], [r * 0.8, r * 0.33], [0, r * 0.1]], material, x, y, z);
  }

  /** Lettering on a wall. The page draws it in the site's own fonts. */
  sign(index: string, title: string, detail: string, x: number, y: number, z: number, width: number, turn: number) {
    this.signs.push({ index, title, detail, at: [x, y, z], width, turn: rad(turn) });
  }

  /** Curved lounge chair; `turn` is the direction it faces, in yaw degrees. */
  armchair(x: number, z: number, turn: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rad(turn);
    this.group.add(g);
    const m = this.m.boucle;
    this.lathe([[0, 0], [0.36, 0], [0.44, 0.05], [0.47, 0.18], [0.47, 0.32], [0.42, 0.41], [0.3, 0.44], [0, 0.45]], m, 0, 0.04, 0, 0, 360, g);
    this.arc(0.34, 0.58, 168, 372, 0.66, 0.1, m, 0, 0.1, 0.02, g);
    this.pillow(0, 0.44, 0.24, 0.4, 0, this.m.boucleDark, g).rotation.x = 0.35;
  }
}

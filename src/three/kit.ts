import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { createFlame, mulberry, type Materials } from "./materials.ts";
import type { Wall } from "./route.ts";

export interface LightSpec {
  position: THREE.Vector3;
  color: number;
  /** Candela at full strength. */
  intensity: number;
  range: number;
  /** Set for shadow-casting spots, absent for soft fill points. */
  target?: THREE.Vector3;
  angle?: number;
}

const WALL_HEIGHT = 4.8;
const WALL_DEPTH = 0.3;
export const WARM = 0xffbe8c;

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
  readonly lights: LightSpec[] = [];
  readonly flames: THREE.ShaderMaterial[] = [];
  /** Wall lettering, which fades in as the visitor comes near. */
  readonly signs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];

  constructor(readonly m: Materials) {}

  add(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = this.group) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    const solid = material instanceof THREE.MeshStandardMaterial && !material.transparent;
    mesh.castShadow = solid;
    mesh.receiveShadow = solid;
    parent.add(mesh);
    return mesh;
  }

  /** Box centred on x/z with its underside at y. */
  box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) {
    return this.add(boxGeometry(w, h, d), material, x, y + h / 2, z, parent);
  }

  soft(w: number, h: number, d: number, r: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) {
    return this.add(new RoundedBoxGeometry(w, h, d, 4, r), material, x, y + h / 2, z, parent);
  }

  cylinder(r: number, h: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, top = r) {
    return this.add(scaleUV(new THREE.CylinderGeometry(top, r, h, 40), Math.PI * 2 * r, h), material, x, y + h / 2, z, parent);
  }

  /** Turned profile given as [radius, height] pairs. */
  lathe(profile: number[][], material: THREE.Material, x: number, y: number, z: number, start = 0, length = 360, parent?: THREE.Object3D) {
    const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
    return this.add(new THREE.LatheGeometry(points, 56, rad(start), rad(length)), material, x, y, z, parent);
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
    // Build along local x, then turn the whole wall when it runs along z
    const g = new THREE.Group();
    if (w.axis === "x") g.position.z = w.at;
    else {
      g.position.x = w.at;
      g.rotation.y = -Math.PI / 2; // local +x becomes world +z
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
        // Bronze lined doorway with a light line running round it
        for (const x of [o.from + 0.03, o.to - 0.03]) this.box(0.06, o.height, 0.44, m.black, x, 0, 0, g);
        this.box(width, 0.06, 0.44, m.black, mid, o.height - 0.06, 0, g);
        for (const x of [o.from + 0.065, o.to - 0.065]) this.box(0.012, o.height - 0.07, 0.025, m.glow, x, 0, 0, g);
        this.box(width - 0.13, 0.012, 0.025, m.glow, mid, o.height - 0.075, 0, g);
      }
    }
    span(cursor, w.to, 0, WALL_HEIGHT);
  }

  /** Hidden light strip against a wall with its glow fading up or down the plaster. */
  cove(axis: "x" | "z", at: number, from: number, to: number, y: number, side: 1 | -1, up: boolean, reach = 1.5) {
    const length = to - from;
    const mid = (from + to) / 2;
    const face = at + side * (WALL_DEPTH / 2);
    const strip = this.box(length, 0.025, 0.03, this.m.glow, 0, 0, 0);
    const wash = this.add(new THREE.PlaneGeometry(length, reach), this.m.wash);
    if (up) wash.scale.y = -1;
    if (axis === "x") {
      strip.position.set(mid, y, face + side * 0.085);
      wash.position.set(mid, y + (up ? reach : -reach) / 2, face + side * 0.062);
    } else {
      strip.rotation.y = wash.rotation.y = Math.PI / 2;
      strip.position.set(face + side * 0.085, y, mid);
      wash.position.set(face + side * 0.062, y + (up ? reach : -reach) / 2, mid);
    }
  }

  /** Vertical timber battens in front of a wall. */
  flutes(axis: "x" | "z", at: number, from: number, to: number, y: number, h: number, side: 1 | -1) {
    const pitch = 0.085;
    const count = Math.floor((to - from) / pitch);
    const g = scaleUV(new THREE.CylinderGeometry(0.04, 0.04, h, 10, 1), 0.25, h);
    const mesh = new THREE.InstancedMesh(g, this.m.walnut, count);
    const matrix = new THREE.Matrix4();
    const face = at + side * (WALL_DEPTH / 2 + 0.015);
    for (let i = 0; i < count; i++) {
      const p = from + pitch * (i + 0.5);
      matrix.setPosition(axis === "x" ? p : face, y + h / 2, axis === "x" ? face : p);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /** Soft contact shadow, or a pool of warm light, lying on the floor. */
  floorBlob(material: THREE.Material, x: number, z: number, w: number, d: number, y = 0.012) {
    const mesh = this.add(new THREE.PlaneGeometry(w, d), material, x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  point(x: number, y: number, z: number, intensity: number, range = 9, color = WARM) {
    this.lights.push({ position: new THREE.Vector3(x, y, z), color, intensity, range });
  }

  spot(x: number, y: number, z: number, tx: number, ty: number, tz: number, intensity: number, angle = 45, range = 14, color = 0xffd9b8) {
    this.lights.push({
      position: new THREE.Vector3(x, y, z),
      target: new THREE.Vector3(tx, ty, tz),
      color,
      intensity,
      range,
      angle: rad(angle),
    });
  }

  fire(x: number, y: number, z: number, w: number, h: number) {
    const flame = createFlame();
    this.flames.push(flame);
    for (let i = 0; i < 3; i++) {
      const sheet = this.add(new THREE.PlaneGeometry(w, h), flame, x, y + h / 2, z);
      sheet.rotation.y = (i * Math.PI) / 3;
    }
    for (let i = 0; i < 5; i++) {
      const log = this.cylinder(0.045, w * 0.75, this.m.bark, x, y, z);
      log.rotation.set(Math.PI / 2, 0, i * 1.26, "YXZ");
      log.rotation.y = i * 1.26;
      log.position.y = y + 0.04 + (i % 2) * 0.05;
    }
  }

  pillow(x: number, y: number, z: number, size: number, turn: number, material: THREE.Material, parent?: THREE.Object3D) {
    const g = new THREE.SphereGeometry(1, 28, 20);
    const p = g.attributes.position;
    const squash = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, squash(p.getX(i), 0.45), squash(p.getY(i), 0.45), p.getZ(i) * 0.36);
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

    // Folded diamond leaf: two triangles meeting at the midrib
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.028, 0.06, 0.012, 0, 0.15, 0, 0, 0, 0, 0, 0.15, 0, -0.028, 0.06, 0.012], 3));
    leaf.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(leaf, this.m.leaf, leaves);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < leaves; i++) {
      const tip = tips[Math.floor(random() * tips.length)];
      dummy.position.set(tip.x + (random() - 0.5) * 0.2, tip.y + (random() - 0.5) * 0.2, tip.z + (random() - 0.5) * 0.2);
      dummy.rotation.set((random() - 0.3) * 2.4, random() * 6.3, (random() - 0.5) * 1.6);
      dummy.scale.setScalar(0.6 + random() * 0.7);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint.setScalar(0.65 + random() * 0.6));
    }
    mesh.castShadow = true;
    this.group.add(mesh);
  }

  pottedTree(x: number, z: number, height: number, seed: number) {
    this.lathe([[0, 0], [0.2, 0], [0.29, 0.12], [0.31, 0.34], [0.27, 0.5], [0.24, 0.5], [0.24, 0.44], [0, 0.44]], this.m.black, x, 0, z);
    this.plant(x, 0.42, z, height - 0.5, height * 0.3, 900, seed);
    this.floorBlob(this.m.shade, x, z, 1.1, 1.1);
  }

  vase(x: number, y: number, z: number, h: number, material: THREE.Material = this.m.ceramic) {
    const r = h * 0.36;
    this.lathe([[0, 0], [r * 0.6, 0], [r, h * 0.35], [r * 0.95, h * 0.55], [r * 0.4, h * 0.85], [r * 0.48, h], [r * 0.38, h], [r * 0.3, h * 0.85]], material, x, y, z);
  }

  bowl(x: number, y: number, z: number, r: number, material: THREE.Material) {
    this.lathe([[0, 0], [r * 0.45, 0], [r * 0.85, r * 0.3], [r, r * 0.6], [r * 0.95, r * 0.6], [r * 0.8, r * 0.33], [0, r * 0.1]], material, x, y, z);
  }

  /** Lettering on a wall, set in the site's own font once it has loaded. */
  sign(title: string, detail: string, x: number, y: number, z: number, width: number, turn: number, onReady: () => void) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 400;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "sans-serif";
    const large = `300 180px ${family}`;
    const small = `400 58px ${family}`;
    const draw = () => {
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, 1024, 400);
      ctx.fillStyle = "#f6ecdf";
      ctx.font = large;
      const fit = Math.min(1, 1000 / ctx.measureText(title).width);
      ctx.save();
      ctx.scale(fit, fit);
      ctx.fillText(title, 8, 200 / fit);
      ctx.restore();
      ctx.font = small;
      ctx.fillText(detail, 14, 306);
      map.needsUpdate = true;
      onReady();
    };
    Promise.all([document.fonts.load(large), document.fonts.load(small)]).then(draw, draw);
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * 400) / 1024), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rad(turn);
    mesh.renderOrder = 2;
    this.group.add(mesh);
    this.signs.push(mesh);
  }

  /** Curved lounge chair; `turn` is the direction it faces, in yaw degrees. */
  armchair(x: number, z: number, turn: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rad(turn);
    this.group.add(g);
    const m = this.m.boucle;
    // Faces local -z (north), so the back wraps the south half
    this.lathe([[0, 0], [0.36, 0], [0.44, 0.05], [0.47, 0.18], [0.47, 0.32], [0.42, 0.41], [0.3, 0.44], [0, 0.45]], m, 0, 0.04, 0, 0, 360, g);
    this.arc(0.34, 0.58, 168, 372, 0.66, 0.1, m, 0, 0.1, 0.02, g);
    this.pillow(0, 0.44, 0.24, 0.4, 0, this.m.boucleDark, g).rotation.x = 0.35;
    this.floorBlob(this.m.shade, x, z, 1.7, 1.7);
  }
}

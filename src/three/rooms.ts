import * as THREE from "three";
import type { Materials } from "./materials.ts";
import { Room } from "./kit.ts";
import { WALLS } from "./route.ts";

const at = (cx: number, cz: number, r: number, degrees: number) => {
  const a = THREE.MathUtils.degToRad(degrees);
  return [cx + Math.cos(a) * r, cz - Math.sin(a) * r] as const;
};

function livingRoom(m: Materials, onLoad: () => void) {
  const r = new Room(m);
  WALLS.slice(0, 4).forEach((w) => r.wall(w));
  r.shell(-6, 6, -13, 2, 4.1);

  // Lowered ceiling with the sweeping light line
  const sweep = new THREE.CatmullRomCurve3(
    [[6.2, -0.6], [3.6, -1.7], [0.9, -3.6], [-1, -6.2], [-1.9, -9], [-2.2, -12]].map(([x, z]) => new THREE.Vector3(x, 0, z))
  );
  const edge = sweep.getPoints(60);
  r.slab([...edge.map((p) => [p.x, p.z]), [-6, -12], [-6, 2], [6.2, 2]], 3.62, 0.14, m.ceiling);
  r.add(new THREE.TubeGeometry(sweep, 120, 0.022, 6), m.glow, 0, 3.78, 0);
  r.add(new THREE.TubeGeometry(sweep, 120, 0.012, 6), m.glow, 0, 3.61, 0);

  // Curved sofa around a stone table
  const [sx, sz] = [-0.1, -7.5];
  r.add(new THREE.CylinderGeometry(3.1, 3.1, 0.03, 80), m.rug, sx, 0.016, sz + 0.5).scale.set(1.12, 1, 0.92);
  r.floorBlob(m.shade, sx, sz - 0.4, 6.4, 5.4, 0.034);
  r.arc(1.62, 2.68, 8, 204, 0.16, 0.04, m.boucleDark, sx, 0.05, sz);
  for (let i = 0; i < 5; i++) {
    const a = 6 + i * 40;
    r.arc(1.52, 2.55, a, a + 39.6, 0.31, 0.09, m.boucle, sx, 0.17, sz);
    r.arc(2.3, 2.78, a, a + 39.6, 0.66, 0.13, m.boucle, sx, 0.17, sz);
  }
  [[24, 0], [58, 1], [98, 0], [140, 1], [156, 0]].forEach(([a, dark]) => {
    const [x, z] = at(sx, sz, 2.1, a);
    r.pillow(x, 0.46, z, dark ? 0.42 : 0.48, a - 90, dark ? m.boucleDark : m.ceramicPale);
  });
  r.cylinder(0.78, 0.36, m.travertine, sx, 0.03, sz + 0.55);
  r.cylinder(0.84, 0.05, m.travertine, sx, 0.38, sz + 0.55);
  r.box(0.42, 0.035, 0.3, m.ceramic, sx - 0.32, 0.43, sz + 0.72).rotation.y = 0.3;
  r.box(0.36, 0.03, 0.26, m.ceramicPale, sx - 0.3, 0.465, sz + 0.71).rotation.y = 0.1;
  r.vase(sx + 0.2, 0.43, sz + 0.35, 0.34);
  r.plant(sx + 0.2, 0.7, sz + 0.35, 0.75, 0.3, 160, 5);

  // Hanging fireplace, open towards the visitor
  const [fx, fz] = [3.5, -6.5];
  r.cylinder(0.27, 3, m.black, fx, 1.9, fz);
  r.lathe([[0.27, 2.2], [0.29, 1.95], [0.4, 1.68], [0.66, 1.42], [0.8, 1.24], [0.82, 1.14]], m.black, fx, 0, fz);
  r.lathe([[0.82, 1.14], [0.82, 0.72]], m.black, fx, 0, fz, 45, 215);
  r.lathe([[0.82, 0.72], [0.78, 0.6], [0.58, 0.44], [0.3, 0.38], [0, 0.37]], m.black, fx, 0, fz);
  r.cylinder(0.79, 0.02, m.black, fx, 0.7, fz);
  const back = r.lathe([[0.76, 0.72], [0.76, 1.3]], m.bark, fx, 0, fz, 45, 215);
  back.material = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1, side: THREE.DoubleSide });
  r.fire(fx, 0.73, fz, 0.95, 0.5);
  r.point(fx - 0.35, 1.05, fz + 0.75, 9, 7, 0xff7a30);
  r.floorBlob(m.pool, fx - 0.2, fz + 0.8, 4.2, 3.4, 0.05);

  // Raised hearth ledge along the glass
  r.box(1.1, 0.16, 10.4, m.travertine, 5.25, 0, -6.6);
  r.box(1, 0.02, 10.3, m.glow, 5.1, 0.005, -6.6).position.x = 5.19;

  r.pottedTree(-3.5, -11, 2.7, 4);
  r.pottedTree(4.9, -11, 2.2, 9);
  r.flutes("z", -6, -7, -1.6, 0, 3.62, 1);
  r.cove("z", -6, -6.95, 1.8, 0.04, 1, true, 1.3);
  r.cove("z", -6, -12.8, -10, 0.04, 1, true, 1.3);

  r.sign("Dining room", "About us", -5.76, 1.75, -10.95, 1.8, 90, onLoad);

  r.spot(-1.5, 3.5, -3.4, 0.2, 0, -7.6, 150, 46);
  r.point(0.6, 3.75, -6.4, 9, 8);
  r.point(-4.4, 2.6, -8.5, 6, 6);
  r.point(3, 2.2, -10.6, 9, 11, 0xd49a9c);
  return r;
}

function diningRoom(m: Materials, onLoad: () => void) {
  const r = new Room(m);
  WALLS.slice(4, 7).forEach((w) => r.wall(w));
  r.shell(-18, -6.15, -13, -3, 3.4);

  const [tx, tz] = [-12.9, -8.7];
  r.soft(4.2, 0.09, 1.3, 0.035, m.marble, tx, 0.69, tz);
  for (const dx of [-1.3, 1.3]) r.box(0.16, 0.68, 0.86, m.black, tx + dx, 0.01, tz);
  r.box(5.8, 0.02, 3.6, m.rug, tx, 0, tz);
  r.floorBlob(m.shade, tx, tz, 5.6, 3, 0.024);

  const chair = (x: number, z: number, turn: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = THREE.MathUtils.degToRad(turn);
    r.group.add(g);
    r.soft(0.54, 0.13, 0.52, 0.055, m.boucle, 0, 0.38, 0, g);
    r.arc(0.27, 0.35, 188, 352, 0.44, 0.035, m.boucle, 0, 0.42, 0.02, g);
    for (const lx of [-0.21, 0.21]) for (const lz of [-0.19, 0.19]) r.cylinder(0.012, 0.4, m.black, lx, 0, lz, g, 0.018);
  };
  for (const dx of [-1.45, -0.48, 0.48, 1.45]) {
    chair(tx + dx, tz + 0.98, 0);
    chair(tx + dx, tz - 0.98, 180);
  }

  // Ring lamp
  const ring = r.add(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 72, 1, true), m.black, tx, 2.25, tz);
  (ring.material as THREE.Material) = new THREE.MeshStandardMaterial({ color: 0x15130f, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
  const lit = r.add(new THREE.RingGeometry(0.8, 0.97, 72), m.glowSoft, tx, 2.185, tz);
  lit.rotation.x = Math.PI / 2;
  const inner = r.add(new THREE.TorusGeometry(0.955, 0.02, 8, 80), m.glow, tx, 2.2, tz);
  inner.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const [x, z] = at(tx, tz, 0.95, i * 120 + 30);
    r.cylinder(0.005, 1.1, m.black, x, 2.31, z);
  }

  r.vase(tx - 0.1, 0.78, tz, 0.36, m.ceramicPale);
  r.plant(tx - 0.1, 1.05, tz, 0.8, 0.3, 130, 14);
  r.bowl(tx + 0.9, 0.78, tz + 0.1, 0.2, m.ceramic);
  r.bowl(tx - 1.2, 0.78, tz - 0.1, 0.14, m.black);

  // Window-side lounge corner and greenery
  r.armchair(-16.6, -10.9, 235);
  r.pottedTree(-17, -7.4, 2.7, 23);
  r.pottedTree(-7.1, -12.2, 2.5, 31);
  r.flutes("x", -3, -12.7, -6.2, 0, 3.4, -1);
  r.cove("x", -3, -12.7, -6.2, 3.36, -1, false, 1.7);
  r.cove("z", -18, -5.5, -3.2, 3.36, 1, false, 1.4);

  r.sign("Kitchen", "Services", -17.76, 1.75, -4.35, 2, 90, onLoad);

  r.spot(tx, 3.3, tz + 0.3, tx, 0, tz, 46, 66);
  r.point(tx + 0.3, 2.12, tz, 4, 8);
  r.point(-9.6, 2.9, -4.2, 7, 7);
  r.point(-16.2, 2.2, -9.4, 9, 9, 0xd49a9c);
  return r;
}

function kitchen(m: Materials, onLoad: () => void) {
  const r = new Room(m);
  WALLS.slice(7, 10).forEach((w) => r.wall(w));
  r.shell(-18, -8, -2.85, 7, 3.4);

  // Tall walnut run with a lit niche in the middle
  const face = 6.45;
  const units: [number, number][] = [[-17.8, -16.6], [-16.55, -15.35], [-10.65, -9.45], [-9.4, -8.2]];
  for (const [a, b] of units) {
    r.box(b - a, 3.1, 0.7, m.walnut, (a + b) / 2, 0.08, face);
    r.box(0.02, 1.1, 0.03, m.bronze, b - 0.08, 1, face - 0.37);
  }
  r.box(9.6, 0.08, 0.6, m.black, -13, 0, face);
  r.box(9.6, 0.25, 0.7, m.walnut, -13, 3.15, face);
  r.box(4.6, 0.84, 0.7, m.walnut, -13, 0.08, face);
  r.box(4.66, 0.05, 0.74, m.marble, -13, 0.92, face);
  r.box(4.6, 2.2, 0.08, m.travertine, -13, 0.96, 6.78);
  r.box(4.6, 0.02, 0.03, m.glow, -13, 3.1, 6.6);
  for (const y of [1.65, 2.35]) {
    r.box(4.6, 0.045, 0.34, m.walnut, -13, y, 6.56);
    r.box(4.5, 0.014, 0.02, m.glow, -13, y - 0.016, 6.68);
    const wash = r.add(new THREE.PlaneGeometry(4.6, 0.62), m.wash, -13, y - 0.33, 6.73);
    wash.rotation.y = Math.PI;
  }
  [[-14.9, 0.26, 0], [-14.4, 0.18, 1], [-13.2, 0.3, 1], [-12.8, 0.2, 0], [-11.6, 0.24, 1]].forEach(([x, h, pale]) =>
    r.vase(x, 1.695, 6.52, h, pale ? m.ceramicPale : m.ceramic)
  );
  [[-14.6, 0.17, 1], [-13.7, 0.14, 0], [-12.2, 0.18, 0], [-11.3, 0.13, 1]].forEach(([x, s, pale]) =>
    r.bowl(x, 2.395, 6.52, s, pale ? m.ceramicPale : m.ceramic)
  );
  // Tap and hob on the back counter
  r.cylinder(0.014, 0.34, m.bronze, -14.2, 0.97, 6.55);
  const spout = r.add(new THREE.TorusGeometry(0.09, 0.013, 8, 20, Math.PI), m.bronze, -14.2, 1.31, 6.46);
  spout.rotation.y = Math.PI / 2;
  r.box(0.8, 0.01, 0.5, m.black, -11.9, 0.97, 6.4);

  // Cantilevered marble island
  const [ix, iz] = [-12.7, 2.9];
  r.soft(3.9, 0.5, 1.2, 0.02, m.marble, ix, 0.44, iz);
  r.box(2.2, 0.44, 0.8, m.bronze, ix + 0.6, 0, iz);
  r.box(2.3, 0.02, 0.9, m.glow, ix + 0.6, 0.42, iz);
  r.floorBlob(m.pool, ix + 0.6, iz, 4.4, 2.8);
  r.floorBlob(m.shade, ix, iz, 4.4, 1.7, 0.014);
  r.bowl(ix - 0.9, 0.94, iz, 0.24, m.ceramicPale);
  r.vase(ix + 1.2, 0.94, iz + 0.1, 0.38, m.ceramic);
  r.plant(ix + 1.2, 1.25, iz + 0.1, 0.7, 0.28, 130, 44);
  for (const dx of [-1.3, -0.45, 0.4]) {
    r.cylinder(0.2, 0.07, m.boucle, ix + dx, 0.62, iz - 0.98);
    r.cylinder(0.018, 0.62, m.bronze, ix + dx, 0, iz - 0.98);
    r.cylinder(0.17, 0.015, m.bronze, ix + dx, 0, iz - 0.98);
  }
  for (const dx of [-1.2, 0, 1.2]) {
    r.cylinder(0.006, 1.1, m.black, ix + dx, 2.3, iz);
    r.cylinder(0.05, 0.4, m.bronze, ix + dx, 1.9, iz);
    r.cylinder(0.043, 0.012, m.glow, ix + dx, 1.89, iz);
  }

  r.pottedTree(-8.9, -1.9, 2.5, 52);
  r.flutes("z", -8, -2.8, 6, 0, 3.4, -1);
  r.cove("z", -8, -2.8, 6, 3.36, -1, false, 1.7);
  r.cove("z", -18, 3.1, 6, 0.04, 1, true);
  r.cove("z", -18, -2.8, 0.5, 0.04, 1, true);

  r.sign("Gallery", "Selected projects", -17.76, 1.75, 4.5, 2.3, 90, onLoad);

  r.spot(ix, 3.35, iz - 1.6, ix, 0.4, iz + 0.6, 42, 64);
  r.point(ix, 1.75, iz, 2.2, 6);
  r.point(-13, 2.7, 4.6, 4, 6);
  r.point(-15.6, 2.6, 0, 6, 7);
  r.point(-9.2, 2.8, 1, 5, 6);
  return r;
}

function gallery(m: Materials, photos: string[], onLoad: () => void) {
  const r = new Room(m);
  WALLS.slice(10, 12).forEach((w) => r.wall(w));
  r.shell(-36, -18.15, -0.9, 4.5, 3.4);
  const loader = new THREE.TextureLoader();

  photos.forEach((src, i) => {
    const north = i % 2 === 0;
    const x = -21.9 - i * 3.7;
    const side = north ? 1 : -1;
    const z = north ? -0.75 : 4.35;
    const map = loader.load(src, onLoad);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    r.box(3.16, 1.84, 0.07, m.black, x, 0.83, z + side * 0.05);
    const photo = r.add(new THREE.PlaneGeometry(3.04, 1.72), new THREE.MeshBasicMaterial({ map, color: 0xe8e0d8 }), x, 1.75, z + side * 0.09);
    if (!north) photo.rotation.y = Math.PI;
    r.box(1.5, 0.03, 0.05, m.bronze, x, 2.82, z + side * 0.2);
    r.box(1.44, 0.01, 0.03, m.glow, x, 2.812, z + side * 0.2);
    const halo = r.add(new THREE.PlaneGeometry(4.4, 2.6), m.pool, x, 2.35, z + side * 0.006);
    if (!north) halo.rotation.y = Math.PI;
    r.floorBlob(m.pool, x, z + side * 0.9, 3.8, 2.2);
    r.point(x, 2.7, z + side * 1.1, 5, 5.5);
  });

  for (const x of [-25.6, -33]) r.soft(1.5, 0.4, 0.45, 0.06, m.travertine, x + 0.2, 0, 0.1);
  r.cove("x", -0.9, -35.8, -18.2, 0.03, 1, true, 0.7);
  r.cove("x", 4.5, -35.8, -18.2, 0.03, -1, true, 0.7);
  r.box(17.4, 0.015, 0.05, m.glow, -27.1, 3.39, 1.8);
  r.sign("Studio", "How we work", -35.83, 1.75, 3.78, 1.1, 90, onLoad);
  r.spot(-24, 3.3, 1.8, -25, 0, 1.8, 26, 65);
  r.spot(-31, 3.3, 1.8, -32, 0, 1.8, 26, 65);
  return r;
}

function archRoom(m: Materials) {
  const r = new Room(m);
  WALLS.slice(12).forEach((w) => r.wall(w));
  r.shell(-48.15, -36, -4.2, 7.8, 4.5);

  // Stepped travertine surround with a halo of light on each step
  const surround = (inner: number, outer: number, depth: number, material: THREE.Material) => {
    const spring = 1.8;
    const shape = new THREE.Shape();
    shape.moveTo(outer, 0).lineTo(outer, spring);
    shape.absarc(0, spring, outer, 0, Math.PI, false);
    shape.lineTo(-outer, 0).lineTo(-inner, 0).lineTo(-inner, spring);
    shape.absarc(0, spring, inner, Math.PI, 0, true);
    shape.lineTo(inner, 0).closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 });
    r.add(g.rotateY(Math.PI / 2), material, -47.85, 0, 0);
  };
  surround(1.5, 1.95, 0.5, m.travertine);
  surround(1.95, 2.35, 0.26, m.walnut);
  surround(1.485, 1.515, 0.52, m.glow);
  surround(1.955, 1.985, 0.3, m.glow);
  surround(2.35, 2.375, 0.05, m.glow);
  const halo = r.add(new THREE.PlaneGeometry(9, 8), m.pool, -47.83, 2, 0);
  halo.rotation.y = Math.PI / 2;
  r.floorBlob(m.pool, -46, 0, 5.5, 5.5);

  r.flutes("z", -48, 3, 7.7, 0, 4.5, 1);
  r.cove("z", -48, 3, 7.7, 0.04, 1, true, 2.4);
  r.cove("z", -48, -4.1, -2.5, 0.04, 1, true, 2.4);
  r.cove("x", -4.2, -48, -36.2, 4.44, 1, false, 2.2);
  r.cove("x", 7.8, -48, -36.2, 4.44, -1, false, 2.2);

  r.armchair(-44.6, -2.6, 215);
  r.cylinder(0.24, 0.5, m.travertine, -45.7, 0, -3.1);
  r.vase(-45.7, 0.5, -3.1, 0.26, m.ceramic);
  r.pottedTree(-46.8, -3.2, 3.1, 63);
  r.pottedTree(-46.6, 3.6, 2.8, 71);
  r.add(new THREE.CylinderGeometry(1.7, 1.7, 0.025, 64), m.rug, -44.5, 0.012, -2.4);

  r.spot(-43.4, 4.3, 0.2, -45.2, 0, -1.9, 130, 50);
  r.point(-46.6, 2.4, 0, 14, 9);
  r.point(-39.5, 3.4, -2.4, 7, 9);
  r.point(-42, 3.2, 5.6, 7, 9);
  return r;
}

function terrace(m: Materials) {
  const r = new Room(m);
  r.box(15, 0.2, 18, m.deck, -55.65, -0.2, 0);
  // Reflecting pool with a lit rim
  r.box(6, 0.04, 4.2, m.water, -58.4, 0, -4.4);
  for (const z of [-6.55, -2.25]) r.box(6.2, 0.08, 0.1, m.travertine, -58.4, 0, z);
  for (const x of [-61.45, -55.35]) r.box(0.1, 0.08, 4.4, m.travertine, x, 0, -4.4);
  r.box(5.9, 0.015, 0.02, m.glow, -58.4, 0.05, -6.48);
  // Low parapet with a light line under its cap
  r.box(0.35, 0.5, 18, m.travertine, -63, 0, 0);
  r.box(0.02, 0.02, 17.6, m.glow, -62.8, 0.44, 0);
  r.box(15, 0.5, 0.35, m.travertine, -55.65, 0, -8.8);
  r.box(15, 0.5, 0.35, m.travertine, -55.65, 0, 8.8);

  // Fire bowl with two chairs
  r.lathe([[0, 0], [0.3, 0], [0.42, 0.08], [0.72, 0.34], [0.78, 0.42], [0.72, 0.42], [0.6, 0.34], [0, 0.3]], m.black, -57.4, 0, -0.4);
  r.fire(-57.4, 0.34, -0.4, 0.95, 0.75);
  r.floorBlob(m.pool, -57.4, -0.4, 6.5, 6.5, 0.02);
  r.armchair(-58.9, 1.1, 315);
  r.armchair(-59.3, -1.5, 250);
  r.pottedTree(-61.6, 5.4, 3, 83);
  r.pottedTree(-54.2, -7.6, 3, 97);
  r.pottedTree(-61.9, -7.8, 2.6, 101);
  r.point(-57.4, 1.1, -0.4, 22, 11, 0xff7a30);
  r.point(-51, 2.8, 0, 9, 8);
  r.spot(-50, 6.5, 3, -58, 0, -1, 90, 60, 20, 0xc79ab0);
  return r;
}

export interface BuiltRoom {
  room: Room;
  /** Route progress between which the room can be seen. */
  from: number;
  to: number;
}

export function buildRooms(m: Materials, photos: string[], onLoad: () => void): BuiltRoom[] {
  return [
    { room: livingRoom(m, onLoad), from: 0, to: 1.7 },
    { room: diningRoom(m, onLoad), from: 0, to: 2.4 },
    { room: kitchen(m, onLoad), from: 0.5, to: 3.05 },
    { room: gallery(m, photos, onLoad), from: 1.55, to: 4.15 },
    { room: archRoom(m), from: 2.7, to: 5.5 },
    { room: terrace(m), from: 2.7, to: 5.5 },
  ];
}

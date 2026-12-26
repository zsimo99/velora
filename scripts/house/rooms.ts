import * as THREE from "three";
import { WALLS } from "../../src/three/route.ts";
import { Room, type Materials } from "./kit.ts";

const at = (cx: number, cz: number, r: number, degrees: number) => {
  const a = THREE.MathUtils.degToRad(degrees);
  return [cx + Math.cos(a) * r, cz - Math.sin(a) * r] as const;
};

function livingRoom(m: Materials) {
  const r = new Room(m);
  WALLS.slice(0, 4).forEach((w) => r.wall(w));
  r.shell(-6, 6, -13, 2, 4.1);

  // Lowered ceiling with the sweeping light line
  const sweep = new THREE.CatmullRomCurve3(
    [[6.2, -0.6], [3.6, -1.7], [0.9, -3.6], [-1, -6.2], [-1.9, -9], [-2.2, -12]].map(([x, z]) => new THREE.Vector3(x, 0, z))
  );
  const edge = sweep.getPoints(60);
  r.slab([...edge.map((p) => [p.x, p.z]), [-6, -12], [-6, 2], [6.2, 2]], 3.62, 0.14, m.ceiling);
  const line = sweep.getPoints(40);
  r.tube(sweep, 0.02, line, 0.9).position.y = 3.79;
  r.tube(sweep, 0.012, line, 0.35).position.y = 3.61;

  // Curved sofa around a stone table
  const [sx, sz] = [-0.1, -7.5];
  r.cylinder(3.1, 0.03, m.rug, sx, 0.001, sz + 0.5).scale.set(1.12, 1, 0.92);
  r.arc(1.62, 2.68, 8, 204, 0.16, 0.04, m.boucleDark, sx, 0.05, sz);
  for (let i = 0; i < 5; i++) {
    const a = 6 + i * 40;
    r.arc(1.52, 2.55, a, a + 39.6, 0.31, 0.09, m.boucle, sx, 0.17, sz);
    r.arc(2.3, 2.78, a, a + 39.6, 0.66, 0.13, m.boucle, sx, 0.17, sz);
  }
  [[24, 0], [58, 1], [98, 0], [140, 1], [156, 0]].forEach(([a, dark]) => {
    const [x, z] = at(sx, sz, 2.1, a);
    r.pillow(x, 0.46, z, dark ? 0.42 : 0.48, a - 90, dark ? m.boucleDark : m.linen);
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
  // Double-walled steel: an outer skin, and an inner one that catches the firelight
  r.lathe([[0.82, 1.14], [0.8, 1.24], [0.66, 1.42], [0.4, 1.68], [0.29, 1.95], [0.27, 2.2]], m.black, fx, 0, fz);
  r.lathe([[0.25, 2.2], [0.38, 1.66], [0.64, 1.4], [0.78, 1.22], [0.79, 1.14], [0.82, 1.14]], m.black, fx, 0, fz);
  r.lathe([[0.82, 0.72], [0.82, 1.14]], m.black, fx, 0, fz, 45, 215);
  r.lathe([[0.79, 1.14], [0.79, 0.72]], m.black, fx, 0, fz, 45, 215);
  r.lathe([[0, 0.37], [0.3, 0.38], [0.58, 0.44], [0.78, 0.6], [0.82, 0.72], [0.79, 0.74]], m.black, fx, 0, fz);
  r.fire(fx, 0.73, fz, 0.95, 0.5);

  // Raised hearth ledge along the glass
  r.box(1.1, 0.16, 10.4, m.travertine, 5.25, 0, -6.6);
  r.box(1, 0.02, 10.3, m.glow, 5.1, 0.005, -6.6).position.x = 5.19;

  r.pottedTree(-3.5, -11, 2.7, 4);
  r.pottedTree(4.9, -11, 2.2, 9);
  r.flutes("z", -6, -7, -1.6, 0, 3.62, 1);
  r.cove("z", -6, -6.95, 1.8, 0.04, 1, true);
  r.cove("z", -6, -12.8, -10, 0.04, 1, true);

  r.sign("02", "Dining Pavilion", "Spatial Philosophy", -5.76, 1.75, -10.95, 1.85, 90);

  // Heavy linen drawn back at both ends of the glass
  r.ribs("x", -12, -3.4, -2.3, 0.02, 3.98, 1, m.linen, 0.13, 0.12, 1);
  r.ribs("x", -12, 4.95, 5.8, 0.02, 3.98, 1, m.linen, 0.13, 0.12, 1.2);
  r.ribs("z", 6, -2.4, -1.4, 0.02, 3.98, -1, m.linen, 0.13, 0.12, 0.9);

  r.spot(-1.6, 3.62, -3.6, -0.4, 0.3, -6.9, 34, 34);
  r.spot(-2.6, 3.62, -7.6, -1.6, 0.3, -8.2, 20, 34);
  r.spot(-4.6, 3.62, -5.2, -5.6, 1.2, -5.2, 12, 34);
  r.spot(-4.2, 3.62, -10.6, -4.6, 0, -11, 18, 38);
  r.spot(1.4, 3.62, -0.4, 0.6, 0, -1.6, 14, 40);
  return r;
}

function diningRoom(m: Materials) {
  const r = new Room(m);
  WALLS.slice(4, 7).forEach((w) => r.wall(w));
  r.shell(-18, -6.15, -13, -3, 3.4);

  const [tx, tz] = [-12.9, -8.7];
  r.soft(4.2, 0.09, 1.3, 0.035, m.marble, tx, 0.69, tz);
  for (const dx of [-1.3, 1.3]) r.box(0.16, 0.68, 0.86, m.black, tx + dx, 0.01, tz);
  r.box(5.8, 0.02, 3.6, m.rug, tx, 0, tz);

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
  const hoop = Array.from({ length: 49 }, (_, i) => {
    const [x, z] = at(tx, tz, 0.9, (i / 48) * 360);
    return new THREE.Vector3(x, 0, z);
  });
  r.lathe([[0.99, 0], [0.99, 0.14], [0.8, 0.14], [0.8, 0], [0.815, 0], [0.815, 0.12], [0.975, 0.12], [0.975, 0], [0.99, 0]], m.black, tx, 2.2, tz);
  const lit = r.add(new THREE.RingGeometry(0.815, 0.975, 96), m.glowSoft, tx, 2.215, tz);
  lit.rotation.x = Math.PI / 2;
  r.emit(lit, hoop.map((p) => p.clone().setY(2.19)), 2.1);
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
  r.cove("x", -3, -12.7, -6.2, 3.36, -1, false);
  r.cove("z", -18, -5.5, -3.2, 3.36, 1, false);

  r.sign("03", "Monolith Kitchen", "Atelier Disciplines", -17.76, 1.75, -4.35, 2.05, 90);

  r.ribs("x", -13, -17.75, -16.7, 0.02, 3.36, 1, m.linen, 0.13, 0.12, 1.1);
  r.ribs("x", -13, -8.6, -7.55, 0.02, 3.36, 1, m.linen, 0.13, 0.12, 0.9);
  r.ribs("z", -18, -6.5, -5.55, 0.02, 3.36, 1, m.linen, 0.13, 0.12, 1.2);

  r.spot(-16.4, 3.4, -10.6, -16.6, 0.4, -10.9, 14, 34);
  r.spot(-10.4, 3.4, -4.4, -10.4, 0.6, -3.4, 14, 38);
  r.spot(-14.2, 3.4, -4.6, -14.2, 0, -4.2, 14, 40);
  return r;
}

function kitchen(m: Materials) {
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
  r.cove("z", -8, -2.8, 6, 3.36, -1, false);
  r.cove("z", -18, 3.1, 6, 0.04, 1, true);
  r.cove("z", -18, -2.8, 0.5, 0.04, 1, true);

  r.sign("04", "Private Gallery", "Selected Works", -17.76, 1.75, 4.5, 2.35, 90);

  for (const dx of [-1.2, 0, 1.2]) r.spot(ix + dx, 1.93, iz, ix + dx, 0, iz, 9, 52);
  for (const x of [-16.6, -14.4, -11.8, -9.3]) r.spot(x, 3.4, 5.2, x, 1.2, 6.2, 16, 36);
  r.spot(-15.8, 3.4, -0.6, -15.4, 0, 0, 14, 42);
  r.spot(-10, 3.4, -0.8, -9.4, 0.6, -1.6, 14, 38);
  return r;
}

function gallery(m: Materials) {
  const r = new Room(m);
  WALLS.slice(10, 12).forEach((w) => r.wall(w));
  r.shell(-36, -18.15, -0.9, 4.5, 3.4);

  for (let i = 0; i < 4; i++) {
    const north = i % 2 === 0;
    const x = -21.9 - i * 3.7;
    const side = north ? 1 : -1;
    const z = north ? -0.75 : 4.35;
    r.box(3.16, 1.84, 0.07, m.black, x, 0.83, z + side * 0.05);
    r.photos.push({ index: i, at: [x, 1.75, z + side * 0.09], turn: north ? 0 : Math.PI, width: 3.04, height: 1.72 });
    r.box(1.5, 0.03, 0.05, m.bronze, x, 2.82, z + side * 0.2);
    r.box(1.44, 0.01, 0.03, m.glow, x, 2.812, z + side * 0.2).userData.power = 1.5;
    r.spot(x, 3.4, 1.8 - side * 0.2, x, 1.6, z, 16, 40);
  }

  for (const x of [-25.6, -33]) r.soft(1.5, 0.4, 0.45, 0.06, m.travertine, x + 0.2, 0, 0.1);
  r.cove("x", -0.9, -35.8, -18.2, 0.03, 1, true);
  r.cove("x", 4.5, -35.8, -18.2, 0.03, -1, true);
  r.box(17.4, 0.015, 0.05, m.glow, -27.1, 3.39, 1.8);
  r.sign("05", "Arch Atelier", "Four Movements", -35.83, 1.75, 3.78, 1.25, 90);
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
  const halo = (radius: number, x: number, power: number) => {
    const path = [new THREE.Vector3(x, 0.02, radius), new THREE.Vector3(x, 1, radius)];
    for (let i = 0; i <= 24; i++) path.push(new THREE.Vector3(x, 1.8 + Math.sin((i / 24) * Math.PI) * radius, Math.cos((i / 24) * Math.PI) * radius));
    path.push(new THREE.Vector3(x, 1, -radius), new THREE.Vector3(x, 0.02, -radius));
    r.tube(new THREE.CatmullRomCurve3(path, false, "centripetal"), 0.011, path, power);
  };
  halo(1.488, -47.62, 0.7);
  halo(1.965, -47.57, 0.7);
  halo(2.39, -47.8, 1);

  r.flutes("z", -48, 3, 7.7, 0, 4.5, 1);
  r.cove("z", -48, 3, 7.7, 0.04, 1, true);
  r.cove("z", -48, -4.1, -2.5, 0.04, 1, true);
  r.cove("x", -4.2, -48, -36.2, 4.44, 1, false);
  r.cove("x", 7.8, -48, -36.2, 4.44, -1, false);

  r.armchair(-44.6, -2.6, 215);
  r.cylinder(0.24, 0.5, m.travertine, -45.7, 0, -3.1);
  r.vase(-45.7, 0.5, -3.1, 0.26, m.ceramic);
  r.pottedTree(-46.8, -3.2, 3.1, 63);
  r.pottedTree(-46.6, 3.6, 2.8, 71);
  r.cylinder(1.7, 0.025, m.rug, -44.5, 0, -2.4);

  r.spot(-43.6, 4.5, -0.8, -44.6, 0.4, -2.6, 46, 30);
  r.spot(-46, 4.5, 2.6, -46.6, 0.6, 3.6, 34, 30);
  r.spot(-40, 4.5, 1.8, -40, 0, 1.8, 26, 40);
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
  r.armchair(-58.9, 1.1, 315);
  r.armchair(-59.3, -1.5, 250);
  r.pottedTree(-61.6, 5.4, 3, 83);
  r.pottedTree(-54.2, -7.6, 3, 97);
  r.pottedTree(-61.9, -7.8, 2.6, 101);
  for (const z of [-3.2, 3.2]) {
    r.box(0.07, 0.42, 0.13, m.bronze, -48.2, 1.9, z);
    r.wallLamp(-48.27, 2.1, z);
  }
  return r;
}

export interface BuiltRoom {
  room: Room;
  /** Route progress between which the room can be seen. */
  from: number;
  to: number;
}

export function buildRooms(m: Materials): BuiltRoom[] {
  return [
    { room: livingRoom(m), from: 0, to: 1.7 },
    { room: diningRoom(m), from: 0, to: 2.4 },
    { room: kitchen(m), from: 0.5, to: 3.05 },
    { room: gallery(m), from: 1.55, to: 4.15 },
    { room: archRoom(m), from: 2.7, to: 5.5 },
    { room: terrace(m), from: 2.7, to: 5.5 },
  ];
}

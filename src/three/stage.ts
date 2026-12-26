import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import {
  LOOKS,
  bake,
  createFlame,
  createMotesMaterial,
  createSign,
  mulberry,
  type AtmosphereMode,
  type Uniforms,
} from "./materials.ts";
import { poseAt } from "./route.ts";

const { degToRad, smoothstep, clamp } = THREE.MathUtils;
/** Film curve: AgX keeps bright lamps from burning out, the rest gives it depth again. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  `vec3 CustomToneMapping( vec3 color ) {
    vec3 c = pow( AgXToneMapping( color ), vec3( 1.32 ) ) * 1.1;
    return saturate( mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, 1.06 ) );
  }`
);
const FILES = "/house/";

type V3 = [number, number, number];

/** Header of house.bin, written by scripts/house/bake.mts. */
interface House {
  vertices: number;
  indices: number;
  lightRange: V3;
  frames: { min: V3; scale: number }[];
  parts: { room: number; surface: string; start: number; count: number; base: number; vertices: number }[];
  rooms: {
    from: number;
    to: number;
    min: V3;
    max: V3;
    fires: { at: V3; width: number; height: number }[];
    signs: { index: string; title: string; detail: string; at: V3; width: number; turn: number }[];
    photos: { index: number; at: V3; turn: number; width: number; height: number }[];
  }[];
}

/** Strength and tint of each baked light layer, per mood. */
interface Mood {
  exposure: number;
  lamps: number;
  sky: V3;
  fire: number;
  glow: number;
  bloom: number;
  motes: number;
}
const MOODS: Record<AtmosphereMode, Mood> = {
  dusk: { exposure: 1.4, lamps: 1, sky: [2.6, 2.6, 2.6], fire: 2, glow: 1, bloom: 0.12, motes: 0.3 },
  nocturne: { exposure: 1.6, lamps: 1.1, sky: [0.14, 0.2, 0.38], fire: 2.4, glow: 1, bloom: 0.14, motes: 0.5 },
  dawn: { exposure: 1.7, lamps: 0.6, sky: [9, 11, 12.4], fire: 1.4, glow: 0.7, bloom: 0.08, motes: 0.15 },
};

async function fetchImage(name: string, flip = true) {
  const response = await fetch(name);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), {
    imageOrientation: flip ? "flipY" : "none",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const map = new THREE.Texture(image);
  map.flipY = false; // already turned while decoding
  map.needsUpdate = true;
  return map;
}

async function fetchTile(name: string, metres: number, color: boolean) {
  const map = await fetchImage(`${FILES}${name}.avif`);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(32 / metres); // stored coordinates span 32 m
  map.anisotropy = 4;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

async function fetchSky(mode: AtmosphereMode) {
  const map = await fetchImage(`${FILES}sky-${mode}.avif`);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  // The dome's seam faces west and runs the other way round
  map.repeat.x = -1;
  map.offset.x = 0.75;
  return map;
}

async function fetchHouse() {
  const response = await fetch(`${FILES}house.bin`);
  if (!response.ok || !response.body) throw new Error(`house.bin: ${response.status}`);
  const data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size = new DataView(data).getUint32(0, true);
  const head: House = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
  let at = 4 + size;
  const take = <T>(Type: new (b: ArrayBuffer, o: number, n: number) => T, n: number, bytes: number) => {
    const part = new Type(data, at, n);
    at += n * bytes;
    return part;
  };
  return {
    head,
    index: take(Uint32Array, head.indices, 4),
    position: take(Uint16Array, head.vertices * 4, 2),
    normal: take(Int8Array, head.vertices * 4, 1),
    uv: take(Int16Array, head.vertices * 2, 2),
    light: take(Uint16Array, head.vertices * 2, 2),
  };
}

/** Warm dust drifting in the lit rooms. */
function createMotes(light: boolean) {
  const random = mulberry(404);
  const zones = [
    [0.5, 1.8, -6.4, 9.5, 2.8, 9.5, 48],
    [-12.5, 1.7, -8.2, 9.0, 2.4, 7.5, 34],
    [-13.0, 1.7, 2.4, 8.0, 2.4, 7.5, 32],
    [-43.0, 2.1, 0.4, 9.0, 3.2, 8.5, 42],
    [-57.0, 1.5, -0.4, 8.0, 2.4, 8.0, 38],
  ];
  const position: number[] = [];
  const seed: number[] = [];
  const scale: number[] = [];
  for (const [cx, cy, cz, sx, sy, sz, count] of zones)
    for (let i = 0; i < count / (light ? 2 : 1); i++) {
      position.push(cx + (random() - 0.5) * sx, cy + (random() - 0.5) * sy, cz + (random() - 0.5) * sz);
      seed.push(random());
      scale.push(0.6 + random() * 1.15);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  geometry.setAttribute("aScale", new THREE.Float32BufferAttribute(scale, 1));
  const points = new THREE.Points(geometry, createMotesMaterial());
  points.frustumCulled = false;
  return points;
}

export interface Stage {
  render(progress: number, time: number, lookX: number, lookY: number): void;
  setAtmosphere(mode: AtmosphereMode): void;
  /** Screen position of a point in the house, or null when it is out of view. */
  project(point: readonly [number, number, number]): [number, number] | null;
  resize(width: number, height: number): void;
  dispose(): void;
}

/** Rejects when the browser has no WebGL, or the baked house cannot be loaded. */
export async function createStage(
  canvas: HTMLCanvasElement,
  photos: string[],
  light: boolean,
  firstMood: AtmosphereMode,
  onChange: () => void
): Promise<Stage> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.CustomToneMapping;

  const names = [...new Set(Object.values(LOOKS).flatMap((l) => (l.texture ? [`${l.texture}|${l.metres}|color`, ...(l.relief ? [`${l.texture}-normal|${l.metres}|data`] : []), ...(l.gloss ? [`${l.texture}-rough|${l.metres}|data`] : [])] : [])))];
  const [house, [lamps, skyLight, fireLight, aim], firstSky, pictures, tiles] = await Promise.all([
    fetchHouse(),
    Promise.all(["light-0", "light-1", "light-2", "light-dir"].map((n) => fetchImage(`${FILES}${n}.avif`, false))),
    fetchSky(firstMood),
    Promise.all(photos.map((p) => fetchImage(p))),
    Promise.all(names.map(async (key) => {
      const [name, metres, kind] = key.split("|");
      return [key, await fetchTile(name, Number(metres), kind === "color")] as const;
    })),
  ]);
  const { head } = house;
  const tile = new Map(tiles);
  for (const map of [lamps, skyLight, fireLight, aim]) {
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x3c4b70);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.08, 220);
  camera.rotation.order = "YXZ";

  const skies: Partial<Record<AtmosphereMode, THREE.Texture>> = { [firstMood]: firstSky };
  // Same span as scripts/house/sky.mts: 48 degrees above the horizon, 22 below
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(150, 96, 24, 0, Math.PI * 2, degToRad(42), degToRad(70)),
    new THREE.MeshBasicMaterial({ map: firstSky, color: 0xd4d6e0, side: THREE.BackSide, depthWrite: false })
  );
  dome.renderOrder = 1; // after the walls, so only the glass openings are painted
  dome.frustumCulled = false;
  scene.add(dome);

  /* Rooms */
  const shared: Uniforms = {
    uLamps: { value: lamps },
    uSky: { value: skyLight },
    uFire: { value: fireLight },
    uAim: { value: aim },
    kLamps: { value: new THREE.Vector3() },
    kSky: { value: new THREE.Vector3() },
    kFire: { value: new THREE.Vector3() },
  };
  const glow = new THREE.MeshBasicMaterial();
  const glowSoft = new THREE.MeshBasicMaterial();
  const lens = new THREE.MeshBasicMaterial();
  const flame = createFlame();
  const attribute = (array: Uint16Array | Int8Array | Int16Array, size: number) => new THREE.BufferAttribute(array, size, true);
  const noReflections = new THREE.PMREMGenerator(renderer);
  const blank = noReflections.fromScene(new THREE.Scene(), 0, 0.1, 10, { size: 128 });
  noReflections.dispose();

  const rooms = head.rooms.map((spec, r) => {
    const group = new THREE.Group();
    const open = r === head.rooms.length - 1;
    const centre = [(spec.min[0] + spec.max[0]) / 2, 1.5, (spec.min[2] + spec.max[2]) / 2];
    const uniforms: Uniforms = {
      uBoxMin: { value: open ? new THREE.Vector3(-150, -0.1, -90) : new THREE.Vector3(spec.min[0] + 0.15, 0, spec.min[2] + 0.15) },
      uBoxMax: { value: open ? new THREE.Vector3(40, 60, 90) : new THREE.Vector3(spec.max[0] - 0.15, [4.1, 3.4, 3.4, 3.4, 4.5][r], spec.max[2] - 0.15) },
      uProbe: { value: new THREE.Vector3().fromArray(centre) },
    };
    const reflective: THREE.MeshStandardMaterial[] = [];
    const signs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
    const glass: THREE.Mesh[] = [];
    for (const part of head.parts) {
      if (part.room !== r) continue;
      const g = new THREE.BufferGeometry();
      const cut = <T extends Uint16Array | Int8Array | Int16Array>(a: T, n: number) => a.subarray(part.base * n, (part.base + part.vertices) * n) as T;
      g.setAttribute("position", attribute(cut(house.position, 4), 4));
      g.setAttribute("normal", attribute(cut(house.normal, 4), 4));
      g.setAttribute("uv", attribute(cut(house.uv, 2), 2));
      g.setAttribute("lmUv", attribute(cut(house.light, 2), 2));
      g.setIndex(new THREE.BufferAttribute(house.index.subarray(part.start, part.start + part.count), 1));
      const look = LOOKS[part.surface];
      let material: THREE.Material;
      if (look) {
        const map = (suffix: string, kind: string) => tile.get(`${look.texture}${suffix}|${look.metres}|${kind}`) ?? null;
        const m = new THREE.MeshStandardMaterial({
          color: look.color ?? 0xffffff,
          map: map("", "color"),
          normalMap: look.relief ? map("-normal", "data") : null,
          roughnessMap: look.gloss ? map("-rough", "data") : null,
          roughness: look.roughness,
          metalness: look.metalness ?? 0,
          envMap: blank.texture,
          envMapIntensity: look.reflect ?? 1,
          side: ["leaf", "linen"].includes(part.surface) ? THREE.DoubleSide : THREE.FrontSide,
        });
        if (look.relief) m.normalScale.setScalar(look.relief);
        reflective.push(m);
        material = bake(m, shared, uniforms);
      } else if (part.surface === "glass") {
        // Clear panes: only the reflection is drawn, on top of the view
        const m = new THREE.MeshStandardMaterial({
          color: 0x000000, roughness: 0.02, envMap: blank.texture, envMapIntensity: 0.8,
          transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        });
        reflective.push(m);
        material = bake(m, shared, uniforms, false);
      } else material = part.surface === "glowSoft" ? glowSoft : part.surface === "lens" ? lens : glow;
      const mesh = new THREE.Mesh(g, material);
      mesh.position.fromArray(head.frames[r].min);
      mesh.scale.setScalar(head.frames[r].scale);
      if (part.surface === "glass") glass.push(mesh);
      group.add(mesh);
    }
    for (const f of spec.fires)
      for (let i = 0; i < 3; i++) {
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(f.width, f.height), flame);
        sheet.position.set(f.at[0], f.at[1] + f.height / 2, f.at[2]);
        sheet.rotation.y = (i * Math.PI) / 3;
        group.add(sheet);
      }
    for (const s of spec.signs) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.width, (s.width * 440) / 1024), createSign(s.index, s.title, s.detail, onChange));
      mesh.position.fromArray(s.at);
      mesh.rotation.y = s.turn;
      mesh.renderOrder = 2;
      signs.push(mesh);
      group.add(mesh);
    }
    for (const p of spec.photos) {
      const map = pictures[p.index];
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.width, p.height), new THREE.MeshBasicMaterial({ map, color: 0xcfc8c0 }));
      mesh.position.fromArray(p.at);
      mesh.rotation.y = p.turn;
      group.add(mesh);
    }
    scene.add(group);
    return { spec, group, uniforms, reflective, signs, glass, probe: null as THREE.WebGLRenderTarget | null };
  });

  const motes = createMotes(light);
  scene.add(motes);

  /* Picture */
  const composer = new EffectComposer(
    renderer,
    // Packed 32-bit HDR: half the memory traffic of the usual 64-bit target
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples: light ? 2 : 4 })
  );
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.55, 1);
  // Glow is soft anyway, so a quarter of the pixels is plenty
  const fullSize = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => fullSize(w / 2, h / 2);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const maxRatio = Math.min(window.devicePixelRatio, 1.5);
  let ratio = maxRatio;
  let size = [1, 1];
  const applySize = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(size[0], size[1], false);
    composer.setPixelRatio(ratio);
    composer.setSize(size[0], size[1]);
    motes.material.uniforms.uPixelRatio.value = ratio;
  };

  /* Moods */
  let mode = firstMood;
  const now = { ...MOODS[mode], sky: [...MOODS[mode].sky] as V3 };
  const applyMood = (dt: number) => {
    const goal = MOODS[mode];
    const k = dt ? 1 - Math.exp(-dt * 4.5) : 1;
    for (const key of ["exposure", "lamps", "fire", "glow", "bloom", "motes"] as const) now[key] += (goal[key] - now[key]) * k;
    goal.sky.forEach((v, i) => (now.sky[i] += (v - now.sky[i]) * k));
  };
  const applyLight = (flicker: number) => {
    const [a, b, c] = head.lightRange;
    // White balance: a camera set for warm rooms, so lamps read as cream and dusk as blue
    shared.kLamps.value.set(0.92, 1.14, 1.62).multiplyScalar(a * now.lamps);
    shared.kSky.value.fromArray(now.sky).multiplyScalar(b);
    shared.kFire.value.setScalar(c * now.fire * flicker);
    renderer.toneMappingExposure = now.exposure;
    bloom.strength = now.bloom;
    motes.material.uniforms.uOpacity.value = now.motes;
    glow.color.setRGB(1, 0.72, 0.45).multiplyScalar(6 * now.glow);
    glowSoft.color.setRGB(1, 0.8, 0.6).multiplyScalar(3.4 * now.glow);
    lens.color.setRGB(1, 0.82, 0.62).multiplyScalar(5 * now.glow);
  };

  /** Photographs a room from its middle, so its own surfaces can mirror it. */
  const capture = (room: (typeof rooms)[number]) => {
    const shown = rooms.map((r) => r.group.visible);
    const i = rooms.indexOf(room);
    rooms.forEach((r, k) => (r.group.visible = Math.abs(k - i) <= 1));
    rooms.forEach((r) => r.glass.forEach((g) => (g.visible = false)));
    motes.visible = false;
    const at = room.uniforms.uProbe.value as THREE.Vector3;
    dome.position.copy(at);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const next = pmrem.fromScene(scene, 0, 0.05, 220, { size: light ? 128 : 256, position: at });
    pmrem.dispose();
    room.reflective.forEach((m) => (m.envMap = next.texture));
    room.probe?.dispose();
    room.probe = next;
    rooms.forEach((r, k) => {
      r.group.visible = shown[k];
      r.glass.forEach((g) => (g.visible = true));
    });
    motes.visible = true;
  };
  let stale: typeof rooms = [];
  let settle = 0;

  /* Trade a little sharpness for smoothness when a machine cannot keep up */
  let last = 0;
  let total = 0;
  let frames = 0;
  const watchSpeed = (time: number) => {
    const delta = time - last;
    last = time;
    if (delta <= 0 || delta > 0.12) return; // paused, hidden or a one-off hitch
    total += delta;
    if (++frames < 90) return;
    if (total / frames > 0.0195 && ratio > maxRatio * 0.65) {
      ratio = Math.max(maxRatio * 0.65, ratio * 0.88);
      applySize();
    }
    frames = total = 0;
  };

  const probe = new THREE.Vector3();
  let previous = 0;
  const pose = (progress: number, time: number, lookX: number, lookY: number) => {
    applyMood(time ? Math.min(0.1, Math.max(0.001, time - previous)) : 0);
    previous = time;
    applyLight(1 + Math.sin(time * 9.7) * 0.05 + Math.sin(time * 23.1) * 0.035 + Math.sin(time * 4.3) * 0.04);
    const p = poseAt(progress);
    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(degToRad(p.pitch - lookY * 1.85), degToRad(p.yaw - lookX * 3.4), 0);
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    motes.material.uniforms.uTime.value = time;
    flame.uniforms.time.value = time;
    rooms.forEach(({ group, spec, signs }) => {
      group.visible = progress >= spec.from && progress <= spec.to;
      signs.forEach((s) => (s.material.opacity = 1 - smoothstep(s.position.distanceTo(camera.position), 6, 7.8)));
    });
  };

  /* Do all the slow work before the curtain lifts, so nothing stutters later */
  applyMood(0);
  applyLight(1);
  camera.position.set(0, 1.6, 0);
  rooms.forEach((room) => capture(room));
  rooms.forEach(({ group }) => (group.visible = true));
  await renderer.compileAsync(scene, camera);
  for (const map of [...tile.values(), ...pictures]) renderer.initTexture(map);
  scene.traverse((o) => (o.frustumCulled = false));
  size = [canvas.clientWidth || 1280, canvas.clientHeight || 720];
  applySize();
  composer.render();
  scene.traverse((o) => (o.frustumCulled = o !== dome && o !== motes));

  // Time a few real frames now and pick the sharpest size this machine draws comfortably
  pose(0, 0, 0, 0);
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  const draw = () => {
    composer.render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // waits for the picture
  };
  draw();
  const began = performance.now();
  for (let i = 0; i < 5; i++) draw();
  const cost = (performance.now() - began) / 5;
  ratio = clamp(ratio * Math.sqrt(10 / cost), maxRatio * 0.65, maxRatio);

  return {
    render(progress, time, lookX, lookY) {
      if (time > 0) watchSpeed(time);
      if (settle > 0 && --settle === 0) stale = [...rooms];
      if (stale.length && settle === 0) capture(stale.shift()!);
      pose(progress, time, lookX, lookY);
      composer.render();
    },
    setAtmosphere(next) {
      if (next === mode) return;
      mode = next;
      const show = (map: THREE.Texture) => {
        if (mode !== next) return;
        dome.material.map = map;
        settle = 45; // mirror the new light once it has faded in
        onChange();
      };
      const ready = skies[next];
      if (ready) show(ready);
      else
        fetchSky(next).then((map) => {
          skies[next] = map;
          show(map);
        }, console.warn);
    },
    project(point) {
      probe.set(...point).project(camera);
      if (probe.z > 1 || Math.abs(probe.x) > 1 || Math.abs(probe.y) > 1) return null;
      return [((probe.x + 1) / 2) * size[0], ((1 - probe.y) / 2) * size[1]];
    },
    resize(width, height) {
      size = [width, height];
      camera.aspect = width / height;
      camera.fov = clamp(50 + (1.5 - camera.aspect) * 24, 50, 72);
      if (camera.aspect < 0.8) camera.setViewOffset(width, height, 0, height * 0.13, width, height);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      applySize();
    },
    dispose() {
      const textures = new Set<THREE.Texture>([lamps, skyLight, fireLight, aim, ...tile.values(), ...pictures, ...Object.values(skies)]);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        const m = o.material as THREE.Material & { map?: THREE.Texture | null };
        if (m.map) textures.add(m.map);
        m.dispose();
      });
      textures.forEach((t) => {
        t.dispose();
        if (t.image instanceof ImageBitmap) t.image.close();
      });
      rooms.forEach((r) => r.probe?.dispose());
      blank.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}

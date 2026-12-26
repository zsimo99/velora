import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { LightSpec } from "./kit.ts";
import { createDusk, createMaterials } from "./materials.ts";
import { buildRooms } from "./rooms.ts";
import { poseAt } from "./route.ts";

const { degToRad, smoothstep, clamp } = THREE.MathUtils;

/** Warm strip above, dusk window to the side: what polished surfaces reflect. */
function createReflections(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const panel = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, power: number) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  panel(20, 9, 20, 0, 2, 0, 0x2a221c, 0.5);
  panel(9, 0.2, 0.5, -3, 5, 2, 0xffa860, 16);
  panel(0.5, 0.2, 9, 5, 5, -2, 0xffa860, 12);
  panel(12, 4, 0.2, 0, 2, -9.5, 0x9c86a0, 1.8);
  panel(0.2, 4, 10, -9.5, 2, -3, 0xc48a78, 1.6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(scene, 0.03).texture;
  pmrem.dispose();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  return map;
}

/**
 * A fixed set of real lights that follows the visitor, taking over the nearest
 * lamps as rooms come and go. The light count never changes, so nothing recompiles
 * mid-walk, and a lamp is always faded to zero before its light is reused.
 */
class LightPool<L extends THREE.PointLight | THREE.SpotLight> {
  private slots: (LightSpec | null)[];

  constructor(private lights: L[], private specs: LightSpec[], private place: (light: L, spec: LightSpec) => void) {
    this.slots = lights.map(() => null);
  }

  /** Returns true when a light moved to another lamp. */
  update(focus: THREE.Vector3, flicker: number) {
    const ranked = this.specs
      .map((spec) => ({ spec, distance: spec.position.distanceTo(focus) }))
      .sort((a, b) => a.distance - b.distance);
    const count = this.lights.length;
    const cutoff = ranked[count]?.distance ?? Infinity;
    const wanted = ranked.slice(0, count);
    let moved = false;
    this.slots.forEach((spec, i) => {
      if (spec && !wanted.some((w) => w.spec === spec)) this.slots[i] = null;
    });
    for (const { spec, distance } of wanted) {
      let i = this.slots.indexOf(spec);
      if (i < 0) {
        i = this.slots.indexOf(null);
        this.slots[i] = spec;
        this.place(this.lights[i], spec);
        moved = true;
      }
      const isFire = spec.color === 0xff7a30;
      this.lights[i].intensity = spec.intensity * (1 - smoothstep(distance / cutoff, 0.8, 1)) * (isFire ? flicker : 1);
    }
    return moved;
  }
}

export interface Stage {
  render(progress: number, time: number, lookX: number, lookY: number): void;
  /** Screen position of a point in the house, or null when it is out of view. */
  project(point: readonly [number, number, number]): [number, number] | null;
  resize(width: number, height: number): void;
  compile(): Promise<void>;
  dispose(): void;
}

/** Throws when the browser has no WebGL. */
export function createStage(canvas: HTMLCanvasElement, photos: string[], light: boolean, onPhoto: () => void): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the house is still: redraw only when a lamp moves

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2436); // the top of the dusk sky
  scene.environment = createReflections(renderer);
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 220);
  camera.rotation.order = "YXZ";

  const materials = createMaterials();
  const rooms = buildRooms(materials, photos, onPhoto);
  rooms.forEach(({ room }) => scene.add(room.group));

  const dusk = new THREE.Mesh(
    new THREE.CylinderGeometry(100, 100, 110, 72, 1, true),
    new THREE.MeshBasicMaterial({ map: createDusk(), side: THREE.BackSide, depthWrite: false })
  );
  dusk.renderOrder = -1;
  scene.add(dusk);
  scene.add(new THREE.HemisphereLight(0xa39aa4, 0x7a6450, 1.1));

  const specs = rooms.flatMap(({ room }) => room.lights);
  const points = Array.from({ length: light ? 5 : 8 }, () => new THREE.PointLight());
  const spots = Array.from({ length: light ? 1 : 2 }, () => {
    const spot = new THREE.SpotLight();
    spot.penumbra = 0.9;
    spot.castShadow = !light;
    spot.shadow.mapSize.setScalar(2048);
    spot.shadow.radius = 5;
    spot.shadow.bias = -0.0004;
    spot.shadow.normalBias = 0.03;
    spot.shadow.camera.near = 0.2;
    return spot;
  });
  points.forEach((p) => scene.add(p));
  spots.forEach((s) => scene.add(s, s.target));
  const pointPool = new LightPool(points, specs.filter((s) => !s.target), (l, s) => {
    l.position.copy(s.position);
    l.color.set(s.color);
    l.distance = s.range;
  });
  const spotPool = new LightPool(spots, specs.filter((s) => s.target), (l, s) => {
    l.position.copy(s.position);
    l.target.position.copy(s.target!);
    l.color.set(s.color);
    l.distance = s.range;
    l.angle = s.angle!;
  });

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: light ? 2 : 4 })
  );
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.6, 1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const maxRatio = Math.min(window.devicePixelRatio, light ? 1.5 : 1.75);
  let ratio = maxRatio;
  let size = [1, 1];
  const applySize = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(size[0], size[1], false);
    composer.setPixelRatio(ratio);
    composer.setSize(size[0], size[1]);
  };

  // Drop resolution on slower machines so the walk stays smooth
  let last = 0;
  let slow = 0;
  let frames = 0;
  const watchSpeed = (time: number) => {
    const delta = time - last;
    last = time;
    if (delta <= 0 || delta > 0.5) return;
    frames++;
    if (delta > 1 / 38) slow++;
    if (frames < 50) return;
    if (slow > 25 && ratio > 0.6) {
      ratio = Math.max(0.6, ratio * 0.8);
      applySize();
    }
    frames = slow = 0;
  };

  const focus = new THREE.Vector3();
  const probe = new THREE.Vector3();
  let shown = "";

  const pose = (progress: number, time: number, lookX: number, lookY: number) => {
    const p = poseAt(progress);
    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(degToRad(p.pitch - lookY * 1.4), degToRad(p.yaw - lookX * 2.4), 0);
    camera.updateMatrixWorld();
    dusk.position.set(p.x, 1.6 + 6, p.z);

    let visible = "";
    rooms.forEach(({ room, from, to }) => {
      room.group.visible = progress >= from && progress <= to;
      visible += room.group.visible ? "1" : "0";
      room.flames.forEach((f) => (f.uniforms.time.value = time));
      room.signs.forEach((s) => (s.material.opacity = 1 - smoothstep(s.position.distanceTo(camera.position), 6, 7.8)));
    });
    camera.getWorldDirection(focus).multiplyScalar(4).add(camera.position);
    const flicker = 1 + Math.sin(time * 9.7) * 0.07 + Math.sin(time * 23.1) * 0.05;
    pointPool.update(focus, flicker);
    if (spotPool.update(focus, 1) || visible !== shown) renderer.shadowMap.needsUpdate = true;
    shown = visible;
  };

  return {
    render(progress, time, lookX, lookY) {
      if (time > 0) watchSpeed(time);
      pose(progress, time, lookX, lookY);
      composer.render();
    },
    project(point) {
      probe.set(...point).project(camera);
      if (probe.z > 1 || Math.abs(probe.x) > 1 || Math.abs(probe.y) > 1) return null;
      return [((probe.x + 1) / 2) * size[0], ((1 - probe.y) / 2) * size[1]];
    },
    resize(width, height) {
      size = [width, height];
      camera.aspect = width / height;
      // Portrait screens need a taller view to keep the furniture in frame
      camera.fov = clamp(50 + (1.5 - camera.aspect) * 24, 50, 72);
      // ...and the room raised, leaving the floor free for text
      if (camera.aspect < 0.8) camera.setViewOffset(width, height, 0, height * 0.13, width, height);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      applySize();
    },
    async compile() {
      pose(0, 0, 0, 0);
      rooms.forEach(({ room }) => (room.group.visible = true));
      await renderer.compileAsync(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as (THREE.Material & { map?: THREE.Texture | null })[]) {
          m.map?.dispose();
          m.dispose();
        }
      });
      Object.values(materials).forEach((m) => {
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
        m.dispose();
      });
      scene.environment?.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}

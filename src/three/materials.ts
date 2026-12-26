import * as THREE from "three";

/** Tileable fractal noise in 0..1, drawn at `size` px with separate x/y frequency. */
function noise(size: number, fx: number, fy: number, octaves: number, seed: number) {
  const out = new Float32Array(size * size);
  let amp = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const nx = fx << o;
    const ny = fy << o;
    const random = mulberry(seed + o * 101);
    const grid = Float32Array.from({ length: nx * ny }, random);
    for (let y = 0; y < size; y++) {
      const v = (y / size) * ny;
      const y0 = Math.floor(v);
      const ty = (v - y0) * (v - y0) * (3 - 2 * (v - y0));
      const r0 = (y0 % ny) * nx;
      const r1 = ((y0 + 1) % ny) * nx;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * nx;
        const x0 = Math.floor(u);
        const tx = (u - x0) * (u - x0) * (3 - 2 * (u - x0));
        const a = x0 % nx;
        const b = (x0 + 1) % nx;
        const top = grid[r0 + a] + (grid[r0 + b] - grid[r0 + a]) * tx;
        const bottom = grid[r1 + a] + (grid[r1 + b] - grid[r1 + a]) * tx;
        out[y * size + x] += (top + (bottom - top) * ty) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** Seeded random, so the house looks the same on every visit. */
export function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Shade = (n: number, x: number, y: number) => [number, number, number];

function texture(size: number, values: Float32Array, metres: number, shade: Shade, srgb = true) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < values.length; i++) {
    const [r, g, b] = shade(values[i], i % size, Math.floor(i / size));
    image.data.set([r, g, b, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(1 / metres);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const mix = (a: number[], b: number[], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Soft white blob or strip, used for light washes and contact shadows. */
function gradient(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createMaterials() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

  const mottled = noise(512, 4, 4, 6, 7);
  const grain = noise(512, 48, 2, 4, 21);
  const strata = noise(512, 2, 28, 5, 33);
  const fine = noise(256, 64, 64, 2, 55);
  const veins = noise(512, 3, 3, 6, 91);

  const plasterMap = texture(512, mottled, 4, (n) => mix([96, 88, 80], [190, 178, 164], n * 1.3 - 0.15));
  const roughMap = texture(512, mottled, 3, (n) => mix([110, 110, 110], [255, 255, 255], n), false);
  // Large-format stone floor: one 1.5 m slab per tile with a thin joint
  const floorMap = texture(512, mottled, 1.5, (n, x, y) =>
    x < 2 || y < 2 ? [46, 42, 38] : mix([92, 85, 78], [158, 147, 135], n * 1.2 - 0.1)
  );
  const woodMap = texture(512, grain, 1.4, (n) => mix([62, 44, 31], [140, 104, 76], n * 1.5 - 0.25));
  const travertineMap = texture(512, strata, 2, (n) => mix([164, 152, 136], [206, 195, 178], n * 1.4 - 0.2));
  const marbleMap = texture(512, veins, 2.4, (n) => {
    const vein = Math.pow(1 - Math.min(1, Math.abs(n - 0.5) * 16), 4);
    return mix(mix([34, 26, 21], [74, 58, 47], n), [176, 152, 128], vein * 0.42);
  });
  const boucleMap = texture(256, fine, 0.22, (n) => mix([60, 60, 60], [255, 255, 255], n), false);
  const rugMap = texture(256, fine, 0.6, (n) => mix([74, 65, 57], [150, 134, 118], n));

  const wash = gradient((ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.5)");
    g.addColorStop(0.5, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const blob = gradient((ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.55, "rgba(255,255,255,0.6)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

  return {
    plaster: std({ map: plasterMap, color: 0xb5aba0, roughness: 0.92, bumpMap: plasterMap, bumpScale: 0.6 }),
    ceiling: std({ map: plasterMap, color: 0x7d746b, roughness: 0.95 }),
    floor: std({ map: floorMap, color: 0x8b8279, roughnessMap: roughMap, roughness: 0.55, metalness: 0.05, envMapIntensity: 1.6 }),
    deck: std({ map: floorMap, color: 0x8b8279, roughness: 0.75 }),
    walnut: std({ map: woodMap, color: 0xc9b3a2, roughness: 0.55 }),
    travertine: std({ map: travertineMap, color: 0xe6dccf, roughness: 0.6 }),
    marble: std({ map: marbleMap, roughness: 0.4, envMapIntensity: 1.5 }),
    boucle: std({ color: 0xcfc2b1, roughness: 1, bumpMap: boucleMap, bumpScale: 1.1 }),
    boucleDark: std({ color: 0x7d7065, roughness: 1, bumpMap: boucleMap, bumpScale: 1 }),
    rug: std({ map: rugMap, roughness: 1, bumpMap: boucleMap, bumpScale: 3 }),
    black: std({ color: 0x15130f, roughness: 0.42, metalness: 0.6 }),
    bronze: std({ color: 0x8c6a47, roughness: 0.35, metalness: 0.95 }),
    ceramic: std({ color: 0x6b5545, roughness: 0.7 }),
    ceramicPale: std({ color: 0xcdbfae, roughness: 0.75 }),
    leaf: std({ color: 0x5b6640, roughness: 0.75, side: THREE.DoubleSide }),
    bark: std({ color: 0x4d3d2f, roughness: 1 }),
    water: std({ color: 0x0b0d10, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.4 }),
    glass: new THREE.MeshBasicMaterial({ color: 0x8a90a8, transparent: true, opacity: 0.05, depthWrite: false }),
    /** Visible light strips. Above 1.0 so the bloom pass picks them up. */
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.56, 0.25).multiplyScalar(2) }),
    glowSoft: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.42).multiplyScalar(1.3) }),
    wash: new THREE.MeshBasicMaterial({ map: wash, color: 0xb87a48, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    pool: new THREE.MeshBasicMaterial({ map: blob, color: 0xb87a48, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
    shade: new THREE.MeshBasicMaterial({ map: blob, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;

/** Dusk panorama: warm horizon, layered mountains and town lights in the valley. */
export function createDusk() {
  const w = 4096;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, "#1b2436");
  sky.addColorStop(0.35, "#3b4560");
  sky.addColorStop(0.62, "#80708a");
  sky.addColorStop(0.82, "#d08e74");
  sky.addColorStop(1, "#f0b27a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const random = mulberry(12);
  // Long thin clouds, drawn twice so the seam is invisible
  for (let i = 0; i < 46; i++) {
    const x = random() * w;
    const y = h * (0.16 + random() * 0.36);
    const rx = 160 + random() * 420;
    ctx.fillStyle = `rgba(${230 + random() * 25},${140 + random() * 40},${120 + random() * 30},${0.03 + random() * 0.06})`;
    for (const shift of [-w, 0, w]) {
      ctx.beginPath();
      ctx.ellipse(x + shift, y, rx, 4 + random() * 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const ranges = [
    { base: 0.53, height: 0.13, color: "#6d6478", seed: 3, waves: 5 },
    { base: 0.565, height: 0.11, color: "#4a485c", seed: 8, waves: 7 },
    { base: 0.605, height: 0.08, color: "#2d2f3f", seed: 15, waves: 9 },
    { base: 0.66, height: 0.06, color: "#181a22", seed: 27, waves: 12 },
  ];
  for (const r of ranges) {
    const pick = mulberry(r.seed);
    // Whole-number waves close the loop around the horizon
    const parts = Array.from({ length: 9 }, (_, k) => ({
      f: Math.round(r.waves * Math.pow(1.7, k)),
      p: pick() * Math.PI * 2,
      a: Math.pow(0.58, k),
    }));
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) {
      const n = parts.reduce((sum, q) => sum + q.a * (1 - Math.abs(Math.sin((x / w) * Math.PI * q.f + q.p))), 0);
      ctx.lineTo(x, h * (r.base - r.height * (n / 2.2 - 0.35)));
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }
  const valley = ctx.createLinearGradient(0, h * 0.64, 0, h);
  valley.addColorStop(0, "rgba(16,17,22,0)");
  valley.addColorStop(0.25, "#101116");
  valley.addColorStop(1, "#07070a");
  ctx.fillStyle = valley;
  ctx.fillRect(0, h * 0.64, w, h * 0.36);
  for (let i = 0; i < 1500; i++) {
    const y = h * (0.612 + Math.pow(random(), 1.8) * 0.13);
    const cluster = 0.5 + 0.5 * Math.sin((i % 9) * 1.7);
    const x = (((i % 9) / 9) * w + (random() - 0.5) * w * 0.16 * (1 + cluster) + w) % w;
    ctx.fillStyle = `rgba(255,${180 + random() * 50},${100 + random() * 60},${0.25 + random() * 0.7})`;
    ctx.fillRect(x, y, 1 + random() * 1.6, 1 + random() * 1.4);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** One flame sheet: rising noise shaped into a tongue of fire. */
export function createFlame() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vSeed;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vSeed = modelMatrix[3].x*7. + modelMatrix[3].z*3. + modelMatrix[0].x*5.;
      gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time; varying vec2 vUv; varying float vSeed;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p = vUv; float y = p.y;
        float t = time*1.5 + vSeed;
        p.x += (n(vec2(p.x*3., y*3.-t*1.4))-.5)*.32*y;
        float tongues = n(vec2(p.x*6.+vSeed, y*1.6-t)) * .65 + n(vec2(p.x*13., y*4.-t*2.))*.35;
        float side = smoothstep(0.,.28,p.x)*smoothstep(1.,.72,p.x);
        float f = smoothstep(0.,.5, side*(tongues+.45) - y*.95);
        vec3 c = mix(vec3(1.,.16,.02), vec3(1.,.62,.2), smoothstep(.2,.9,f));
        gl_FragColor = vec4(c*0.95*f, f);
      }`,
  });
}

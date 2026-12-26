import * as THREE from "three";

export type AtmosphereMode = "dusk" | "nocturne" | "dawn";

/** How each baked surface looks up close. Textures come from `npm run textures`. */
interface Look {
  /** Texture name in public/house, and its tile size in metres. */
  texture?: string;
  metres?: number;
  relief?: number;
  gloss?: boolean;
  color?: number;
  roughness: number;
  metalness?: number;
  reflect?: number;
}
export const LOOKS: Record<string, Look> = {
  plaster: { texture: "plaster", metres: 3, relief: 0.6, roughness: 0.8, reflect: 0.6 },
  ceiling: { texture: "plaster", metres: 3, color: 0xe6e0da, roughness: 0.9, reflect: 0.5 },
  floor: { texture: "floor", metres: 2.4, relief: 0.8, gloss: true, roughness: 1 },
  deck: { texture: "floor", metres: 2.4, relief: 1.2, roughness: 0.62 },
  walnut: { texture: "walnut", metres: 1.2, relief: 1, gloss: true, roughness: 1 },
  travertine: { texture: "travertine", metres: 1.6, relief: 1, gloss: true, roughness: 1 },
  marble: { texture: "marble", metres: 1.8, roughness: 0.13 },
  boucle: { texture: "boucle", metres: 0.42, relief: 1.1, roughness: 1, reflect: 0.35 },
  boucleDark: { texture: "boucle", metres: 0.42, relief: 1.1, color: 0xa48f7d, roughness: 1, reflect: 0.35 },
  linen: { texture: "linen", metres: 0.3, relief: 1, roughness: 0.95, reflect: 0.4 },
  rug: { texture: "rug", metres: 0.8, relief: 1.2, roughness: 1, reflect: 0.3 },
  black: { color: 0x1b1815, roughness: 0.42, metalness: 0.35 },
  bronze: { color: 0x9d8a74, roughness: 0.32, metalness: 1 },
  ceramic: { color: 0x6f5543, roughness: 0.5 },
  ceramicPale: { color: 0xccbfae, roughness: 0.55 },
  leaf: { texture: "leaf", metres: 1, roughness: 0.5, reflect: 0.7 },
  bark: { color: 0x5b4736, roughness: 0.95, reflect: 0.4 },
  water: { color: 0x07090b, roughness: 0.04 },
};

export type Uniforms = Record<string, THREE.IUniform>;

/**
 * Teaches a standard material to take its light from the baked maps instead of from
 * live lamps, and to reflect the room it stands in at the right place.
 */
export function bake(material: THREE.MeshStandardMaterial, house: Uniforms, room: Uniforms, lit = true) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, house, room);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 lmUv;\nvarying vec2 vLm;\nvarying vec3 vAt;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvLm = lmUv;\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vLm;
        varying vec3 vAt;
        uniform sampler2D uLamps, uSky, uFire, uAim;
        uniform vec3 kLamps, kSky, kFire, uBoxMin, uBoxMax, uProbe;
        vec3 cube(vec3 c) { return c * c * c; }
        // Bend a reflection so it meets the walls of this room, not infinity
        vec3 inRoom(vec3 r) {
          vec3 a = (uBoxMax - vAt) / r;
          vec3 b = (uBoxMin - vAt) / r;
          vec3 m = max(a, b);
          return vAt + r * max(0.01, min(min(m.x, m.y), m.z)) - uProbe;
        }`
      )
      .replace(
        "#include <envmap_physical_pars_fragment>",
        THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
          "vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec,",
          "reflectVec = normalize(inRoom(reflectVec));\n vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec,"
        )
      )
      .replace(
        "#include <lights_fragment_maps>",
        lit
          ? `vec3 baked = cube(texture2D(uLamps, vLm).rgb) * kLamps + cube(texture2D(uSky, vLm).rgb) * kSky + cube(texture2D(uFire, vLm).rgb) * kFire;
             vec3 aim = texture2D(uAim, vLm).rgb * 2.0 - 1.0;
             float spread = 1.25 - length(aim);
             float fine = dot(inverseTransformDirection(geometryNormal, viewMatrix), aim);
             float flatly = dot(inverseTransformDirection(normalize(vNormal) * faceDirection, viewMatrix), aim);
             irradiance += baked * clamp((spread + fine) / max(0.2, spread + flatly), 0.25, 2.2);
             float open = clamp(dot(baked, vec3(0.6)) + 0.2, 0.0, 1.0);
             radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * open;`
          : "radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);"
      );
  };
  material.customProgramCacheKey = () => `baked-${lit}`;
  return material;
}

/** Wall lettering, drawn in the site's own fonts once they have loaded. */
export function createSign(index: string, title: string, detail: string, onReady: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 440;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const styles = getComputedStyle(document.documentElement);
  const large = `400 186px ${styles.getPropertyValue("--font-display").trim() || "Georgia, serif"}`;
  const small = `400 34px ${styles.getPropertyValue("--font-mono").trim() || "monospace"}`;
  const draw = () => {
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, 1024, 440);
    ctx.fillStyle = "rgba(223, 195, 157, 0.9)";
    ctx.font = small;
    ctx.fillText(index, 12, 74);
    ctx.fillStyle = "rgba(223, 195, 157, 0.48)";
    ctx.fillRect(88, 61, 180, 2);
    ctx.fillStyle = "#f6f1ea";
    ctx.font = large;
    const fit = Math.min(1, 988 / Math.max(1, ctx.measureText(title).width));
    ctx.save();
    ctx.scale(fit, fit);
    ctx.fillText(title, 8, 266 / fit);
    ctx.restore();
    ctx.fillStyle = "rgba(231, 218, 200, 0.78)";
    ctx.font = small;
    ctx.fillText(detail.toUpperCase().split("").join(" "), 14, 354);
    map.needsUpdate = true;
    onReady();
  };
  Promise.all([document.fonts.load(large), document.fonts.load(small)]).then(draw, draw);
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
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

/** Subtle floating light motes & warm hearth embers suspended in the house air. */
export function createMotesMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.42 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      attribute float aSeed;
      attribute float aScale;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * 0.24 + aSeed * 6.2831;
        p.x += sin(t * 0.8 + aSeed * 11.0) * 0.18;
        p.y += mod(uTime * (0.045 + aSeed * 0.035) + aSeed * 3.0, 2.8) - 1.4;
        p.z += cos(t * 0.7 + aSeed * 7.0) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(1.2, -mv.z);
        gl_PointSize = clamp((16.0 * aScale * uPixelRatio) / dist, 1.5, 9.0);
        vAlpha = smoothstep(18.0, 4.5, dist) * (0.45 + 0.55 * sin(t * 1.7 + aSeed * 19.0));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float soft = smoothstep(0.5, 0.04, d);
        vec3 warm = mix(vec3(0.96, 0.72, 0.42), vec3(1.0, 0.91, 0.78), soft);
        gl_FragColor = vec4(warm, soft * soft * vAlpha * uOpacity);
      }
    `,
  });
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

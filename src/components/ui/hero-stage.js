import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createTrophy, makeEnvironment } from "./trophy-sculpture";

/**
 * The hero's full-bleed stage, in the style of a procedural metal shader: glossy black metal ribbons
 * fold and twist down both sides of the page, lit by a light that follows the pointer, with a pink to
 * violet glow (the EF Hult Prize logo's colours) along their edges.
 *
 * - On load the ribbons sweep in from the edges and the glow comes up (INTRO seconds).
 *   introDone() then says the page can bring in the heading; skip() ends the intro at once.
 * - The pointer bends the ribbons a little and moves the light across them.
 * - Scrolling down the hero pushes the ribbons outwards, curls them and dims them.
 *
 * The trophy is drawn over `figure` (a box in the page), so the liquid lettering still flows from it.
 * render(t, form) works as createTrophy's update and returns how far the trophy has formed.
 */

const INTRO = 2.6;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const easeBack = (x) => {
  const t = clamp01(x);
  return t === 0 ? 0 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
};

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.99999, 1.0); // behind everything
}`;

const fragmentShader = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uIntro, uScroll, uAspect;
uniform vec2 uPointer, uLight;
uniform vec3 uPink, uViolet, uBg;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

// A fake studio for the metal to reflect: dark, with a soft box above, a strip light and coloured bounce.
vec3 studio(vec3 r, float side) {
  vec3 c = vec3(0.004);
  c += vec3(1.0) * smoothstep(0.55, 0.95, r.y) * 0.55;                        // soft box overhead
  c += vec3(1.0) * exp(-pow((r.x * side - 0.62) / 0.06, 2.0)) * 0.95;          // tall strip light
  c += mix(uViolet, uPink, 0.5 + 0.5 * r.y) * smoothstep(0.2, 0.9, -r.x * side) * 0.16; // glow bounce
  c += uPink * smoothstep(0.3, 0.95, -r.y) * 0.1;                            // warm floor bounce
  return c;
}

// One metal ribbon: a band that winds down the page along x = curve(y), twisting as it goes.
// Returns colour (rgb) and coverage (a), and adds its glow into 'glow'.
vec4 ribbon(vec2 p, float side, float inset, float amp, float freq, float phase, float width, float twist,
            float bright, inout vec3 glow) {
  float t = uTime * 0.32;
  float y = p.y;
  float scroll = uScroll;
  float a1 = y * freq + phase + t, a2 = y * 2.6 - t * 1.4 + phase * 2.1;
  float wave = amp * sin(a1) + 0.09 * sin(a2) + scroll * 0.35 * y * y;
  float dWave = amp * freq * cos(a1) + 0.09 * 2.6 * cos(a2) + scroll * 0.7 * y;
  float cx = side * (uAspect - inset + wave);
  float slope = side * dWave;
  // the pointer pulls the ribbons a little towards it
  float pull = exp(-pow((y - uPointer.y) / 0.9, 2.0));
  cx += (uPointer.x * uAspect - cx) * 0.06 * pull;
  // in from beyond the edge on load; out again as the page scrolls
  cx += side * ((1.0 - uIntro) * (width * 2.6 + 0.6) + scroll * 0.55);

  float d = (p.x - cx) / sqrt(1.0 + slope * slope);     // distance across the ribbon
  float turn = y * twist + uTime * 0.38 + phase * 1.7;
  float tw = sin(turn); // twist: the ribbon turns face-on and edge-on
  float hw = width * (0.26 + 0.74 * sqrt(tw * tw + 0.035));
  float w = d / hw;
  float aa = fwidth(w) * 1.2;
  float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(w));

  // glow around the ribbon, strongest on its inner edge
  float inner = step(0.0, -d * side);
  float halo = exp(-max(abs(d) - hw, 0.0) / (0.09 + 0.08 * inner)) * (0.35 + 0.65 * inner);
  glow += mix(uViolet, uPink, 0.5 + 0.5 * sin(y * 1.4 + phase + uTime * 0.25)) * halo * 0.055 * bright;

  if (cover <= 0.0) return vec4(0.0);

  // The surface: a rounded band whose face tilts with the twist.
  float across = clamp(w, -1.0, 1.0);
  float faceTilt = cos(turn) * 0.9;
  vec2 perp = normalize(vec2(1.0, -slope));
  vec3 n = normalize(vec3(perp * (across * 0.95 + faceTilt), sqrt(max(0.0, 1.0 - across * across)) + 0.15));
  n.y += cos(turn) * 0.25;
  n = normalize(n);

  vec3 view = vec3(0.0, 0.0, 1.0);
  vec3 r = reflect(-view, n);
  vec3 col = vec3(0.006, 0.005, 0.008);                     // black metal
  col += studio(r, side) * (0.55 + 0.45 * abs(tw)) * bright;

  // a light that follows the pointer
  vec3 l = normalize(vec3(uLight * vec2(uAspect, 1.0) - p, 0.9));
  float spec = pow(max(dot(reflect(-l, n), view), 0.0), 60.0);
  col += vec3(1.0, 0.96, 1.0) * spec * 1.4 * bright;
  // a long streak running along the ribbon
  float streak = exp(-pow((across * tw - 0.38 * abs(tw) - 0.18 * sin(uTime * 0.5 + y * 1.3 + phase)) / 0.07, 2.0));
  col += vec3(1.0) * streak * 0.32 * abs(tw) * bright;
  // coloured light catching the edges
  float rim = pow(1.0 - n.z, 3.0);
  col += mix(uPink, uViolet, 0.5 + 0.5 * across) * rim * 0.75 * bright;
  // darker where it turns away
  col *= 0.6 + 0.4 * smoothstep(-1.0, 0.4, n.z);
  return vec4(col, cover);
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  p.x *= uAspect;
  float fade = (1.0 - uScroll * 0.65);
  float on = smoothstep(0.0, 1.0, uIntro);

  // the room: near black, a faint violet light behind the middle, darker corners
  vec3 col = uBg;
  col += uViolet * 0.018 * exp(-dot(p * vec2(0.6, 1.0), p * vec2(0.6, 1.0)) * 0.9) * on;
  col += uPink * 0.012 * exp(-pow(p.y + 0.9, 2.0) * 3.0) * on;

  vec3 glow = vec3(0.0);
  float b = fade * on;
  // back ribbons first (thin, dimmer), then the big front ones
  vec4 r1 = ribbon(p, -1.0, 0.16, 0.12, 1.10, 2.4, 0.05, 2.3, 0.55 * b, glow);
  vec4 r2 = ribbon(p,  1.0, 0.22, 0.12, 1.25, 4.1, 0.05, 2.1, 0.55 * b, glow);
  vec4 r3 = ribbon(p, -1.0, -0.06, 0.15, 0.85, 0.3, 0.24, 1.35, 1.0 * b, glow);
  vec4 r4 = ribbon(p,  1.0, -0.08, 0.16, 0.80, 1.9, 0.27, 1.20, 1.0 * b, glow);

  col += glow * on;
  col = mix(col, r1.rgb, r1.a);
  col = mix(col, r2.rgb, r2.a);
  col = mix(col, r3.rgb, r3.a);
  col = mix(col, r4.rgb, r4.a);

  // vignette and a little film grain
  float v = smoothstep(1.9, 0.4, length(p * vec2(0.55 / max(uAspect, 0.6), 0.75)));
  col *= 0.55 + 0.45 * v;
  col += (hash(vUv * 900.0 + fract(uTime)) - 0.5) * 0.006;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

function buildBackdrop() {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uScroll: { value: 0 },
      uAspect: { value: 1 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uLight: { value: new THREE.Vector2(0.4, 0.5) },
      uPink: { value: new THREE.Color("#ff3399") },
      uViolet: { value: new THREE.Color("#7a3cff") },
      uBg: { value: new THREE.Color("#05050a") },
    },
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms: material.uniforms, dispose: () => (mesh.geometry.dispose(), material.dispose()) };
}

export function createStage(canvas, figure, quality = "high") {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  const env = makeEnvironment(renderer);
  const trophy = createTrophy(quality);

  const scene = new THREE.Scene();
  scene.environment = env;
  const backdrop = buildBackdrop();
  scene.add(backdrop.mesh, trophy.stand, ...trophy.lights);

  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  const target = new THREE.Vector3(0, -0.08, 0);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.88)); // the glow on the metal's edges
  composer.addPass(new OutputPass());

  // The pointer, smoothed: it bends the ribbons, moves their light and leans the trophy.
  const pointer = { x: 0.35, y: 0.45 },
    lean = { x: 0.35, y: 0.45 };
  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  let start = null,
    done = false,
    scroll = 0;

  function resize() {
    const box = canvas.getBoundingClientRect();
    const fig = figure.getBoundingClientRect();
    const width = Math.max(1, Math.round(box.width)),
      height = Math.max(1, Math.round(box.height));
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    backdrop.uniforms.uAspect.value = width / height;
    // Keep the trophy the size of `figure` and centred on it: the framing it had on its own canvas.
    const scale = Math.max(1, fig.width) / 4.13;
    camera.fov = (2 * Math.atan(height / scale / 2 / 8.83) * 180) / Math.PI;
    camera.aspect = width / height;
    const cx = fig.left + fig.width / 2 - box.left,
      cy = fig.top + fig.height / 2 - box.top;
    camera.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height);
    camera.updateProjectionMatrix();
  }

  return {
    resize,
    introDone: () => done,
    skip() {
      if (start !== null) start = performance.now() / 1000 - INTRO;
    },
    render(t, form) {
      const now = performance.now() / 1000;
      if (start === null) start = now;
      const elapsed = now - start;
      if (!done && elapsed >= INTRO) done = true;

      lean.x += (pointer.x - lean.x) * 0.06;
      lean.y += (pointer.y - lean.y) * 0.06;
      const box = canvas.getBoundingClientRect();
      const target01 = clamp01(-box.top / Math.max(1, box.height));
      scroll += (target01 - scroll) * 0.12;

      const u = backdrop.uniforms;
      u.uTime.value = now % 1000;
      u.uIntro.value = easeOut(elapsed / INTRO);
      u.uScroll.value = scroll;
      u.uPointer.value.set(lean.x, lean.y);
      u.uLight.value.set(lean.x * 0.9, lean.y * 0.9 + 0.15);

      // The trophy: a liquid drop that wobbles in as the ribbons arrive, then the drop-to-trophy loop.
      const formed = trophy.update(done ? t : elapsed - INTRO, done ? form : 0);
      trophy.stand.scale.setScalar(Math.max(0.001, easeBack((elapsed - 0.9) / 1.5)));
      camera.position.set(lean.x * 0.45, 2 - lean.y * 0.25, 8.6);
      camera.lookAt(target);
      composer.render();
      return done ? formed : 0;
    },
    dispose() {
      window.removeEventListener("pointermove", onPointer);
      trophy.dispose();
      backdrop.dispose();
      env.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}

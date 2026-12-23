import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
/** A drop of liquid chrome that morphs into the Hult Prize trophy, rendered with three.js. */
export const DURATION = 16;
export const wrapTime = (t, duration) => ((t % duration) + duration) % duration;
const RIBS = 48; // fine ribs inside the bowl; the outside of the trophy is smooth
/** The trophy's colours, taken from the photo: deep anodised blue, and the brushed silver at its base. */
const BLUE = [0.03, 0.14, 0.52];
const SILVER = [0.72, 0.75, 0.8];
const TAU = Math.PI * 2,
  OMEGA = TAU / DURATION;
const sstep = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
/** The trophy leans this far once it has formed, in radians. */
const TILT = { z: -0.26, x: 0.16 };
/** The trophy's profile, from the centre of the base, up the outside, over the rim and down into the bowl. */
function trophy(s) {
  if (s < 0.04) return [0.31 * (s / 0.04), -1.62];
  if (s < 0.06) {
    const u = (s - 0.04) / 0.02;
    return [0.31 + 0.006 * Math.sin(Math.PI * u), -1.62 + 0.07 * u];
  }
  if (s < 0.4) {
    const u = (s - 0.06) / 0.34;
    return [0.31 + 0.07 * Math.pow(u, 1.6), -1.55 + 1.05 * u];
  }
  if (s < 0.72) {
    const u = (s - 0.4) / 0.32;
    return [0.38 + 0.9 * Math.pow(u, 2.1), -0.5 + 1.76 * Math.pow(u, 0.62)];
  }
  if (s < 0.76) {
    const u = (s - 0.72) / 0.04;
    return [1.28 + 0.018 * Math.sin(Math.PI * u) - 0.045 * u, 1.26 + 0.06 * Math.sin(Math.PI * u)];
  }
  const u = (s - 0.76) / 0.24;
  return [1.235 * (1 - u), 1.26 - 0.34 * Math.pow(u, 1.15)];
}
/** The studio the metal reflects: soft room light plus lavender and mint strip lights. */
export function makeEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  // Two coloured strip lights give the chrome its lavender and mint reflections.
  for (const [hex, x, y, z, w, h] of [
    [0xb9a3ff, -6, 2, 5, 3.5, 5],
    [0xa8f0c6, 6.5, 1, -3, 3, 4.5],
    [0xd9c8ff, 2, 6, 6, 4, 1.2],
  ]) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(5), side: THREE.DoubleSide }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const texture = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  return texture;
}

/**
 * The sculpture itself, without a renderer, so it can sit in any scene. "low" quality uses a lighter mesh for phones.
 * update(t, form): t is a clock in seconds for the liquid wobble and the turn. Without form, the shape follows
 * its own 16 second loop: liquid drop, trophy, melt back. With form (0 to 1), the shape is held at that stage:
 * 0 is the drop, 1 the finished trophy. Returns how far it has formed, 0 to 1.
 * Add `stand` and `lights` to the scene.
 */
export function createTrophy(quality = "high") {
  const ROWS = quality === "low" ? 140 : 200,
    COLS = quality === "low" ? 240 : 336;
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 1.1);
  rim.position.set(-4, 2, -3);
  const stride = COLS + 1,
    count = (ROWS + 1) * stride;
  const position = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    color = new Float32Array(count * 3);
  const index = new Uint32Array(ROWS * COLS * 6);
  for (let i = 0, n = 0; i < ROWS; i++)
    for (let j = 0; j < COLS; j++) {
      const a = i * stride + j,
        b = a + stride,
        c = a + 1,
        d = b + 1;
      index.set([a, b, c, b, d, c], n);
      n += 6;
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  // One mirror finish for the liquid and the trophy, so the trophy keeps the liquid's sharp reflections.
  const material = new THREE.MeshPhysicalMaterial({
    metalness: 1,
    roughness: 0.06,
    vertexColors: true,
    clearcoat: 0.5,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.4,
  });
  const mesh = new THREE.Mesh(geometry, material);
  const stand = new THREE.Group(); // leans the trophy; the mesh inside turns on its own axis
  stand.add(mesh);
  const cos = new Float32Array(stride),
    sin = new Float32Array(stride);
  const ribs = new Float32Array(stride);
  for (let j = 0; j <= COLS; j++) {
    const a = (TAU * j) / COLS;
    cos[j] = Math.cos(a);
    sin[j] = Math.sin(a);
    const f = ((RIBS * j) / COLS) % 1;
    ribs[j] = 1 - 4 * Math.abs(f - 0.5); // a crisp triangular ridge for each rib in the bowl
  }
  const rowR = new Float32Array(ROWS + 1),
    rowY = new Float32Array(ROWS + 1),
    rowM = new Float32Array(ROWS + 1),
    rowL = new Float32Array(ROWS + 1);
  let settled = false; // once fully formed, the surface stops changing and only turns
  /** How far each part of the surface has turned into the trophy at time t, from 0 (liquid drop) to 1. */
  function morph(t, s, form) {
    if (form !== undefined) {
      const f = form * 1.6 - s * 0.6;
      return { m: sstep(f), front: f };
    }
    const T = wrapTime(t, DURATION);
    if (T < 4.6) return { m: 0, front: -1 };
    if (T < 6.8) {
      const f = ((T - 4.6) / 2.2) * 1.6 - s * 0.6;
      return { m: sstep(f), front: f };
    }
    if (T < 14.4) return { m: 1, front: 2 };
    const f = (1 - (T - 14.4) / 1.6) * 1.6 - (1 - s) * 0.6;
    return { m: sstep(f), front: f };
  }
  function update(t, form) {
    const rotation = (OMEGA * t) / 8; // an eighth of a turn per loop: the 48 ribs line up again at the seam
    mesh.rotation.y = rotation;
    let total = 0,
      still = true;
    const bob = -0.12 + 0.09 * Math.sin(4 * OMEGA * t);
    for (let i = 0; i <= ROWS; i++) {
      const s = i / ROWS;
      const { m, front } = morph(t, s, form);
      const phi = -Math.PI / 2 + Math.PI * s;
      const dropR = 1.12 * Math.cos(phi),
        dropY = bob + 1.1 * Math.sin(phi);
      const [tr, ty] = trophy(s);
      // The front of the change carries a ripple, as if liquid were being pushed up into a mould.
      const ripple = front > 0 && front < 1 ? Math.sin(Math.PI * front) : 0;
      rowR[i] = dropR + (tr - dropR) * m + 0.05 * ripple * Math.sin(16 * s - 7 * OMEGA * t);
      rowY[i] = dropY + (ty - dropY) * m;
      rowM[i] = m;
      rowL[i] = 1 - m + 0.7 * ripple;
      if (m < 1) still = false;
      total += m;
    }
    const formed = total / (ROWS + 1);
    // The liquid is a glossy mirror; the finished trophy has the satin sheen of anodised metal.
    material.roughness = 0.06 + 0.08 * formed;
    material.clearcoat = 0.5 * (1 - formed);
    material.envMapIntensity = 1.4 - 0.45 * formed;
    key.intensity = 1.4 - 0.9 * formed;
    rim.intensity = 1.1 - 0.6 * formed;
    // The drop tumbles gently; the finished trophy holds its lean.
    stand.rotation.z = TILT.z * formed + 0.2 * (1 - formed) * Math.cos(2 * OMEGA * t);
    stand.rotation.x = TILT.x * formed + 0.24 * (1 - formed) * Math.sin(2 * OMEGA * t);
    if (still && settled) return formed;
    settled = still;
    for (let i = 0; i <= ROWS; i++) {
      const s = i / ROWS,
        m = rowM[i],
        live = rowL[i];
      const bowlU = (s - 0.76) / 0.24;
      const bowl = s > 0.76 ? Math.sin(Math.PI * Math.min(1, bowlU * 1.05)) * m : 0;
      const fade = Math.sin(Math.PI * s); // keeps the poles closed
      // Chrome while liquid. Once it is the trophy: anodised blue over the bowl and most of the stem,
      // fading to brushed silver over the lowest quarter, as on the real trophy.
      const g = sstep((rowY[i] + 1.02) / 0.62);
      const cr = 0.93 + (SILVER[0] + (BLUE[0] - SILVER[0]) * g - 0.93) * m;
      const cg = 0.94 + (SILVER[1] + (BLUE[1] - SILVER[1]) * g - 0.94) * m;
      const cb = 0.97 + (SILVER[2] + (BLUE[2] - SILVER[2]) * g - 0.97) * m;
      for (let j = 0; j <= COLS; j++) {
        const k = (i * stride + j) * 3;
        // Liquid wobble is fixed in the world, so the turning shape keeps no seam when the loop starts again.
        const w = (TAU * j) / COLS + rotation;
        // Several bulges travelling round and up the drop at different speeds, so the liquid keeps folding over itself.
        const wobble =
          live *
          fade *
          (0.08 * Math.sin(3 * w + 8 * OMEGA * t + 5 * s) +
            0.055 * Math.sin(5 * w - 12 * OMEGA * t + 9 * s) +
            0.035 * Math.sin(8 * w + 14 * OMEGA * t - 11 * s) +
            0.045 * Math.sin(2 * w - 6 * OMEGA * t + 13 * s));
        const r = Math.max(0, rowR[i] * (1 + wobble));
        position[k] = r * cos[j];
        position[k + 1] =
          rowY[i] + 0.022 * bowl * ribs[j] + 0.07 * live * fade * Math.sin(2 * w + 6 * OMEGA * t + 4 * s);
        position[k + 2] = r * sin[j];
        color[k] = cr;
        color[k + 1] = cg;
        color[k + 2] = cb;
      }
    }
    // Normals from neighbouring points: across the profile, and around the axis.
    for (let i = 0; i <= ROWS; i++) {
      const up0 = Math.min(ROWS, i + 1) * stride,
        dn0 = Math.max(0, i - 1) * stride,
        row = i * stride;
      for (let j = 0; j <= COLS; j++) {
        const k = (row + j) * 3,
          up = (up0 + j) * 3,
          dn = (dn0 + j) * 3;
        const lf = (row + (j === 0 ? COLS - 1 : j - 1)) * 3,
          rt = (row + (j === COLS ? 1 : j + 1)) * 3;
        const ax = position[up] - position[dn],
          ay = position[up + 1] - position[dn + 1],
          az = position[up + 2] - position[dn + 2];
        const bx = position[rt] - position[lf],
          by = position[rt + 1] - position[lf + 1],
          bz = position[rt + 2] - position[lf + 2];
        let nx = ay * bz - az * by,
          ny = az * bx - ax * bz,
          nz = ax * by - ay * bx;
        const len = Math.hypot(nx, ny, nz);
        if (len < 1e-9) {
          nx = 0;
          ny = i < ROWS / 2 ? -1 : 1;
          nz = 0;
        } else {
          nx /= len;
          ny /= len;
          nz /= len;
        }
        normal[k] = nx;
        normal[k + 1] = ny;
        normal[k + 2] = nz;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    geometry.computeBoundingSphere();
    return formed;
  }
  return {
    stand,
    lights: [key, rim],
    update,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** The sculpture on its own transparent canvas. render(t, form) works as createTrophy's update. */
export function createSculpture(canvas, quality = "high") {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 50);
  camera.position.set(0, 2, 8.6);
  camera.lookAt(0, -0.08, 0);
  const trophy = createTrophy(quality);
  scene.add(trophy.stand, ...trophy.lights);
  return {
    resize(width, height) {
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    },
    render(t, form) {
      const formed = trophy.update(t, form);
      renderer.render(scene, camera);
      return formed;
    },
    dispose() {
      trophy.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}

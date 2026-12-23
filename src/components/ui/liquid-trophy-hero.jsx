"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createSculpture, DURATION, wrapTime } from "./trophy-sculpture";
import { createStage } from "./hero-stage";
import "@fontsource-variable/manrope";
const finishes = [
  { name: "Chrome", glow: "var(--color-cyan-200, PaleTurquoise)", ink: "var(--color-cyan-800, Teal)", matrix: "" },
  {
    name: "Amber",
    glow: "var(--color-orange-200, PeachPuff)",
    ink: "var(--color-amber-900, SaddleBrown)",
    matrix: "0.05 -0.12 1.07 0 0  0.25 0.84 -0.09 0 0  1.06 0.09 -0.15 0 0  0 0 0 1 0",
  },
  {
    name: "Iris",
    glow: "var(--color-violet-300, Plum)",
    ink: "var(--color-violet-800, Indigo)",
    matrix: ".31 -.28 .97 0 0   .24 .9 -.14 0 0   -.1 0 1.1 0 0   0 0 0 1 0",
  },
];
function Icon({ children, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
const play = (
  <path
    d="M6 4.8c0-1.2 1.2-1.9 2.3-1.3l12 7.2c1 .6 1 2 0 2.6l-12 7.2C7.2 21.1 6 20.4 6 19.2Z"
    fill="currentColor"
    stroke="none"
  />
);
const close = <path d="m6 6 12 12M6 18 18 6" />;
// Both plates use the same poses so the theme can change at any frame.
// Listen to the nearest explicit host theme, including changes inside Studio.
function usePalette(root, preference) {
  const [host, setHost] = useState("dark");
  const [manual, setManual] = useState();
  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const owner = root.current?.parentElement?.closest(
        ".dark,.light,[data-theme='light'],[data-theme='dark'],[data-mode='dark'],[data-mode='light']",
      );
      const theme = owner?.getAttribute("data-theme") ?? owner?.getAttribute("data-mode");
      setHost(
        theme === "light" || theme === "dark"
          ? theme
          : owner
            ? owner.classList.contains("dark")
              ? "dark"
              : "light"
            : system.matches
              ? "dark"
              : "light",
      );
    };
    const watch = new MutationObserver(read);
    for (let p = root.current?.parentElement; p; p = p.parentElement) {
      watch.observe(p, { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] });
    }
    read();
    system.addEventListener("change", read);
    return () => {
      watch.disconnect();
      system.removeEventListener("change", read);
    };
  }, [root]);
  useEffect(() => {
    setManual(undefined);
  }, [host, preference]);
  const palette = manual ?? (preference === "auto" ? host : preference);
  return [palette, () => setManual(palette === "dark" ? "light" : "dark"), palette !== host];
}
const REVEAL_SECONDS = 8;
/** A small stand-in for a video element: the clock the sculpture, lettering and controls share. */
class Film extends EventTarget {
  duration = DURATION;
  readyState = 4;
  seeking = false;
  paused = true;
  playbackRate = 1;
  t = 0;
  get currentTime() {
    return this.t;
  }
  set currentTime(v) {
    this.t = wrapTime(v, this.duration);
    this.dispatchEvent(new Event("seeked"));
    this.dispatchEvent(new Event("timeupdate"));
  }
  advance(dt) {
    this.t = wrapTime(this.t + dt * this.playbackRate, this.duration);
    this.dispatchEvent(new Event("timeupdate"));
  }
  play() {
    if (this.paused) {
      this.paused = false;
      this.dispatchEvent(new Event("playing"));
    }
    return Promise.resolve();
  }
  pause() {
    if (!this.paused) {
      this.paused = true;
      this.dispatchEvent(new Event("pause"));
    }
  }
}
function useTrophy(speed, alwaysPlay = false, stage = false, onIntroDone) {
  const [film] = useState(() => new Film());
  const video = useRef(film);
  const canvas = useRef(null);
  const figure = useRef(null);
  const time = useRef(0);
  const visible = useRef(true);
  const running = useRef(false);
  const drag = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [still, setStill] = useState(false);
  const rate = Math.max(0.1, Math.min(3, speed));
  const wake = useRef(() => {});
  const introPending = useRef(stage); // the 3D intro plays before the film (and the heading) start
  const skipIntro = useRef(() => {});
  const hold = useRef(false);
  const introDoneRef = useRef(onIntroDone);
  introDoneRef.current = onIntroDone;
  function sync() {
    if (document.hidden || !visible.current || !running.current || drag.current?.moved) film.pause();
    else void film.play();
    wake.current();
  }
  function run(yes) {
    running.current = yes;
    sync();
  }
  function seek(t) {
    time.current = wrapTime(t, DURATION);
    film.currentTime = time.current;
  }
  useEffect(() => {
    film.playbackRate = rate;
  }, [film, rate]);
  useEffect(() => {
    const el = canvas.current;
    let sculpture;
    try {
      sculpture = stage
        ? createStage(el, figure.current, window.innerWidth < 700 ? "low" : "high")
        : createSculpture(el);
    } catch {
      setError(true);
      return;
    }
    skipIntro.current = () => {
      sculpture.skip?.();
      wake.current();
    };
    let frame = 0,
      last = performance.now();
    const draw = (now) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!film.paused) film.advance(dt);
      const formed = sculpture.render(film.currentTime);
      figure.current?.style.setProperty("--aperture", String(formed));
      if (introPending.current && sculpture.introDone?.()) {
        introPending.current = false;
        introDoneRef.current?.();
        run(!hold.current);
      }
      if (!film.paused || introPending.current) frame = requestAnimationFrame(draw);
    };
    wake.current = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    const resize = new ResizeObserver(() => {
      sculpture.resize(el.clientWidth, el.clientHeight);
      wake.current();
    });
    resize.observe(el);
    if (stage && figure.current) resize.observe(figure.current);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => {
      hold.current = reduce.matches && !alwaysPlay;
      setStill(hold.current);
      if (hold.current) film.currentTime = 10; // show the finished trophy, still
      run(!hold.current && !introPending.current);
      wake.current();
    };
    // On screen or not, worked out from where the sculpture is, so it never depends on how the page is embedded.
    const onScreen = () => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    };
    const check = () => {
      const now = onScreen();
      if (now !== visible.current) {
        visible.current = now;
        sync();
      }
    };
    const observer = new IntersectionObserver(check);
    observer.observe(el);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    // A safety net: if it should be playing but isn't, start it again.
    const keepPlaying = setInterval(() => {
      check();
      if (introPending.current) wake.current();
      if (running.current && visible.current && !document.hidden && !drag.current && film.paused) sync();
    }, 1000);
    const onPlay = () => setPlaying(true),
      onPause = () => setPlaying(false),
      onSeek = () => wake.current();
    film.addEventListener("playing", onPlay);
    film.addEventListener("pause", onPause);
    film.addEventListener("seeked", onSeek);
    preference();
    reduce.addEventListener("change", preference);
    document.addEventListener("visibilitychange", sync);
    const lost = (e) => {
      e.preventDefault();
      setError(true);
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      clearInterval(keepPlaying);
      film.removeEventListener("playing", onPlay);
      film.removeEventListener("pause", onPause);
      film.removeEventListener("seeked", onSeek);
      reduce.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("webglcontextlost", lost);
      film.pause();
      sculpture.dispose();
    };
  }, [film, alwaysPlay]);
  function grab(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointer: e.pointerId,
      x: e.clientX,
      time: film.currentTime,
      width: e.currentTarget.clientWidth,
      moved: false,
    };
  }
  function slide(e) {
    const start = drag.current;
    if (!start || start.pointer !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - start.x;
    if (!start.moved && Math.abs(dx) < 4) return;
    if (!start.moved) {
      start.moved = true;
      film.pause();
    }
    seek(start.time + (DURATION * dx) / start.width);
  }
  function release(e) {
    const start = drag.current;
    if (!start || start.pointer !== e.pointerId) return;
    drag.current = null;
    if (start.moved) sync();
    else if (e.type === "pointerup") run(film.paused);
  }
  return {
    skipIntro: () => skipIntro.current(),
    video,
    canvas,
    figure,
    playing,
    error,
    still,
    run,
    remember: () => {
      time.current = film.currentTime;
    },
    handlers: {
      onPointerDown: grab,
      onPointerMove: slide,
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onClick: (e) => {
        if (e.detail === 0) run(film.paused);
      },
      onKeyDown: (e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        run(false);
        seek(film.currentTime + step * (e.shiftKey ? 1 / 30 : 0.2));
      },
    },
  };
}
const flowVertex = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
}`;
const flowFragment = `#version 300 es
precision highp float;
uniform sampler2D letters;
uniform vec2 size;
uniform vec4 bounds; // left, top, right, bottom, in em
uniform vec4 anchors; // source on the shell and contact point on the text
uniform vec4 arcPath; // second flight, only for a two-line heading
uniform vec3 tint, paper;
uniform float clock, light;
out vec4 pixel;

float bell(float x) { return exp(-x*x); }
float band(float x, float a, float b, float softness) {
  return smoothstep(a-softness,a+softness,x) * (1.-smoothstep(b-softness,b+softness,x));
}

// Taper a curved thread at the pinch point, leaving two beads in its wake.
float thread(vec2 p, float t, vec4 ends, float arch) {
  if(t <= 0. || t>=1.02) return 3.;
  vec2 delta = ends.zw - ends.xy;
  float len = length(delta);
  vec2 dir = delta / len;
  vec2 v = p - ends.xy;
  float x = dot(v,dir);
  float y = dot(v,vec2(-dir.y,dir.x));
  float u = clamp(x/len,0.,1.);
  float bend = min(.25,len*.125);
  float arc = sin(3.14159*u) * (arch + bend * sin(4.4*u - t*4.2 + .45));
  float lead = smoothstep(.03,.77,t);
  float tail = smoothstep(.40-arch*.19,.99,t);
  float pulse = smoothstep(0.,.18,t)*(1.-smoothstep(.68,1.02,t));
  float h = clamp(x,tail*len,lead*len);
  float radius = (.036 - arch*.008 + .114*bell((h-lead*len)/.27) + .30*bell(h/.45)) * pulse;
  float d = length(vec2(x-h,y-arc))-radius;
  for (int i=0;i<2;i++) {
    float j = float(i);
    float q = smoothstep(.27+.11*j,1.08+.10*j,t);
    float offset = sin(3.14159*q) * (arch+.21-.38*j);
    d = min(d,length(vec2(x-q*len,y-offset)) - (.058-.023*j)*pulse);
  }
  return d + .25*(1.-smoothstep(0.,.06,pulse));
}

// A broad softbox, the dark horizon and two narrow strip lights.
vec3 chrome(vec3 n, vec2 p, float phase, vec3 accent) {
  vec3 r = reflect(vec3(0,0,-1),n);
  float lane = .44*r.y + .19*r.x + .39*sin(p.x*2.+p.y*3.2+phase)
               + .35*sin(p.y*4.-phase*.49);
  float rim = pow(1.-n.z,2.);
  vec3 shadow = vec3(.08,.14,.21);
  vec3 steel = vec3(.68,.76,.83);
  vec3 color = mix(shadow,steel,smoothstep(-.11,.5,lane));
  color += vec3(.60,.65,.72)*band(lane,-.81,-.48,.18);
  color += .40*band(lane,.35,.56,.11)+.64*band(lane,-.44,-.36,.06);
  color += accent * (.86*bell((lane+.16)*9.)+.42*rim);
  color += vec3(.96,.81,.61)*.68*bell(11.*(r.x+.25*r.y-.62));
  color += vec3(.84,.92,1.)*.69*bell((r.x+.18*r.y+.58)*8.);
  return mix(color,accent,.05);
}

float heightAt(vec2 p) {
  return dot(texture(letters,p/size).gb,vec2(.029,.064));
}

void main(){
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(letters,0));
  vec2 p = vec2(uv.x,1.-uv.y)*size;
  float t = mod(clock,8.);
  float row = (p.y-bounds.y)/(bounds.w-bounds.y);
  float run = smoothstep(.54,2.36,t);
  float release = smoothstep(2.,3.42,t);
  float x = p.x - .31*row + .08*sin(p.y*5.1+clock*3.);
  float a = x-mix(bounds.z+.62,bounds.x-1.26,run);
  float b = x-mix(bounds.x-1.26,bounds.z+.62,release);
  float head = bell(a/.64)*smoothstep(.4,.8,t);
  float wake = bell(b/.57)*(1.-smoothstep(3.22,3.58,t));
  float wet = smoothstep(-.56,.40,a) * (smoothstep(-.40,.53,b));
  float ripple = sin(7.2*p.y+4.*p.x+clock*4.5);
  vec2 offset = vec2(
    head*(.170+.037*ripple) - .064*bell((a-1.02)/.66)*(1.-smoothstep(1.92,2.28,t)) - wake*(.13+.029*ripple),
    (.042*head-.029*wake)*sin(p.x*3.7+clock*3.6)
  );
  vec3 ink = texture(letters,(p+offset)/size).rgb;
  float glaze = max(wet,.74*(head+wake));
  float outline = ink.g - .5 + .065*glaze + .068*head;
  float glyph = mix(ink.r,smoothstep(-.095,.095,outline),min(1.,glaze*2.));
  float jet = thread(p+offset*(1.-smoothstep(.0,.48,length(p-anchors.zw))), t<2. ? t-.13 : 3.91-t, anchors, 0.);
  float flight = 4.;
  if (arcPath.x>0.) {
    vec2 landing = p + offset*(1.-smoothstep(.08,.78,length(p-arcPath.zw)));
    flight = thread(landing,t<2. ? (t-.21)/1.60 : (3.89-t)/1.55, arcPath,.74);
    jet = min(jet,flight);
  }
  float aa = clamp(fwidth(jet),.002,.07);
  float film = 1.-smoothstep(-aa*.5,aa*.5,jet-min(.06,ink.b*.13));
  vec4 link = flight==jet ? arcPath : anchors;
  vec2 path = normalize(link.zw-link.xy);
  float feather = smoothstep(.01,.54,dot(p-link.xy,path));
  float coverage = max(glyph,film*feather);
  vec2 streamSlope = vec2(dFdx(jet),-dFdy(jet))/fwidth(p);
  if(coverage<.002) {pixel=vec4(0);return;}
  vec2 dx = vec2(.022,0);
  vec2 q = p + offset;
  vec2 slope = vec2(heightAt(q+dx)-heightAt(q-dx),heightAt(q+dx.yx)-heightAt(q-dx.yx)) / .044;
  slope = mix(slope,-streamSlope*(.24+.94*exp(min(0.,jet)*9.)),film);
  vec3 normal = normalize(vec3(-slope,1.));
  vec3 accent = tint;
  vec3 metal = chrome(normal,p,clock*2.8,accent);
  metal += accent*.29*bell(a*6.);
  metal = mix(paper, clamp(metal,0.,1.),mix(.79,.59,light));
  vec3 color = mix(paper,metal,clamp(max(max(glaze,film),.92),0.,1.)); // chrome at rest too
  pixel = vec4(color*coverage,coverage);
}`;
// The film supplies the clock. Only the small rectangle containing the type
// and its connection to the sculpture needs a transparent drawing surface.
function liquidType(canvas, heading, figure, light) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (
    !context ||
    typeof CanvasRenderingContext2D === "undefined" ||
    !("letterSpacing" in CanvasRenderingContext2D.prototype)
  )
    return;
  const gl = context;
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, flowVertex],
    [gl.FRAGMENT_SHADER, flowFragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Liquid type unavailable", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const loc = (name) => gl.getUniformLocation(program, name);
  const clock = loc("clock");
  gl.uniform1f(loc("light"), Number(light));
  const mask = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, mask);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  function layout() {
    const page = canvas.parentElement.getBoundingClientRect();
    const box = heading.getBoundingClientRect();
    const object = figure.getBoundingClientRect();
    const style = getComputedStyle(heading);
    const em = parseFloat(style.fontSize);
    if (!box.width || !object.width || !em) return false;
    const stacked = object.bottom <= box.top;
    const sx = object.left + object.width * (stacked ? 0.5 : 0.24);
    const sy = object.top + object.height * (stacked ? 0.78 : 0.47);
    const x = Math.floor(Math.min(box.left, sx) - 0.55 * em);
    const y = Math.floor(Math.min(box.top, sy) - (stacked ? 0.55 : 1.05) * em);
    const width = Math.ceil(Math.max(box.right, object.left + object.width * 0.235, sx) + 0.55 * em - x);
    const height = Math.ceil(Math.max(box.bottom, sy) + 0.55 * em - y);
    const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio), 1800 / width, 1400 / height);
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(width * scale);
    sheet.height = Math.round(height * scale);
    const pen = sheet.getContext("2d", { alpha: false, willReadFrequently: true });
    if (!pen) return false;
    // Resolve CSS colors through the browser, including the host's OKLCH tokens.
    const sample = (name, color) => {
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      gl.uniform3f(loc(name), r / 255, g / 255, b / 255);
    };
    sample("paper", style.color);
    sample("tint", getComputedStyle(figure.querySelector(".liq-halo")).color);
    pen.clearRect(0, 0, 1, 1);
    pen.scale(sheet.width / width, sheet.height / height);
    pen.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    pen.letterSpacing = style.letterSpacing;
    const runs = [];
    let dot = null;
    const range = document.createRange();
    const nodes = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
      for (const word of node.textContent.matchAll(/\S+/gu)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        if (range.getClientRects().length !== 1) return false;
        const rect = range.getBoundingClientRect();
        const m = pen.measureText(word[0]);
        if (Math.abs(m.width - rect.width) > 2) return false;
        const baseline = rect.top + (rect.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
        if (!stacked && !runs.length) {
          const i = word[0].lastIndexOf("i");
          if (i >= 0) {
            range.setStart(node, word.index + i);
            range.setEnd(node, word.index + i + 1);
            const mark = range.getBoundingClientRect();
            dot = {
              x: mark.left + mark.width / 2 + 0.02 * em,
              y: baseline - pen.measureText("i").actualBoundingBoxAscent + 0.05 * em,
            };
          }
        }
        runs.push({ word: word[0], rect, baseline });
      }
    }
    if (!runs.length) return false;
    // Red preserves the unmodified edges. Two softened masks encode the
    // shallow bevel and rounded body, so the light can flow along each stem.
    pen.globalCompositeOperation = "lighter";
    for (const [channel, radius] of [
      ["red", 0],
      ["lime", 0.023],
      ["blue", 0.061],
    ]) {
      pen.fillStyle = channel;
      const blur = radius ? Math.max(0.7, radius * em * scale) : 0;
      let shift = 0;
      if (typeof pen.filter === "string") {
        pen.filter = blur ? "blur(" + blur + "px)" : "none";
      } else if (blur) {
        // Some browsers support only a blurred text shadow. Draw the ink
        // outside the mask so only the shadow contributes to this channel.
        shift = width;
        pen.shadowOffsetX = sheet.width;
        pen.shadowBlur = 2 * blur;
        pen.shadowColor = channel;
      }
      for (const run of runs) pen.fillText(run.word, run.rect.left - x - shift, run.baseline - y);
    }
    Object.assign(canvas.style, {
      left: x - page.left + "px",
      top: y - page.top + "px",
      width: width + "px",
      height: height + "px",
    });
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    gl.viewport(0, 0, sheet.width, sheet.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.uniform2f(loc("size"), width / em, height / em);
    gl.uniform4f(loc("bounds"), (box.left - x) / em, (box.top - y) / em, (box.right - x) / em, (box.bottom - y) / em);
    const contact = runs[runs.length - 1];
    gl.uniform4f(
      loc("anchors"),
      (sx - x) / em,
      (sy - y) / em,
      (contact.rect.right - x) / em - 0.09,
      (contact.baseline - y) / em - 0.28,
    );
    const headerEdge = canvas.parentElement.querySelector(".liq-head").getBoundingClientRect().bottom;
    if (dot && runs[0].baseline < contact.baseline && dot.y - headerEdge > 0.92 * em) {
      gl.uniform4f(
        loc("arcPath"),
        (object.left + object.width * 0.231 - x) / em,
        (object.top + object.height * 0.263 - y) / em,
        (dot.x - x) / em,
        (dot.y - y) / em,
      );
    } else gl.uniform4f(loc("arcPath"), 0, 0, 0, 0);
    return true;
  }
  return {
    layout,
    draw(t) {
      gl.uniform1f(clock, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(mask);
      gl.deleteProgram(program);
    },
  };
}
function useLiquidType(video, figure, disabled, tint, light, title, emphasis) {
  const layer = useRef(null);
  useEffect(() => {
    const canvas = layer.current,
      object = figure.current,
      film = video.current;
    const page = canvas.parentElement;
    const h1 = page.querySelector("h1");
    if (disabled) return;
    let renderer,
      frame = 0,
      disposed = false,
      ready = false;
    function reset() {
      canvas.removeAttribute("data-flow");
      page.style.removeProperty("--liquid-mix");
      h1.style.removeProperty("--sweep");
    }
    function paint() {
      cancelAnimationFrame(frame);
      const t = film.currentTime;
      const phase = t % REVEAL_SECONDS;
      if (ready && renderer && film.readyState >= 2) {
        // The heading stays in liquid chrome; the splash and the wet wave play over it on every loop.
        renderer.draw(t);
        page.style.removeProperty("--liquid-mix");
        if (!canvas.hasAttribute("data-flow")) canvas.setAttribute("data-flow", "");
      } else if (phase < 0.13 || phase > 3.91 || film.readyState < 2) {
        if (canvas.hasAttribute("data-flow") || h1.style.length) reset();
      } else {
        canvas.removeAttribute("data-flow");
        h1.style.setProperty("--sweep", 120 - 140 * Math.sin((Math.PI * (phase - 0.13)) / 3.78) + "%");
      }
      if (!film.paused && !document.hidden && !film.seeking) frame = requestAnimationFrame(paint);
    }
    function resize() {
      if (disposed) return;
      ready = renderer?.layout() ?? false;
      if (ready) h1.style.removeProperty("--sweep");
      paint();
    }
    function prepare() {
      if (disposed) return;
      renderer = liquidType(canvas, h1, object, light);
      resize();
    }
    function lost(event) {
      event.preventDefault();
      ready = false;
      reset();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(page);
    observer.observe(h1);
    observer.observe(object);
    document.fonts.ready.then(prepare);
    document.fonts.addEventListener("loadingdone", resize);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", prepare);
    const events = ["playing", "pause", "seeked", "loadeddata", "emptied"];
    events.forEach((event) => film.addEventListener(event, paint));
    return () => {
      disposed = true;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", resize);
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", prepare);
      events.forEach((event) => film.removeEventListener(event, paint));
      renderer?.dispose();
      reset();
    };
  }, [video, figure, disabled, tint, light, title, emphasis]);
  return layer;
}
/**
 * @param {object} props
 * @param {boolean} [props.liquidLettering] Sync the chrome lettering with the sculpture. Respects reduced motion.
 * @param {React.ReactNode} [props.brand] Wordmark or logo shown in the upper left (when header is on).
 * @param {string} [props.title] First part of the heading.
 * @param {string} [props.emphasis] Second part, on its own line when space allows.
 * @param {string} [props.description] Short summary below the heading.
 * @param {string} [props.details] Longer description in the About dialog.
 * @param {number} [props.speed] Playback multiplier, between 0.1 and 3.
 * @param {boolean} [props.showFinishes] Show the chrome, amber and iris controls.
 * @param {"dark" | "light" | "auto"} [props.theme] Initial palette. Auto follows the page, then the device.
 * @param {boolean} [props.header] Show the built-in top row. Turn off when the page has its own top bar.
 * @param {React.ReactNode} [props.actions] Buttons or links shown in place of the "Watch it form" button.
 * @param {boolean} [props.alwaysPlay] Keep playing even when the visitor's device asks for reduced motion.
 * @param {boolean} [props.stage] Set the sculpture in a full-bleed 3D scene (grid floor, floating letters, glow)
 *   instead of on its own.
 * @param {boolean} [props.interactive] Let visitors tap to pause, drag to scrub and use the arrow keys.
 *   Turn off to make the sculpture purely decorative: it just plays on its own.
 */
export function LiquidTrophyHero({
  brand,
  title = "The Hult",
  emphasis = "Prize",
  description = "Drag the liquid to watch it take the shape of the prize.",
  details = description,
  speed = 1,
  showFinishes = true,
  liquidLettering = true,
  theme = "auto",
  header = true,
  interactive = true,
  alwaysPlay = false,
  stage = false,
  actions,
}) {
  const root = useRef(null);
  const info = useRef(null);
  const cinemaButton = useRef(null);
  const exitButton = useRef(null);
  const [palette, toggle, localPalette] = usePalette(root, theme);
  const [finish, setFinish] = useState(0);
  const [cinema, setCinema] = useState(false);
  const [introDone, setIntroDone] = useState(!stage);
  const id = useId().replace(/:/g, "");
  const current = finishes[showFinishes ? finish : 0];
  const light = palette === "light";
  const { video, canvas, figure, playing, error, still, run, remember, handlers, skipIntro } = useTrophy(
    speed,
    alwaysPlay,
    stage,
    () => setIntroDone(true),
  );
  const flow = useLiquidType(
    video,
    figure,
    !liquidLettering || cinema || error || still,
    current.glow,
    light,
    title,
    emphasis,
  );
  useEffect(() => {
    if (!cinema) return;
    const el = root.current;
    const leave = () => {
      if (!document.fullscreenElement) setCinema(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") setCinema(false);
    };
    document.addEventListener("fullscreenchange", leave);
    document.addEventListener("keydown", escape);
    exitButton.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("fullscreenchange", leave);
      document.removeEventListener("keydown", escape);
      if (document.fullscreenElement === el) void document.exitFullscreen().catch(() => {});
      cinemaButton.current?.focus({ preventScroll: true });
    };
  }, [cinema]);
  function watch() {
    setCinema(true);
    run(true);
    if (root.current?.requestFullscreen && document.fullscreenEnabled) {
      void root.current.requestFullscreen().catch(() => {}); // Keep theatre mode inside restricted iframes.
    }
  }
  const colorFilter = current.matrix ? `url("#${id}-${current.name}")` : "none";
  const style = { "--gleam": current.glow, "--ink": current.ink, "--finish": colorFilter };
  return (
    <section
      ref={root}
      className="liquid-hero"
      data-palette={palette}
      data-local={localPalette}
      data-cinema={cinema}
      style={style}
      aria-label={title + " " + emphasis}
    >
      <style>{css}</style>
      {showFinishes && (
        <svg className="liq-hidden" aria-hidden="true" width="0" height="0">
          <defs>
            {finishes
              .filter((f) => f.matrix)
              .map((f) => (
                <filter key={f.name} id={id + "-" + f.name} colorInterpolationFilters="sRGB">
                  <feColorMatrix type="matrix" values={f.matrix} />
                </filter>
              ))}
          </defs>
        </svg>
      )}
      <div className="liq-page" data-stage={stage || undefined} data-intro={stage && !introDone ? "" : undefined}>
        {stage && <canvas className="liq-stage" ref={canvas} aria-hidden="true" />}
        <header className="liq-head" hidden={!header}>
          <div className="liq-logo">{brand ?? title}</div>
          <div className="liq-tools">
            <button
              type="button"
              className="liq-glass liq-circle"
              onClick={() => {
                remember();
                toggle();
              }}
              aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
            >
              <Icon>
                {light ? (
                  <path d="M20.7 14A9 9 0 1 1 10 3.3 8 8 0 0 0 20.7 14Z" />
                ) : (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6 6.3 6.3m11.4 11.4 1.7 1.7m-14.8 0 1.7-1.7M17.7 6.3l1.7-1.7" />
                  </>
                )}
              </Icon>
            </button>
            <button
              type="button"
              className="liq-glass liq-about"
              onClick={() => info.current?.showModal()}
              aria-haspopup="dialog"
            >
              About
              <Icon size={16}>
                <path d="M4 12h16M12 4v16" />
              </Icon>
            </button>
          </div>
        </header>
        {cinema && (
          <button
            type="button"
            ref={exitButton}
            className="liq-glass liq-circle liq-exit"
            onClick={() => setCinema(false)}
            aria-label="Exit full screen"
          >
            <Icon>{close}</Icon>
          </button>
        )}
        <canvas className="liq-flow" ref={flow} aria-hidden="true" />
        
        <div className="liq-copy">
          <h1>
            {title} <span>{emphasis}</span>
          </h1>
          <p>{description}</p>
          {actions ?? (
            <button ref={cinemaButton} type="button" className="liq-watch" onClick={watch}>
              <Icon size={17}>{play}</Icon>
              <span>Watch it form</span>
            </button>
          )}
          {error && (
            <p className="liq-error" role="status">
              3D graphics aren’t available in this browser, so the sculpture can’t be shown.
            </p>
          )}
        </div>
        <div className="liq-figure" ref={figure}>
          <div className="liq-halo" hidden={stage} />
          <div className="liq-scene">{!stage && <canvas ref={canvas} aria-hidden="true" />}</div>
          {interactive && (
            <>
              <button
                className="liq-touch"
                type="button"
                aria-label={playing ? "Pause sculpture" : "Resume sculpture"}
                aria-describedby={id + "-gestures"}
                disabled={error}
                {...handlers}
              />
              <span className="liq-hidden" id={id + "-gestures"}>
                Drag horizontally to explore. Use the left and right arrow keys to step through the motion.
              </span>
            </>
          )}
        </div>
        {showFinishes && (
          <div className="liq-materials">
            <div className="liq-glass liq-finishes" role="group" aria-label="Metal finish">
              {finishes.map((f, i) => (
                <button
                  key={f.name}
                  type="button"
                  aria-label={f.name}
                  aria-pressed={i === finish}
                  onClick={() => setFinish(i)}
                >
                  <span />
                </button>
              ))}
              <span className="liq-finish-name" aria-live="polite">
                {current.name}
              </span>
            </div>
          </div>
        )}
        <dialog
          className="liq-notes"
          ref={info}
          aria-labelledby={id}
          onClick={(e) => {
            if (e.target === e.currentTarget) info.current?.close();
          }}
        >
          <div className="liq-sheet">
            <button
              className="liq-glass liq-circle liq-exit"
              type="button"
              onClick={() => info.current?.close()}
              aria-label="Close details"
            >
              <Icon>{close}</Icon>
            </button>
            <h2 id={id}>
              {title} <span>{emphasis}</span>
            </h2>
            <p>{details}</p>
            <p>
              Tap the sculpture to pause or resume. Drag across it to explore the motion, or use the arrow keys to step
              through it.
            </p>
          </div>
        </dialog>
      </div>
    </section>
  );
}
export default LiquidTrophyHero;
const css = `
.liquid-hero {
  color-scheme:dark;
  --neutral:var(--color-black,black); --edge-light:var(--color-white,white);
  --steel:var(--color-slate-500,SlateGray);
  --sky:var(--color-sky-400,DeepSkyBlue);
  --shadow:color-mix(in srgb,var(--neutral) 22%,transparent);
  --low:color-mix(in srgb,var(--neutral) 90%,var(--steel));
  --high:color-mix(in srgb,var(--edge-light) 94%,var(--steel));
  --surface:var(--color-background,var(--low)); --letter:var(--color-foreground,var(--high));
  --base:color-mix(in srgb,var(--surface) 96%,var(--steel));
  --text:color-mix(in srgb,var(--letter) 97%,var(--steel));
  --sub:color-mix(in srgb,var(--text) 73%,var(--base));
  --edge:color-mix(in srgb,var(--text) 17%,transparent);
  --sheen:color-mix(in srgb,var(--edge-light) 15%,transparent);
  --mist:color-mix(in srgb,var(--steel) 11%,transparent);
  --veil:color-mix(in srgb,var(--surface) 61%,transparent);
  --glass:linear-gradient(145deg,color-mix(in srgb,var(--edge-light) 9%,transparent),transparent 48%,var(--mist)),var(--veil);
  --accent:var(--gleam); --tint:screen; --logo:var(--color-cyan-400,var(--sky));
  --button:var(--base); --button-plate:linear-gradient(165deg,var(--text) 32%,color-mix(in srgb,var(--text) 82%,var(--steel)));
  --elevation:inset 0 1px 1px var(--sheen), inset 0 0 0 1px var(--edge), 0 4px 18px color-mix(in srgb,var(--neutral) 5%,transparent);
  --type:"Manrope Variable","Helvetica Neue",Arial,sans-serif;
  color:var(--text); background:var(--base); container-type:inline-size;
  width:100%; font:500 1rem/1.5 var(--type);
  position:relative; isolation:isolate; -webkit-font-smoothing:antialiased; text-align:left;
}
.liquid-hero[data-palette=light] {
  color-scheme:light;
  --surface:var(--color-background,var(--high)); --letter:var(--color-foreground,var(--low));
  --accent:var(--ink);--tint:multiply;--logo:var(--color-sky-700,SteelBlue);
  --sheen:color-mix(in srgb,var(--edge-light) 66%,transparent);
  --glass:linear-gradient(135deg,var(--sheen),transparent 46%,var(--sheen)),var(--veil)
}
/* A local switch can temporarily invert the palette against a host theme. */
.liquid-hero[data-local=true][data-palette=dark] {--surface:var(--low);--letter:var(--high)}
.liquid-hero[data-local=true][data-palette=light] {--surface:var(--high);--letter:var(--low)}
.liquid-hero *,.liquid-hero *:before,.liquid-hero *:after {box-sizing:border-box}
.liquid-hero ::selection {background:var(--accent);color:var(--base)}
.liquid-hero :is(button,a) {
  font:inherit; color:inherit; text-decoration:none; background:none; border:0; padding:0; cursor:pointer;
  display:inline-flex;align-items:center;justify-content:center; flex-shrink:0;
  letter-spacing:-.015em; -webkit-tap-highlight-color:transparent;
  transition:transform .24s ease, box-shadow .24s ease, background-color .24s ease;
}
.liquid-hero svg {display:block;flex:none}
.liquid-hero :is(button,a):focus-visible {outline:2px solid var(--accent);outline-offset:4px}
.liquid-hero .liq-hidden {position:absolute;overflow:hidden;width:1px;height:1px;clip-path:inset(50%);white-space:nowrap}
.liquid-hero .liq-page {
  --pad:clamp(24px,6.3cqw,168px); --vpad:clamp(24px,4.5svh,70px);
  --side:min(48.5cqw,76svh,calc(90svh - 112px),65rem);
  min-height:100svh; position:relative; overflow:hidden; isolation:isolate;
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr auto;
  padding:var(--vpad) var(--pad);
  background:
    radial-gradient(ellipse 58% 78% at 86% -4%,var(--mist),transparent 74%),
    radial-gradient(ellipse 52% 60% at 12% 122%,var(--mist),transparent),
    var(--base);
}
.liquid-hero .liq-head {
  position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;
  grid-column:1/-1;grid-row:1
}
.liquid-hero .liq-logo {
  display:flex;align-items:center;gap:.34em;font-size:clamp(20px,1.6cqw,30px);font-weight:750;
  letter-spacing:-.04em;line-height:1.2;min-width:0;overflow-wrap:anywhere
}
.liquid-hero .liq-logo svg {width:1.65em;height:auto}
.liquid-hero .liq-logo span span {color:var(--logo)}
.liquid-hero .liq-tools {display:flex;align-items:center;gap:10px}
.liquid-hero .liq-glass {
  border-radius:100px; background:var(--glass); box-shadow:var(--elevation);
  backdrop-filter:blur(16px) saturate(1.16); -webkit-backdrop-filter:blur(16px) saturate(1.16)
}
.liquid-hero .liq-circle {height:46px;width:46px}
.liquid-hero .liq-about {height:46px;padding:0 19px 0 23px;gap:18px;font-size:.9rem;font-weight:600}
.liquid-hero .liq-copy {
  grid-column:1;grid-row:2;
  align-self:center;justify-self:start;position:relative;
  padding:clamp(24px,5svh,76px) 0;z-index:1;max-width:100%;
}
.liquid-hero h1,.liquid-hero h2 {
  font:565 min(7.8cqw,max(5rem,13.8svh),9rem)/1.08 var(--type);
  letter-spacing:-.04em;color:var(--text);margin:0 0 0 -.061em;overflow-wrap:anywhere;text-wrap:balance;
}
.liquid-hero :is(h1,h2)>span {display:block;font:inherit;letter-spacing:inherit;color:inherit}
.liquid-hero .liq-flow {position:absolute;z-index:2;pointer-events:none;max-width:none;opacity:0}
.liquid-hero .liq-flow[data-flow] {opacity:min(1,calc(1.6 * var(--liquid-mix,1)))}
.liquid-hero .liq-flow[data-flow]+.liq-copy h1 {opacity:min(1,calc(1.6 - 1.6 * var(--liquid-mix,1)))}
.liquid-hero h1[style*="--sweep"] {
  background:linear-gradient(108deg,var(--text) calc(var(--sweep) - 18%),var(--accent) calc(var(--sweep) - 4%),var(--text) var(--sweep),var(--accent) calc(var(--sweep) + 6%),var(--text) calc(var(--sweep) + 18%));
  background-clip:text;color:transparent
}
.liquid-hero p {
  color:var(--sub);font-size:clamp(1rem,1.31cqw,1.4rem);line-height:1.55;letter-spacing:-.016em;
  font-weight:480;margin:0;text-wrap:pretty
}
.liquid-hero .liq-copy p {max-width:min(21em,37cqw);margin-top:clamp(24px,3.8svh,52px);text-wrap:balance}
.liquid-hero .liq-watch {
  gap:12px; margin-top:clamp(26px,4svh,54px);min-height:clamp(54px,4.1cqw,70px);
  padding:.8em 2em .8em 1.8em; color:var(--button);background:var(--button-plate);
  border-radius:100px;font-size:clamp(.95rem,1.09cqw,1.2rem);font-weight:680;letter-spacing:-.025em;
  box-shadow:0 1px 1px var(--sheen) inset,0 0 0 1px var(--edge),0 6px 25px var(--shadow)
}
.liquid-hero .liq-watch svg {transition:transform .28s cubic-bezier(.2,.74,.25,1)}
.liquid-hero .liq-watch span {display:block;text-box:trim-both cap alphabetic}
.liquid-hero .liq-copy .liq-error {font-size:.95rem;margin-top:12px}
.liquid-hero .liq-figure {
  grid-column:2;grid-row:2;align-self:center;justify-self:center;position:relative;
  width:var(--side); height:var(--side);user-select:none;-webkit-user-select:none
}
.liquid-hero .liq-halo,.liquid-hero .liq-scene,.liquid-hero .liq-touch {
  position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none
}
.liquid-hero .liq-halo {
  color:var(--gleam);width:154%;height:142%;opacity:calc(.44 + .52 * var(--aperture,1));transition:opacity .32s linear;
  background:radial-gradient(ellipse 44% 46% at 50% 52%,transparent 36%,color-mix(in srgb,var(--gleam) 10%,transparent) 58%,transparent 98%),
             radial-gradient(ellipse 46% 43% at 57% 46%,transparent 25%,var(--mist) 54%,transparent);
}
.liquid-hero .liq-halo:before,.liquid-hero .liq-halo:after {
  content:"";position:absolute;left:50%;transform:translateX(-50%);border-radius:50%;
}
.liquid-hero .liq-halo:before {
  bottom:12.7%;width:88%;height:7%;
  background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--gleam) 19%,transparent),transparent 90%);
  filter:blur(10px)
}
.liquid-hero .liq-halo:after {
  bottom:15.5%;width:46%;height:1.9%;
  background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--gleam) 40%,transparent),transparent);
  filter:blur(5px)
}
.liquid-hero[data-palette=light] .liq-halo:before {background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--steel) 32%,transparent),transparent 90%)}
.liquid-hero[data-palette=light] .liq-halo:after {background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--steel) 40%,transparent),transparent 90%)}
.liquid-hero .liq-stage {position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;filter:var(--finish)}
.liquid-hero .liq-page[data-stage] .liq-copy {z-index:1;transition:opacity .9s ease,translate .9s cubic-bezier(.16,.85,.2,1)}
.liquid-hero .liq-page[data-stage] .liq-flow {transition:opacity .9s ease}
/* While the 3D intro plays, the heading and its liquid lettering wait, then fade in. */
.liquid-hero .liq-page[data-intro] .liq-copy {opacity:0;translate:0 24px;pointer-events:none}
.liquid-hero .liq-page[data-intro] .liq-flow {opacity:0}
.liquid-hero .liq-skip {position:absolute;z-index:3;right:var(--pad);bottom:var(--vpad);min-height:44px;padding:0 20px;border-radius:100px;
  font-size:.85rem;font-weight:600;color:#fff;background:rgba(10,6,16,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.25);backdrop-filter:blur(10px)}
.liquid-hero .liq-scene {
  width:100%;height:100%;
}
.liquid-hero .liq-scene canvas {width:100%;height:100%;max-width:none;display:block;filter:var(--finish);transition:filter .55s ease}
.liquid-hero .liq-touch {
  width:85%;height:85%;border-radius:50%;cursor:ew-resize;pointer-events:auto;touch-action:pan-y pinch-zoom
}
.liquid-hero .liq-touch:active {cursor:grabbing}
.liquid-hero .liq-touch:disabled {cursor:default}
.liquid-hero .liq-materials {position:relative;grid-column:2;grid-row:3;justify-self:center}
.liquid-hero .liq-finishes {padding:5px 8px;display:flex;align-items:center}
.liquid-hero .liq-finish-name {
  font-size:.84rem;line-height:1.4;letter-spacing:-.015em;font-weight:575;min-width:6.1em;
  padding-inline:.85em;text-align:center;margin-left:.45em;border-left:1px solid var(--edge)
}
.liquid-hero .liq-finishes button {position:relative;width:44px;height:44px;border-radius:50%}
.liquid-hero .liq-finishes button:after {
  content:"";border:1px solid var(--text);border-radius:50%;position:absolute;inset:3px;opacity:0;transform:scale(.82);
  transition:opacity .3s,transform .3s
}
.liquid-hero .liq-finishes button[aria-pressed=true]:after {opacity:.85;transform:scale(1)}
.liquid-hero .liq-finishes button span {
  width:28px;height:28px;border-radius:50%;
  background:radial-gradient(ellipse 46% 17% at 30% 18%,var(--edge-light),transparent),
    radial-gradient(ellipse 56% 29% at 55% 90%,color-mix(in srgb,var(--edge-light) 55%,transparent),transparent),
    linear-gradient(147deg,var(--low),color-mix(in srgb,var(--steel) 56%,var(--high)) 18%,var(--edge-light) 32%,var(--high) 40%,var(--steel) 52%,var(--low) 55%,color-mix(in srgb,var(--steel) 37%,var(--high)) 78%,var(--steel));
  box-shadow:inset 0 1px 2px var(--edge-light),inset -1px -2px 4px var(--shadow),0 2px 5px var(--shadow);
  transition:transform .25s ease
}
.liquid-hero .liq-finishes button:nth-child(2) span {filter:sepia(.95) saturate(1.8) hue-rotate(-18deg)}
.liquid-hero .liq-finishes button:nth-child(3) span {filter:sepia(.73) saturate(2.2) hue-rotate(213deg)}
.liquid-hero .liq-exit {position:absolute;z-index:3;top:var(--vpad);right:var(--pad)}
.liquid-hero .liq-notes {
  background:none;border:none;padding:0;border-radius:24px;color:var(--text);width:min(448px,92vw);margin:auto;
  box-shadow:0 24px 90px var(--shadow);max-height:90svh;scrollbar-color:var(--sub) var(--base)
}
.liquid-hero .liq-notes::backdrop {background:color-mix(in srgb,var(--neutral) 48%,transparent);backdrop-filter:blur(12px)}
.liquid-hero .liq-sheet {
  position:relative;border-radius:inherit;padding:48px 36px 36px;background:var(--glass);background-color:var(--base)
}
.liquid-hero .liq-sheet h2 {font-size:clamp(2rem,10vw,3.4rem);margin-bottom:.6em}
.liquid-hero .liq-sheet p {font-size:1rem;margin-top:14px}
.liquid-hero .liq-sheet .liq-watch {font-size:.92rem;min-height:48px;margin-top:26px}
.liquid-hero .liq-sheet .liq-exit {top:16px;right:16px}
.liquid-hero[data-cinema=true] {position:fixed;inset:0;z-index:2147483600;height:100dvh}
.liquid-hero[data-cinema=true] .liq-page {min-height:0;height:100%;display:grid;grid-template-columns:1fr;grid-template-rows:1fr auto;--side:min(96cqw,calc(100dvh - var(--vpad) * 2 - 92px))}
.liquid-hero[data-cinema=true] :is(.liq-head,.liq-copy) {display:none}
.liquid-hero[data-cinema=true] .liq-figure {grid-column:1;grid-row:1}
.liquid-hero[data-cinema=true] .liq-materials {grid-column:1;grid-row:2}
@media(hover:hover){
  .liquid-hero button.liq-glass:hover {background-color:color-mix(in srgb,var(--text) 9%,transparent);transform:translateY(-1px)}
  .liquid-hero .liq-watch:hover {transform:translateY(-2px);box-shadow:0 8px 32px color-mix(in srgb,var(--accent) 19%,transparent)}
  .liquid-hero .liq-watch:hover svg {transform:scale(1.14)}
  .liquid-hero .liq-finishes button:hover span {transform:scale(1.09)}
}
.liquid-hero :is(button,a):not(.liq-touch):active {transform:scale(.97)}
@media(prefers-reduced-motion:no-preference){
  .liquid-hero .liq-copy :is(p,.liq-watch) {animation:liq-enter .82s cubic-bezier(.16,.85,.2,1) both}
  .liquid-hero .liq-scene canvas {animation:liq-develop 1.2s cubic-bezier(.21,.75,.23,1) backwards}
  .liquid-hero .liq-sheet {animation:liq-enter .32s ease-out}
}
@keyframes liq-enter {from{opacity:.48;translate:0 16px}to{opacity:1;translate:0 0}}
@keyframes liq-develop {from{opacity:.45;scale:.94}to{opacity:1;scale:1}}
@media(prefers-reduced-motion:reduce){.liquid-hero *,.liquid-hero *:after {transition:none!important}}

@container (max-width:1050px){
  .liquid-hero .liq-page {--pad:4.8cqw;--side:min(49cqw,72svh)}
  .liquid-hero .liq-copy p {max-width:min(23em,42cqw)}
}
@container (max-width:760px) or ((max-width:1080px) and (max-width:94svh)){
  .liquid-hero .liq-page {
    --pad:clamp(14px,5cqw,32px);--vpad:clamp(16px,3svh,32px);--side:max(184px,min(88cqw,44svh,calc(100svh - 390px)));
    grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr auto auto;
  }
  .liquid-hero .liq-logo {font-size:clamp(16px,4.7cqw,22px)}
  .liquid-hero .liq-tools {gap:8px}
  .liquid-hero .liq-about {padding:0 15px 0 17px;gap:10px;height:44px;font-size:.86rem}
  .liquid-hero .liq-circle {width:44px;height:44px}
  .liquid-hero .liq-figure {grid-column:1;grid-row:2}
  .liquid-hero .liq-copy {grid-column:1;grid-row:3;text-align:center;width:100%;padding:14px 0 0}
  .liquid-hero h1 {font-size:min(10.35cqw,4.65rem);line-height:1.11;word-spacing:.065em;margin:0 auto}
  .liquid-hero h1>span {display:inline}
  .liquid-hero .liq-copy p {font-size:1rem;max-width:22em;margin:14px auto 0;line-height:1.5}
  .liquid-hero .liq-watch {min-height:50px;font-size:.95rem;margin-top:clamp(16px,2.7svh,26px)}
  .liquid-hero .liq-materials {grid-column:1;grid-row:4;margin-top:clamp(24px,5svh,60px)}
  .liquid-hero .liq-finishes {padding:2px 4px}
  .liquid-hero .liq-finishes button span {width:25px;height:25px}
  .liquid-hero .liq-sheet {padding:64px 24px 30px}
}
@container (min-width:600px) and (max-width:1080px) and (max-width:94svh){
  .liquid-hero .liq-page {--side:max(184px,min(84cqw,51svh,calc(100svh - 416px)));--pad:6cqw;--vpad:3.5svh}
  .liquid-hero .liq-copy p {font-size:clamp(1rem,2.34cqw,1.3rem);max-width:24em}
  .liquid-hero .liq-materials {margin-top:3.6svh}
  .liquid-hero .liq-watch {min-height:54px;font-size:1.05rem}
}
@container (max-width:375px){
  .liquid-hero .liq-about svg {display:none}
  .liquid-hero .liq-about {padding:0 12px}
  .liquid-hero .liq-head {gap:6px}
}
@media(max-height:610px) and (orientation:landscape){
  @container (min-width:541px) {
    .liquid-hero .liq-page {--pad:4cqw;--vpad:14px;--side:min(47cqw,64svh,calc(100svh - 136px));grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr auto}
    .liquid-hero .liq-figure {grid-column:2;grid-row:2}
    .liquid-hero .liq-copy {grid-column:1;grid-row:2;text-align:left;padding:4px 0}
    .liquid-hero .liq-materials {grid-column:2;grid-row:3;margin:0}
    .liquid-hero .liq-copy p {display:none}
    .liquid-hero h1 {margin:0;font-size:min(8.15cqw,15.5svh);line-height:1.04}
    .liquid-hero h1>span {display:block}
    .liquid-hero .liq-watch {margin-top:21px;min-height:44px}
  }
  .liquid-hero[data-cinema=true] .liq-page {--side:min(93cqw,calc(100dvh - 110px))}
}
@media (max-height:710px) and (orientation:portrait) {
  .liquid-hero .liq-page {--side:min(78cqw,39svh)}
  .liquid-hero .liq-materials {margin-top:16px}
  .liquid-hero .liq-copy {padding-top:8px}
}
`;

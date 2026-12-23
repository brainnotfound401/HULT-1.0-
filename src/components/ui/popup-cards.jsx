"use client";
import { useEffect, useRef } from "react";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/**
 * Cards that stand up like the pages of a pop-up book. Each card lies flat on the floor, hinged at its bottom edge,
 * and as you scroll it into view it rises and stands, the cards going up one after another in a wave, overshooting
 * a touch and settling. Scroll back and they lie down again. Point at a standing card and it leans away from the
 * pointer, as if pressed. Works with any layout: the cards are your own markup, in your own grid.
 */
/**
 * @param {object} props
 * @param {React.ReactNode} props.children The cards. Each direct child is one card; lay them out with className (a grid,
 *   a flex row). Don't give the children a transform of their own. A child marked data-still is left alone and can read
 *   --rise, how far the cards have stood, 0 to 1.
 * @param {"left" | "center" | "random"} [props.order] Where the wave starts.
 * @param {number} [props.angle] How far the cards lie back before they stand, in degrees (90 is flat).
 * @param {number} [props.stagger] Delay between one card and the next, as a share of the stand.
 * @param {number} [props.bounce] Overshoot as they stand: 0 none, 1 a lively wobble.
 * @param {number} [props.span] How much of the screen you scroll while a card stands up.
 * @param {number} [props.dim] How much darker a card is while it lies flat: 0 not at all, 1 black.
 * @param {boolean} [props.together] Stand every card at the same scroll point, rather than row by row.
 * @param {string} [props.className]
 * @param {React.CSSProperties} [props.style]
 */
export function PopupCards({
  children,
  order = "left",
  angle = 82,
  stagger = 0.16,
  bounce = 0.5,
  span = 0.5,
  dim = 0.45,
  together = false,
  className = "",
  style,
}) {
  const host = useRef(null);
  const settings = useRef({ order, angle, stagger, bounce, span, dim, together });
  useEffect(() => {
    settings.current = { order, angle, stagger, bounce, span, dim, together };
  });
  useEffect(() => {
    const el = host.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cards = [];
    let raf = 0;
    let then = performance.now();
    let pointer = { x: -1e4, y: -1e4 };
    // Where each card sits with nothing moved, and its place in the wave.
    const measure = () => {
      const kids = [...el.children].filter((c) => c instanceof HTMLElement && !c.hasAttribute("data-still"));
      kids.forEach((k) => (k.style.transform = "none"));
      const box = el.getBoundingClientRect();
      const rects = kids.map((k) => k.getBoundingClientRect());
      const { order } = settings.current;
      const xs = rects.map((r) => (r.left + r.width / 2 - box.left) / Math.max(1, box.width));
      const shuffled = kids.map((_, i) => ((i * 7 + 3) % kids.length) / Math.max(1, kids.length - 1));
      cards = kids.map((k, i) => {
        const old = cards.find((c) => c.el === k);
        const rank = order === "center" ? Math.abs(xs[i] - 0.5) * 2 : order === "random" ? shuffled[i] : xs[i];
        return {
          el: k,
          top: rects[i].top - box.top,
          left: rects[i].left - box.left,
          w: rects[i].width,
          h: rects[i].height,
          delay: rank,
          side: xs[i] < 0.5 ? -1 : 1,
          x: old?.x ?? (reduced ? 1 : 0),
          v: old?.v ?? 0,
          lx: old?.lx ?? 0,
          ly: old?.ly ?? 0,
        };
      });
      kids.forEach((k) => {
        k.style.transformOrigin = "50% 100%";
        k.style.willChange = "transform";
        k.style.backfaceVisibility = "hidden";
      });
      el.style.perspective = `${Math.max(900, box.width * 1.2)}px`;
    };
    const frame = (now) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const { angle, stagger, bounce, span, dim, together } = settings.current;
      const vh = window.innerHeight;
      // Read where the host is now, every frame, so content above that changes height never leaves the cards stuck.
      const box = el.getBoundingClientRect();
      // A spring per card, a little under damped so it overshoots and settles.
      const k = 150;
      const c = 2 * Math.sqrt(k) * (1 - bounce * 0.62);
      let rise = 0;
      let moving = false;
      for (const card of cards) {
        // The card starts to stand as its upper part comes up past the bottom of the screen, and is up by the time
        // that has travelled `span` of the screen, so even a tall card stands while you can see it.
        const line = together ? box.top + box.height * 0.3 : box.top + card.top + card.h * 0.3;
        const raw = (vh - line) / (vh * span);
        const target = reduced ? 1 : clamp(raw * (1 + stagger * 2) - card.delay * stagger * 2);
        if (reduced) card.x = 1;
        else {
          if (Math.abs(target - card.x) > 1e-3 || Math.abs(card.v) > 1e-3) moving = true;
          // Substeps keep the spring steady on slow frames.
          for (let s = 0, n = Math.ceil(dt / 0.008); s < n; s++) {
            const h = dt / n;
            card.v += (k * (target - card.x) - c * card.v) * h;
            card.x += card.v * h;
          }
        }
        const x = clamp(card.x, -0.1, 1.2);
        rise += clamp(x) / Math.max(1, cards.length);
        // Lean away from the pointer, when standing. Its resting box is measured once, so nothing here reads layout.
        const left = box.left + card.left;
        const top = box.top + card.top;
        const over =
          x > 0.9 && pointer.x > left && pointer.x < left + card.w && pointer.y > top && pointer.y < top + card.h;
        const nx = over ? ((pointer.x - left) / card.w) * 2 - 1 : 0;
        const ny = over ? ((pointer.y - top) / card.h) * 2 - 1 : 0;
        if (Math.abs(nx - card.lx) + Math.abs(ny - card.ly) > 1e-3) moving = true;
        const e = 1 - Math.exp(-dt * 7);
        card.lx += (nx - card.lx) * e;
        card.ly += (ny - card.ly) * e;
        const lying = 1 - x;
        // Pressed where you point: that side gives a little.
        const rx = angle * lying - card.ly * 5;
        const ry = card.side * 10 * lying + card.lx * 6;
        const rz = card.side * -3 * lying;
        const ty = card.h * 0.35 * clamp(lying);
        card.el.style.transform = `translateY(${ty.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        card.el.style.filter = dim > 0 ? `brightness(${(1 - dim * (1 - clamp(x))).toFixed(3)})` : "";
      }
      el.style.setProperty("--rise", rise.toFixed(3));
      // Rest once every card has settled, or when off screen; a scroll, the pointer or a resize wakes it.
      if (visible && moving && !reduced) raf = requestAnimationFrame(frame);
      else running = false;
    };
    let running = false;
    let visible = true;
    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        wake();
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    addEventListener("scroll", wake, { passive: true });
    let timer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        measure();
        wake();
      }, 100);
    });
    ro.observe(el);
    ro.observe(document.documentElement);
    measure();
    // Fonts and images above can move the cards after the first measure.
    document.fonts.ready.then(measure);
    window.addEventListener("load", measure);
    wake();
    const onMove = (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = { x: -1e4, y: -1e4 };
      wake();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("scroll", wake);
      clearTimeout(timer);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("load", measure);
    };
  }, []);
  return (
    <div ref={host} className={className} style={{ perspectiveOrigin: "50% -40%", "--rise": 0, ...style }}>
      {children}
    </div>
  );
}
export default PopupCards;

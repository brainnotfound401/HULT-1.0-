import { useEffect, useRef } from "react";
import { createSculpture } from "@/components/ui/trophy-sculpture";
import logo from "../assets/ef-hult-prize-logo.png";
/**
 * A slowly turning trophy and the EF Hult Prize logo that stay put behind the team screens while they scroll past.
 * The trophy keeps turning while it is on screen, and rests when scrolled away to save battery.
 */
export function TeamBackdrop() {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    let sculpture;
    try {
      sculpture = createSculpture(el, window.innerWidth < 700 ? "low" : "high");
    } catch {
      el.hidden = true;
      return;
    }
    let frame = 0,
      visible = false;
    // The finished trophy; the clock only turns it (about 22 degrees a second).
    const draw = (now = 2200) => {
      frame = 0;
      sculpture.render((now / 1000) * 8, 1);
      if (visible) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth) return;
      sculpture.resize(el.clientWidth, el.clientHeight);
      draw(performance.now());
    });
    ro.observe(el);
    // On screen or not, worked out from where the trophy is, so it never depends on how the page is embedded.
    const check = () => {
      const r = el.getBoundingClientRect();
      visible = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
      if (visible) wake();
    };
    const io = new IntersectionObserver(check);
    io.observe(el);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    const keepTurning = setInterval(check, 1000);
    check();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      clearInterval(keepTurning);
      sculpture.dispose();
    };
  }, []);
  return (
    <div className="team-backdrop" aria-hidden="true">
      <div className="team-backdrop-pin">
        <div className="team-trophy-glow" />
        <canvas ref={canvas} className="team-trophy" />
        <img src={logo} alt="" className="team-logo" />
      </div>
    </div>
  );
}

import { useState } from "react";
import { Menu, X } from "lucide-react";
import logo from "../assets/ef-hult-prize-lockup.png";
const links = [
  { href: "#about", label: "About" },
  { href: "#journey", label: "Journey" },
  { href: "#team", label: "Our team" },
  { href: "#campus", label: "On campus" },
];
export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* The top bar stays pinned while the page scrolls. */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#05050a]/80 backdrop-blur-md">
        <nav className="mx-auto flex min-h-[var(--nav-h)] max-w-6xl flex-wrap items-center justify-between gap-x-4 px-5 py-3">
          <a href="#" className="flex items-center gap-3" aria-label="EF Hult Prize, Bennett University: home">
            <img src={logo} alt="" className="h-9 w-auto" />
            <span className="flex flex-col border-l border-white/25 pl-3 leading-none">
              <span className="text-lg font-bold tracking-tight text-white">Bennett</span>
              <span className="mt-1 text-[10px] font-semibold tracking-[0.2em] text-pink uppercase">University</span>
            </span>
          </a>
          <button
            type="button"
            className="md:hidden"
            aria-expanded={open}
            aria-label="Menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <div
            className={`${open ? "flex" : "hidden"} w-full flex-col items-start gap-5 pt-4 pb-2 text-sm md:flex md:w-auto md:flex-row md:items-center md:p-0`}
          >
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="text-white/80 hover:text-white">
                {l.label}
              </a>
            ))}
            <a
              href="https://www.hultprize.org/register"
              className="rounded-full border border-pink px-5 py-2.5 font-semibold text-pink uppercase hover:bg-pink hover:text-black"
            >
              Register
            </a>
          </div>
        </nav>
      </header>
    </>
  );
}

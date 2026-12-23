const links = [
  ["Official website", "https://www.hultprize.org/"],
  ["How it works", "https://www.hultprize.org/how-it-works"],
  ["Instagram", "https://www.instagram.com/hultprize/"],
  ["LinkedIn", "https://www.linkedin.com/company/hult-prize-foundation/"],
];
export function Footer() {
  return (
    <footer className="border-t border-white/10 px-5 py-12">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 md:flex-row">
        <div>
          <p className="text-xl font-semibold">Hult Prize at Bennett University</p>
          <p className="mt-2 text-sm text-white/60">Contact: [TEAM EMAIL]</p>
        </div>
        <ul className="flex flex-wrap gap-6 text-sm text-white/70">
          {links.map(([label, href]) => (
            <li key={href}>
              <a href={href} className="hover:text-white">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

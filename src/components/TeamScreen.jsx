import { PopupCards } from "@/components/ui/popup-cards";
// Column where each card starts in a 6 column grid, so every row sits in the centre.
const starts = { 1: [3], 2: [2, 4], 3: [1, 3, 5] };
export function TeamScreen({ id, title, rows }) {
  return (
    <section
      id={id}
      aria-label={`${title} team`}
      className="team-screen"
      data-rows={rows.length}
      style={{ "--rows": rows.length }}
    >
      <p className="text-xs tracking-[0.25em] text-pink uppercase">Meet our team</p>
      <h2 className="mt-1 mb-4 text-3xl font-light md:text-4xl">{title}</h2>
      <PopupCards order="center" together stagger={0.06} span={0.35} dim={0.5} className="team-grid">
        {rows.flatMap((row, r) =>
          row.map((m, i) => (
            <figure
              key={`${r}-${i}`}
              className="team-card"
              style={{ gridColumn: `${starts[row.length][i]} / span 2`, gridRow: r + 1 }}
            >
              <img src={m.photo} alt="" />
              <figcaption>
                <strong>{m.name}</strong>
                <span>{m.role}</span>
              </figcaption>
            </figure>
          )),
        )}
      </PopupCards>
    </section>
  );
}

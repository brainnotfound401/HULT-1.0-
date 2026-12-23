import { useState } from "react";
import { TeamScreen } from "@/components/TeamScreen";
import Hero from "@/components/LiquidHero";
import { TeamBackdrop } from "@/components/TeamBackdrop";
import { teams } from "@/data/teams";
const tabs = {
  Students: {
    title: "Bring an idea. Leave with a startup.",
    text: "Form a team, pick a real problem and build a business that solves it. The campus round is your first step.",
    points: [
      "Find teammates on campus",
      "Get feedback on your pitch",
      "Compete for a place at Nationals",
      "Work toward $1M in seed funding",
    ],
  },
  Partners: {
    title: "Back the next changemakers.",
    text: "Mentors, sponsors and faculty help student teams move faster.",
    points: ["Mentor a student team", "Judge a campus pitch", "Sponsor an event", "Support the chapter"],
  },
};
const pillars = [
  [
    "Idea",
    "Start with a problem you care about. Teams often build around one of the UN Sustainable Development Goals.",
  ],
  ["Build", "Test your market, make a first version and learn from mentors along the way."],
  ["Pitch", "Show your startup to judges, first on campus and then on bigger stages."],
];
const stats = [
  ["130+", "participating countries"],
  ["50K+", "entrepreneurs"],
  ["200K+", "annual participants"],
];
const rounds = [
  ["Sept to Feb", "Qualifiers", "Pitch on campus or apply online."],
  ["April to May", "Nationals", "National competition or online selection."],
  ["June to July", "Digital Incubator", "Mentors help you build your first product."],
  ["August", "Global Accelerator", "A month of mentorship near London."],
  ["September", "Global Finals", "Pitch for the $1M prize."],
];
export default function Home() {
  const [tab, setTab] = useState("Students");
  const current = tabs[tab];
  return (
    <>
      <Hero />

      <div className="overflow-hidden border-y border-white/10 py-6" aria-hidden="true">
        <div className="marquee flex w-max text-4xl font-light whitespace-nowrap md:text-6xl">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="pr-12">
              Build what the world needs <span className="text-pink">✦</span>
            </span>
          ))}
        </div>
      </div>

      <section id="about" className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="mx-auto max-w-3xl text-center text-3xl leading-tight font-light md:text-5xl">
          The world's largest student startup competition
        </h2>
        <div className="mt-10 flex justify-center gap-3">
          {Object.keys(tabs).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className="rounded-full border border-white/20 px-6 py-3 text-sm aria-pressed:border-pink aria-pressed:bg-pink aria-pressed:font-semibold aria-pressed:text-black"
            >
              For {name.toLowerCase()}
            </button>
          ))}
        </div>
        <div className="mt-10 grid gap-10 rounded-[2rem] border border-white/10 bg-white/[0.03] p-8 md:grid-cols-2 md:p-12">
          <div>
            <h3 className="text-2xl font-medium md:text-3xl">{current.title}</h3>
            <p className="mt-5 font-light text-white/70">{current.text}</p>
          </div>
          <ul className="divide-y divide-white/10">
            {current.points.map((p) => (
              <li key={p} className="py-4">
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {pillars.map(([title, text]) => (
            <article
              key={title}
              className="rounded-[2rem] border border-white/10 p-8 transition hover:-translate-y-1 hover:border-pink"
            >
              <h3 className="text-3xl font-light text-pink">{title}</h3>
              <p className="mt-5 text-sm leading-7 text-white/70">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="stars border-y border-white/10">
        <dl className="mx-auto grid max-w-6xl gap-12 px-5 py-20 text-center md:grid-cols-3">
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="mt-3 text-white/60">{label}</dt>
              <dd className="text-6xl font-light">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="journey" className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="text-3xl font-light md:text-5xl">Your journey, round by round</h2>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {rounds.map(([when, name, text], i) => (
            <li key={name} className="rounded-3xl bg-white/[0.05] p-6">
              <p className="text-xs font-semibold text-pink">{when}</p>
              <h3 className="mt-4 text-lg font-medium">
                {i + 1}. {name}
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/60">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="team-zone">
        <TeamBackdrop />
        {teams.map((t, i) => (
          <TeamScreen key={t.title} id={i === 0 ? "team" : undefined} {...t} />
        ))}
      </div>

      <section id="campus" className="px-5 py-24">
        <div className="mx-auto max-w-6xl rounded-[2.5rem] bg-linear-to-br from-[#00648f] via-[#2b3184] to-[#c4156f] px-6 py-20 text-center">
          <h2 className="text-3xl font-light md:text-5xl">Your journey starts at Bennett</h2>
          <p className="mx-auto mt-6 max-w-xl text-white/85">
            Next campus event: [EVENT DATE] at [VENUE]. Teams need 2 to 4 enrolled students, each 18 or older by 28
            February 2027.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <a
              href="https://www.hultprize.org/register"
              className="rounded-full bg-white px-8 py-4 text-sm font-semibold text-black uppercase"
            >
              Register
            </a>
            <a href="#team" className="rounded-full border border-white px-8 py-4 text-sm font-semibold uppercase">
              Meet our team
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

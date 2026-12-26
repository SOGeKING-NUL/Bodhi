import type { Metadata } from "next";
import Link from "next/link";
import { ThemeSwitch } from "./_theme/ThemeSwitch";
import "./lab.css";

export const metadata: Metadata = { title: "Bodhi: the design" };

// Scaffolding: the way into the design. The real site uses the same parts with real data; these screens use made-up data so every state can be seen without a server.
const GROUPS: { id: string; name: string; idea: string; links: [string, string][] }[] = [
  {
    id: "site", name: "The real site", idea: "What ships. Past the landing it needs the server running.",
    links: [["/", "Landing"], ["/example", "Example report"], ["/home", "Home"], ["/interview", "Interview setup"], ["/discussion", "Discussion setup"]],
  },
  {
    id: "system", name: "The design system", idea: "Every part in one place, and the eleven people.",
    links: [["/lab/cabin/kit", "UI kit"], ["/lab/cabin/people", "People"]],
  },
  {
    id: "screens", name: "Screens with made-up data", idea: "Each has a switch at the bottom left for its states: loading, empty, error, paused and the rest.",
    links: [
      ["/lab/cabin", "Landing"], ["/lab/cabin/home", "Home"], ["/lab/cabin/interview", "Interview setup"], ["/lab/cabin/discussion", "Discussion setup"],
      ["/lab/cabin/session", "Interview room"], ["/lab/cabin/gd", "Discussion room"], ["/lab/cabin/report", "Interview report"], ["/lab/cabin/report/gd", "Discussion report"],
    ],
  },
];

export default function Lab() {
  return (
    <main className="lab">
      <header>
        <h1>Cabin</h1>
        <ThemeSwitch />
      </header>
      <p>An office you walk into: the interviewer comes in, sits down and turns the laptop to you, and at the end your evaluation sheet is stamped. Day, dusk or night at the top right.</p>

      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={g.id}>
          <div className="lab-head">
            <h2 id={g.id}>{g.name}</h2>
            <p>{g.idea}</p>
          </div>
          <ul className="lab-links">{g.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
        </section>
      ))}
    </main>
  );
}

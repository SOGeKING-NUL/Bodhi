import type { Metadata } from "next";
import Link from "next/link";
import { ThemeSwitch } from "./_theme/ThemeSwitch";
import "./lab.css";

export const metadata: Metadata = { title: "Bodhi: the design" };

// Scaffolding: the way into the design being built. Cabin is the product; Admit stays as the source of its paperwork.
const DIRECTIONS = [
  { slug: "cabin", name: "Cabin", idea: "The product. A model of an office: the interviewer walks in, sits down and turns the laptop to you. At the end your evaluation sheet is stamped." },
  { slug: "admit", name: "Admit", idea: "Where the paperwork comes from: the admit card and the stamped evaluation sheet that Cabin now borrows." },
];
const SHOTS = [["", "landing", "Landing"], ["/session", "session", "Interview room"], ["/report", "report", "Report"]];
const PAGES = [
  ["/kit", "UI pack"], ["/home", "Home"], ["/interview", "Interview setup"], ["/discussion", "Discussion setup"], ["/gd", "Discussion room"], ["/report/gd", "Discussion report"],
];

export default function Lab() {
  return (
    <main className="lab">
      <header>
        <h1>Cabin, with Admit&apos;s paperwork</h1>
        <ThemeSwitch />
      </header>
      <p>Click a picture to open that screen, then click through from there. Try the colour options at the bottom right of any page, and light or dark at the top. The people, scores and conversations are made up, and nothing here talks to the server. The pictures below are from the first green version.</p>

      <p><Link href="/lab/figures" style={{ color: "var(--b-green)", fontWeight: 600, textDecoration: "underline" }}>Compare the four routes to the human figures</Link></p>

      {DIRECTIONS.map((d) => (
        <section key={d.slug} aria-labelledby={d.slug}>
          <div className="lab-head">
            <h2 id={d.slug}>{d.name}</h2>
            <p>{d.idea}</p>
          </div>
          <ul className="lab-shots">
            {SHOTS.map(([path, file, label]) => (
              <li key={file}>
                <Link href={`/lab/${d.slug}${path}`}>
                  <span className="lab-shot" style={{ backgroundImage: `url(/lab/${d.slug}-${file}.jpg)` }} />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="lab-links">{PAGES.map(([path, label]) => <li key={path}><Link href={`/lab/${d.slug}${path}`}>{label}</Link></li>)}</ul>
        </section>
      ))}
    </main>
  );
}

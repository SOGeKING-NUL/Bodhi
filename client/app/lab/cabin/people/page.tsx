"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./people.css";
import { TREATMENT, TREATMENTS, type Face } from "../_people/face";
import { loadManifest, type Manifest, type Pose } from "../_people/load";
import { AppShell, Button, INTERVIEWERS, PEERS, PEOPLE, Peg, Segmented, type PegId } from "../_ui";
import { newSpin, VIEWS } from "./spin";

const Turntable = dynamic(() => import("./Sheets").then((m) => m.Turntable), { ssr: false });
const Turnaround = dynamic(() => import("./Sheets").then((m) => m.Turnaround), { ssr: false });
const Faces = dynamic(() => import("./Sheets").then((m) => m.Faces), { ssr: false });
const Treatments = dynamic(() => import("./Sheets").then((m) => m.Treatments), { ssr: false });
const TreatmentsSmall = dynamic(() => import("./Sheets").then((m) => m.TreatmentsSmall), { ssr: false });
const Softer = dynamic(() => import("./Sheets").then((m) => m.Softer), { ssr: false });
const SofterAtDesk = dynamic(() => import("./Sheets").then((m) => m.SofterAtDesk), { ssr: false });

const POSES = [{ value: "standing", label: "Standing" }, { value: "seated", label: "Seated" }] as const;
const FACES = [{ value: "calm", label: "At rest" }, { value: "speak", label: "Speaking" }, { value: "think", label: "Thinking" }] as const;
const TURN = Math.PI * 2;
const CAST: PegId[] = [...INTERVIEWERS, "moderator", ...PEERS];
/** A woman, a man, a woman, a man: for telling them apart by outline. */
const LINE_UP: PegId[] = ["priya", "rajesh", "meenakshi", "arjun", "meera", "aarav", "ananya", "kabir", "sana", "dev", "moderator"];
/** What makes each of them themselves, before the nameplate says so. */
const WEARS: Record<PegId, string> = {
  priya: "Rose saree with a zari border, a full low bun, jhumkas, gold bangles, a bindi, and a file in the crook of her arm.",
  rajesh: "Teal checked shirt with the sleeves folded, square glasses, a side parting, a pen in the pocket.",
  arjun: "Violet hoodie, hands in the pouch, headphones round his neck, a quiff and a day's stubble.",
  meenakshi: "Leaf-green handloom saree, a long braid over one shoulder, round glasses, ear studs, a bindi.",
  moderator: "Bone kurta under a dark sleeveless jacket, grey hair and moustache, a lanyard, hands behind his back.",
  aarav: "Sky shirt, a backpack with one hand on the strap, hair falling over the forehead.",
  kabir: "Ochre khadi kurta, a full beard, a notebook held to the chest.",
  dev: "Plum checked shirt, curls, both hands in his pockets.",
  meera: "Rose kurti, a knot of hair on top, ear studs, a thin chain, a notebook.",
  ananya: "Teal kurti, a fringe and a bun behind one ear, jhumkas, bangles, a backpack.",
  sana: "Leaf kurti, long open hair over both shoulders, a thin chain, a notebook.",
};
const NOT_YET = [
  "Fingers. A hand is a mitten of clay with a thumb, and the lines between the fingers are paint. A thin chain at the neck is paint too.",
  "Motion beyond the head. A figure nods, tilts and turns its head; hair and cloth do not move.",
  "Only Priya is drawn live in the opening scene. Everyone else appears as pictures taken from their figurine.",
  "Priya's file when she sits. She holds it standing and it is gone once she is in the chair.",
];
/** The women whose softer face is made so far, and what changed on each besides the head they share. */
const SOFTER: { id: PegId; own: string }[] = [
  { id: "priya", own: "The longer oval of the two, with longer almond eyes, a clear arch to the brow, a slim nose, a parting in the middle, a full low bun and jhumkas with a bell." },
  { id: "meenakshi", own: "Rounder and shorter in the face, with fuller cheeks, a heavier lid, fuller and straighter brows, a broader nose, a fuller lower lip, a parting to one side, the first grey in her hair, and light gold glasses that sit below her brows." },
];
const PAIRS = ["Today", "Softer", "Today, turned", "Softer, turned"];
/** Priya's three meshes before this pass, in KB, as they were sent to the browser. */
const BEFORE = 1536;

/** How far round the figure has been turned, as a whole number of degrees from the front. */
const degrees = (angle: number) => Math.round((((-angle % TURN) + TURN) % TURN) * (360 / TURN)) % 360;
const kb = (bytes: number) => Math.round(bytes / 1024);

export default function People() {
  const [who, setWho] = useState<PegId>("priya");
  const [pose, setPose] = useState<Pose>("standing");
  const [face, setFace] = useState<Face>("calm");
  const [turned, setTurned] = useState(() => degrees(newSpin().angle));
  const [baked, setBaked] = useState<Manifest | null>(null);
  const [pictures, setPictures] = useState<Record<string, number>>({});
  const table = useRef(newSpin()), last = useRef({ x: 0, t: 0 });

  useEffect(() => {
    loadManifest().then(setBaked, () => {});
    fetch("/people/pic/sizes.json", { cache: "no-cache" }).then((r) => r.json()).then(setPictures, () => {});
  }, []);
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)"), read = () => { table.current.still = calm.matches; };
    read();
    calm.addEventListener("change", read);
    return () => calm.removeEventListener("change", read);
  }, []);

  /** Turn the figure to an angle by the shorter way round. */
  const go = (angle: number) => {
    const spin = table.current;
    spin.to = angle + TURN * Math.round((spin.angle - angle) / TURN);
    setTurned(degrees(angle));
    spin.wake();
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(table.current, { held: true, to: null, speed: 0 });
    last.current = { x: e.clientX, t: e.timeStamp };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const spin = table.current;
    if (!spin.held) return;
    const by = (e.clientX - last.current.x) * 0.012, dt = Math.max(e.timeStamp - last.current.t, 1) / 1000;
    spin.angle += by;
    spin.speed = spin.speed * 0.6 + (by / dt) * 0.4;
    last.current = { x: e.clientX, t: e.timeStamp };
    spin.wake();
  };
  const up = () => {
    const spin = table.current;
    if (!spin.held) return;
    spin.held = false;
    setTurned(degrees(spin.angle));
    spin.wake();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const spin = table.current, step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (e.key === "Home") go(0);
    else if (step) go((spin.to ?? spin.angle) + (step * Math.PI) / 8);
    else return;
    e.preventDefault();
  };

  const first = PEOPLE[who].first, size = (name?: string) => (name && baked?.meshes[name]?.bytes) || 0;
  const weights = baked ? CAST.filter((id) => baked.people[id]).map((id) => {
    const p = baked.people[id], parts = [size(p.head), size(p.poses.standing?.body), size(p.poses.seated?.body)];
    return { id, parts, total: parts.reduce((a, b) => a + b, 0) };
  }) : [];
  const heaviest = Math.max(0, ...weights.map((w) => w.total)), shots = Object.values(pictures);
  return (
    <AppShell>
      <div className="c-stage pp">
        <section className="pp-cover" aria-labelledby="pp-h">
          <div>
            <p className="c-plate-type c-faint">The cast, in clay</p>
            <h1 id="pp-h" className="c-title">Eleven people, one clay</h1>
            <p className="c-lead">
              Everyone in Bodhi is now a hand-painted clay figurine, the kind set out on steps for Golu. They are sculpted from one body and one head, so they are a family,
              and told apart by build, age, clothes, hair and what they carry.
            </p>
            <div className="pp-knobs">
              <div>
                <span id="pp-who">Who</span>
                <div className="pp-who" role="group" aria-labelledby="pp-who">
                  {CAST.map((id) => (
                    <button key={id} type="button" aria-pressed={id === who} aria-label={PEOPLE[id].name} onClick={() => setWho(id)}><Peg who={id} size={32} /></button>
                  ))}
                </div>
              </div>
              <div className="pp-pair">
                <div><span>Pose</span><Segmented label="Pose" options={POSES} value={pose} onChange={setPose} /></div>
                <div><span>Face</span><Segmented label="Face" options={FACES} value={face} onChange={setFace} /></div>
              </div>
              <div>
                <span>Turn to</span>
                <div className="pp-turns">{VIEWS.map(([name, angle]) => <Button key={name} kind="secondary" size="sm" onClick={() => go(angle)}>{name}</Button>)}</div>
              </div>
            </div>
          </div>
          <div>
            <div
              className="pp-table" role="slider" tabIndex={0} aria-label={`Turn ${first}`} aria-valuemin={0} aria-valuemax={359} aria-valuenow={turned} aria-valuetext={`${turned} degrees from the front`}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
            >
              <Turntable table={table} who={who} pose={pose} face={face} />
            </div>
            <p className="pp-hint c-small c-faint">{PEOPLE[who].name}. Drag to turn, or use the arrow keys.</p>
          </div>
        </section>

        <section className="pp-part" aria-labelledby="pp-softer">
          <header>
            <h2 id="pp-softer" className="c-heading">Softer faces</h2>
            <p className="c-muted">
              The women&rsquo;s faces read as hard: a man&rsquo;s skull with the jaw narrowed. These two are sculpted again on a skull of their own. The lower face is shorter,
              the forehead stands upright under a higher hairline, the cheekbones are wider than the temples, and one curve runs from the cheek to a small round chin.
              The eyes are open and at rest, the brows stand clear of them in a soft arch, the mouth is a smile that has not begun, and nothing painted has a hard edge.
              The hair lies close with no rim, shows the ear, and is parted with a line of scalp. The neck is shorter and widens into the shoulders, the blouse stops where it begins,
              and she holds her head up a little, to look at whoever sits across the desk. Skin and clothes are as they were.
              Nothing else on the site uses these heads or bodies yet: in every pair today&rsquo;s face comes first.
            </p>
          </header>
          {SOFTER.map(({ id, own }) => (
            <figure key={id} className="pp-figure">
              <div className="pp-faces" data-n="4"><Softer who={id} /></div>
              <p className="pp-names" data-n="4" data-full="" aria-hidden>{PAIRS.map((name) => <span key={name}>{name}</span>)}</p>
              <figcaption className="pp-own c-small c-muted"><strong>{PEOPLE[id].first}.</strong> {own}</figcaption>
            </figure>
          ))}
          <figure className="pp-figure">
            <div className="pp-desks"><SofterAtDesk people={SOFTER.map((s) => s.id)} /></div>
            <figcaption className="c-small c-faint">Across a desk, where an interviewer is mostly seen: {SOFTER.map(({ id }) => `${PEOPLE[id].first} today, then softer`).join("; ")}.</figcaption>
          </figure>
        </section>

        <section className="pp-part" aria-labelledby="pp-faces">
          <header>
            <h2 id="pp-faces" className="c-heading">Three faces to choose from</h2>
            <p className="c-muted">
              The head is an adult&rsquo;s now: smaller eyes at mid-height under a brow ridge, a nose with a bridge, two lips, cheekbones and a jaw, all in clay.
              What is left to choose is how the eyes are painted. {TREATMENTS.find((t) => t.id === TREATMENT)?.letter} is in use everywhere until one is picked.
            </p>
          </header>
          <figure className="pp-figure">
            <div className="pp-faces"><Treatments who="priya" /></div>
            <figcaption className="pp-treats">
              {TREATMENTS.map((t) => (
                <div key={t.id} data-on={t.id === TREATMENT ? "" : undefined}>
                  <p className="pp-letter">{t.letter}<span>{t.name}{t.id === TREATMENT ? ", in use" : ""}</span></p>
                  <p>{t.differs}</p>
                </div>
              ))}
            </figcaption>
          </figure>
          <figure className="pp-figure pp-aside">
            <div className="pp-faces"><Treatments who="priya" turned={-0.6} /></div>
            <div className="pp-small"><TreatmentsSmall who="priya" /></div>
            <figcaption className="c-small c-faint">Left: the same three, turned. Right: the same three at the size of the interviewer shelf, where the eye is a few pixels wide.</figcaption>
          </figure>
        </section>

        <section className="pp-part" aria-labelledby="pp-outline">
          <header>
            <h2 id="pp-outline" className="c-heading">Told apart by outline</h2>
            <p className="c-muted">
              The women and the men are built on different bones. She has narrow sloping shoulders, a waist, hips, slim arms and a slim neck, and stands with her weight on one hip;
              he has broad square shoulders, a straight trunk and a thick neck. The test is the second row: the same eleven filled in black, with no face, colour or cloth to go by.
              Five are women and six are men.
            </p>
          </header>
          <div className="pp-lineup" role="img" aria-label={`In order: ${LINE_UP.map((id) => PEOPLE[id].first).join(", ")}.`}>{LINE_UP.map((id) => <Peg key={id} who={id} size={120} />)}</div>
          <div className="pp-lineup pp-outline" role="img" aria-label="The same eleven figures as black outlines.">{LINE_UP.map((id) => <Peg key={id} who={id} size={120} />)}</div>
          <p className="pp-names" data-n="11" aria-hidden>{LINE_UP.map((id) => <span key={id}>{PEOPLE[id].first}</span>)}</p>
        </section>

        <section className="pp-part" aria-labelledby="pp-cast">
          <header>
            <h2 id="pp-cast" className="c-heading">Everyone</h2>
            <p className="c-muted">Four interviewers, the moderator and six students. These are pictures taken from the figurines, the same ones every screen uses in place of the old flat pegs.</p>
          </header>
          <ul className="pp-cast">
            {CAST.map((id) => (
              <li key={id} className="c-hops">
                <Peg who={id} size={120} />
                <p className="pp-name">{PEOPLE[id].name}</p>
                <p className="c-small c-muted">{WEARS[id]}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="pp-part" aria-labelledby="pp-round">
          <header>
            <h2 id="pp-round" className="c-heading">{first}, all the way round</h2>
            <p className="c-muted">Standing is how a person walks in. Seated is how they sit: an interviewer with forearms on the desk, everyone else with hands on their knees. Pick someone else at the top of the page.</p>
          </header>
          {POSES.map(({ value, label }) => (
            <figure key={value} className="pp-figure">
              <div className="pp-sheet"><Turnaround who={who} pose={value} /></div>
              <figcaption className="pp-names" data-n="4">{VIEWS.map(([name]) => <span key={name}>{label}, {name.toLowerCase()}</span>)}</figcaption>
            </figure>
          ))}
        </section>

        <section className="pp-part" aria-labelledby="pp-near">
          <header>
            <h2 id="pp-near" className="c-heading">What a face does</h2>
            <p className="c-muted">{first} nods while speaking and looks up and away when thinking. The mouth and the eyes are repainted; the clay stays as it is.</p>
          </header>
          <figure className="pp-figure">
            <div className="pp-faces"><Faces who={who} /></div>
            <figcaption className="pp-names" data-n="3">{FACES.map((f) => <span key={f.value}>{f.label}</span>)}</figcaption>
          </figure>
        </section>

        <section className="pp-part pp-ledger" aria-labelledby="pp-built">
          <div>
            <h2 id="pp-built" className="c-heading">What it weighs</h2>
            <p className="c-muted">
              A person is three meshes: a head, a standing body and a seated body. Before this pass Priya alone was {BEFORE.toLocaleString("en-IN")} KB.
              {heaviest > 0 && ` The heaviest person is now ${kb(heaviest)} KB, and a page fetches only the body it shows first.`}
              {shots.length > 0 && ` The ${shots.length} pictures come to ${kb(shots.reduce((a, b) => a + b, 0))} KB in all; a screen loads the few it shows.`}
            </p>
            <table>
              <thead><tr><th scope="col">Person</th><th scope="col">Head</th><th scope="col">Standing</th><th scope="col">Seated</th><th scope="col">All three</th></tr></thead>
              <tbody>
                {weights.map(({ id, parts, total }) => <tr key={id}><th scope="row">{PEOPLE[id].first}</th>{parts.map((b, i) => <td key={i}>{kb(b)}</td>)}<td>{kb(total)} KB</td></tr>)}
              </tbody>
            </table>
          </div>
          <div>
            <h2 className="c-heading">What is not done</h2>
            <ul>{NOT_YET.map((line) => <li key={line}>{line}</li>)}</ul>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

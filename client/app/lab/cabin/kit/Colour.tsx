"use client";

import type { ReactNode } from "react";
import { TIMES, type Theme } from "../../_theme/useTheme";
import { INTERVIEW_REPORT } from "../_data";
import { Marks, Stamp } from "../_paper/pen";
import { Paper } from "../_paper/sheet";
import { Button, Checkbox, DeskScene, ErrorNote, HoldConfirm, LevelDots, Nameplate, PAINT, PEOPLE, Peg, Toggle, type PegId } from "../_ui";
import { Chapter, contrast, Lit, type ReadColour } from "./parts";

const CLOTHS = ["rose", "teal", "violet", "leaf", "sky", "ochre", "plum", "bone"] as const;
const wearer = (hex: string) => (Object.keys(PEOPLE) as PegId[]).find((id) => PEOPLE[id].paint === hex)!;

/** name in the palette, what it is for, and the ink that is set on it: of two, the one that reads better at that time of day */
type Tone = readonly [name: string, use: string, ink: string, or?: string];
const PRESS: Tone[] = [["green", "Press, chosen, scored", "on-green"], ["green-hi", "Hover", "on-green"], ["green-deep", "Edge", "on-green"], ["green-soft", "Tint", "ink"]];
const LAMP: Tone[] = [["gold", "Look here", "on-gold"], ["gold-mark", "Mark", "on-gold", "sheet"], ["gold-ink", "Words", "sheet"], ["gold-soft", "Tint", "ink"]];
const RED: Tone[] = [["red", "Wrong, or ending", "on-red"], ["red-soft", "Tint", "ink"]];

function Tones({ of, colour }: { of: Tone[]; colour: ReadColour }) {
  return (
    <ul className="pk-tones">
      {of.map(([name, use, first, or]) => {
        const ink = or && parseFloat(contrast(colour(name), colour(or))) > parseFloat(contrast(colour(name), colour(first))) ? or : first;
        return (
        <li key={name} style={{ background: `var(--b-${name})`, color: `var(--b-${ink})` }}>
          <span>{use}</span>
          <code>{colour(name)}</code>
          <code>{contrast(colour(name), colour(ink))}</code>
        </li>
        );
      })}
    </ul>
  );
}

function Neutrals({ colour }: { colour: ReadColour }) {
  const inks = [["ink", "The interviewers are AI."], ["ink-2", "6 or 45 minutes, out loud."], ["ink-3", "Interview, 22 Dec"]] as const;
  return (
    <div className="pk-neutrals">
      <p className="pk-tag"><span>Page</span><code>{colour("canvas")}</code></p>
      <div className="c-panel">
        <p className="pk-tag"><span>Panel</span><code>{colour("sheet")}</code></p>
        <ul>
          {inks.map(([name, line]) => (
            <li key={name} style={{ color: `var(--b-${name})` }}><span>{line}</span><code>{colour(name)} {contrast(colour(name), colour("sheet"))}</code></li>
          ))}
        </ul>
        <p className="pk-tag pk-control"><span>Control</span><code>{colour("control")}</code></p>
      </div>
      <p className="pk-tag"><span>Hairline and border</span><code>{colour("line")} {colour("line-2")}</code></p>
    </div>
  );
}

const ROWS: { title: string; rule: string; cell: (time: Theme, colour: ReadColour) => ReactNode }[] = [
  {
    title: "Three times of day",
    rule: "Day. Dusk, when the sun has gone: a dimmer page, still dark ink on a light ground. Night, a soft grey rather than black. The people keep their clothes.",
    cell: () => <DeskScene who="priya" />,
  },
  {
    title: "Neutrals",
    rule: "Warm stone. It carries everything that is not asking for you. The ratio is against the panel.",
    cell: (_, colour) => <Neutrals colour={colour} />,
  },
  {
    title: "Kajal, to press",
    rule: "Charcoal by day and bone at night. Yours to press, chosen, or scored: buttons, links, focus, selection, progress, marks and stamps. A low score is the same colour as a high one.",
    cell: (_, colour) => (
      <>
        <Tones of={PRESS} colour={colour} />
        <div className="pk-uses"><Button size="sm">Continue</Button><Toggle checked onChange={() => {}} label="Camera" /><Checkbox label="Use my resume" checked readOnly /></div>
        <Paper className="pk-uses"><Marks size="sm" value={INTERVIEW_REPORT.overall_score ?? 0} /><Stamp tilt={-5}>{INTERVIEW_REPORT.band}</Stamp></Paper>
      </>
    ),
  },
  {
    title: "Marigold, the lamp",
    rule: "Look here: who is speaking, what is live, the microphone level, the lamp and its pool of light. If nothing needs you, there is none. Never a button.",
    cell: (_, colour) => (
      <>
        <Tones of={LAMP} colour={colour} />
        <div className="pk-uses pk-uses-low">
          <span className="pk-spot"><span className="c-pool" /><Peg who="meenakshi" size={72} state="speaking" /></span>
          <Nameplate name="Meenakshi" lit /><LevelDots level={0.7} />
        </div>
      </>
    ),
  },
  {
    title: "Red",
    rule: "Something went wrong, or this ends or deletes something. Never a grade, a mark or a remark: red pen makes people tense.",
    cell: (_, colour) => (
      <>
        <Tones of={RED} colour={colour} />
        <div className="pk-uses"><ErrorNote>The microphone is blocked.</ErrorNote><HoldConfirm size="sm" onConfirm={() => {}}>Hold to end</HoldConfirm></div>
      </>
    ),
  },
  {
    title: "Cloths",
    rule: "Eight paints for the people, of one lightness, so nobody shouts. They belong to figures and drawn things and never appear on a control.",
    cell: () => <ul className="pk-cloths">{CLOTHS.map((c) => <li key={c}><Peg who={wearer(PAINT[c])} size={48} /><span>{c}</span></li>)}</ul>,
  },
];

export function Colour() {
  return (
    <Chapter id="colour" title="Colour" note="Kajal is yours to press. Marigold, the colour of the lamp, says look here. Red is for errors and endings. The rest is stone, and all of it changes with the time of day.">
      <div className="pk-colour">
        {ROWS.map(({ title, rule, cell }) => (
          <div key={title} className="pk-colour-row">
            <div className="pk-margin"><h3>{title}</h3><p>{rule}</p></div>
            {TIMES.map((t) => <Lit key={t.id} time={t.id}>{(colour) => <>{title === ROWS[0].title && <p className="pk-time">{t.label}</p>}<div inert>{cell(t.id, colour)}</div></>}</Lit>)}
          </div>
        ))}
      </div>
    </Chapter>
  );
}

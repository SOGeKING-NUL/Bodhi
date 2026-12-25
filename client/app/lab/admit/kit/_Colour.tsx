import type { CSSProperties } from "react";
import { Button, Highlight, Label, Marks, Remark, SectionBar, Stamp } from "../_ui";
import { KitSheet } from "./parts";

/** The values from docs/redesign/COLOUR.md, printed here so both variants can be seen whatever the page is set to. */
const INKS = [
  { name: "Desk", v: "canvas", light: "#ECF6E8", dark: "#2C2F2D", on: "ink", h: 60 },
  { name: "Sheet", v: "sheet", light: "#FBFEFA", dark: "#363A38", on: "ink", h: 60 },
  { name: "Print", v: "ink", light: "#1A261F", dark: "#E8ECE9", on: "sheet", h: 60 },
  { name: "Bottle green", v: "green", light: "#246540", dark: "#8DD0A1", on: "on-green", h: 132 },
  { name: "Candidate's copy", v: "green-soft", light: "#C8EACC", dark: "#395442", on: "ink", h: 60 },
  { name: "Marigold", v: "gold", light: "#F6B84D", dark: "#F1C272", on: "on-gold", h: 84 },
  { name: "Notice slip", v: "gold-soft", light: "#FDEBC1", dark: "#5C4C31", on: "ink", h: 60 },
  { name: "Red", v: "red", light: "#A23937", dark: "#F3A099", on: "on-red", h: 60 },
] as const;

/** What the plates need besides the inks above. */
const REST: Record<string, readonly [light: string, dark: string]> = {
  "canvas-2": ["#DAEBD6", "#242725"], control: ["#E3EFE0", "#424744"], line: ["#C8DAC5", "#4C514D"], "line-2": ["#728974", "#869189"], "ink-2": ["#46574C", "#B8C0BA"], "ink-3": ["#5E6F63", "#A1AAA3"],
  "green-hi": ["#1A5634", "#A1DFB3"], "green-deep": ["#124227", "#5E9C73"], "on-green": ["#FBFEFA", "#112318"], "gold-deep": ["#CE8C27", "#C89348"], "gold-mark": ["#B97A1F", "#F1C272"], "gold-ink": ["#7D4F12", "#F3CD87"],
  "on-gold": ["#2A2011", "#2A2011"], "on-red": ["#FFFBF8", "#2D1716"], hl: ["48%", "30%"], shade: ["26 38 31", "10 12 11"],
};
const at = { light: 0, dark: 1 } as const;
type Variant = keyof typeof at;
const value = (v: string, variant: Variant) => REST[v]?.[at[variant]] ?? INKS.find((i) => i.v === v)?.[variant] ?? "";
const lightValues = Object.fromEntries([...INKS.map((i) => i.v), ...Object.keys(REST)].map((v) => [`--b-${v}`, value(v, "light")])) as CSSProperties;

const luminance = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string, variant: Variant) => {
  const [hi, lo] = [luminance(value(a, variant)), luminance(value(b, variant))].sort((x, y) => y - x);
  return ((hi + 0.05) / (lo + 0.05)).toFixed(1);
};

/** One light: a marked paper on its desk, then the inks as they are used on it. */
function Plate({ variant, hi, name }: { variant: Variant; hi: string; name: string }) {
  return (
    <div className="t-admit kit-plate" data-variant={variant} data-surface={variant === "dark" ? "record" : undefined} style={variant === "light" ? lightValues : undefined}>
      <div className="kit-plate__desk">
        <h3 className="heading">{name} <span lang="hi" className="muted">{hi}</span></h3>
        <div className="kit-plate__sheet" aria-hidden>
          <SectionBar as="div">Evaluation</SectionBar>
          <div className="mt-4 flex items-start justify-between gap-3"><Marks value={72} size="sm" /><Stamp tilt={-6}>Good</Stamp></div>
          <p className="typed mt-3">I needed <Highlight when="on">transactions</Highlight>, so I chose Postgres.</p>
          <p className="mt-2"><Remark>a real reason, well put</Remark></p>
          <div className="mt-5 flex items-center gap-5" inert><Button size="sm">Practise again</Button><Button size="sm" variant="danger">End</Button></div>
        </div>
      </div>
      <dl className="kit-bands">
        {INKS.map((ink) => (
          <div key={ink.v} style={{ minHeight: ink.h, background: `var(--b-${ink.v})`, color: `var(--b-${ink.on})` }}>
            <dt>{ink.name}</dt>
            <dd><span>{ink[variant]}</span><span>{contrast(ink.on, ink.v, variant)}<small> : 1</small></span></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const JOBS = [
  { v: "green", name: "Green", hi: "हरा", may: "Yours to press, chosen, or scored. Buttons, links, the darkened circle, marks, stamps, the examiner's pen.", never: "a decoration", sample: <span inert><Button size="sm">Continue</Button></span> },
  { v: "gold", name: "Marigold", hi: "गेंदा", may: "Look here. Who is speaking, what is live, the held speak key, words under the highlighter.", never: "a button", sample: <Highlight when="on"><span className="typed">Listening to you</span></Highlight> },
  { v: "red", name: "Red", hi: "लाल", may: "Something went wrong, or this ends or removes something.", never: "a mark, a grade or a remark", sample: <span inert><Button size="sm" variant="danger">End</Button></span> },
  { v: "ink", name: "Print", hi: "छपाई", may: "Everything else: the form's words, and what you type on it.", never: "tinted to mean something", sample: <span className="typed">Nikhil Rao</span> },
] as const;

export function Colour() {
  return (
    <KitSheet id="colour" intro="The paperwork is printed, marked and stamped in one bottle green. A marigold highlighter points at what matters now. If nothing needs attention, there is no marigold on the page.">
      <div className="kit-plates">
        <Plate variant="light" name="Light" hi="उजाला" />
        <Plate variant="dark" name="Dark" hi="अँधेरा" />
      </div>
      <p className="small muted mt-3">The number at the right of each band is the contrast of the words printed on it. Body text needs 4.5.</p>
      <ul className="kit-jobs">
        {JOBS.map((j) => (
          <li key={j.v}>
            <span className="kit-jobs__dab" style={{ background: `var(--b-${j.v})` }} aria-hidden />
            <h3 className="heading">{j.name} <span lang="hi" className="muted small">{j.hi}</span></h3>
            <p>{j.may} <span className="muted">Never {j.never}.</span></p>
            <p className="kit-jobs__on"><Label>As a mark on the sheet</Label><span className="kit-num">{contrast(j.v === "gold" ? "gold-mark" : j.v, "sheet", "light")} light, {contrast(j.v === "gold" ? "gold-mark" : j.v, "sheet", "dark")} dark</span></p>
            <div className="kit-jobs__sample">{j.sample}</div>
          </li>
        ))}
      </ul>
    </KitSheet>
  );
}

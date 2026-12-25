import { AppShell, Leaders, Seal, SectionBar, Sheet, Stamp } from "../_ui";
import { Choose } from "./_Choose";
import { Colour } from "./_Colour";
import { Fill } from "./_Fill";
import { Marks } from "./_Marks";
import { Open } from "./_Open";
import { Panel } from "./_Panel";
import { Paper } from "./_Paper";
import { Patterns } from "./_Patterns";
import { Press } from "./_Press";
import { Speak } from "./_Speak";
import { Together } from "./_Together";
import { Type } from "./_Type";
import { Index } from "./parts";
import { SHEETS } from "./sheets";
import "./kit.css";

export default function Kit() {
  return (
    <AppShell className="kit">
      <Sheet className="kit-cover">
        <div className="kit-cover__head">
          <div>
            <h1 className="sheet-title">UI pack</h1>
            <p className="sheet-title-hi" lang="hi">नमूना पुस्तिका</p>
            <p className="mt-6 max-w-[44ch]">Everything Admit is made of: one green ink, one marigold highlighter, and the paperwork every candidate already knows. The switch at the top right turns the whole set from light to dark.</p>
          </div>
          <div className="kit-cover__seal"><Seal name="Bodhi" title="Practice" size={160} alt="Seal of Bodhi, practice" /><Stamp size="lg" tilt={-9}>Specimen</Stamp></div>
        </div>
        <SectionBar className="mt-10" aside={`${SHEETS.length} sheets`}><span lang="hi">विषय सूची</span> / Contents</SectionBar>
        <ol className="kit-contents">
          {SHEETS.map((s, i) => (
            <li key={s.id} className="hl-host"><a href={`#${s.id}`}><span className="kit-no">{i + 1}</span><span className="kit-contents__title">{s.title}</span><Leaders block loading /><span className="small muted">{s.holds}</span></a></li>
          ))}
        </ol>
      </Sheet>
      <Index />
      <Colour />
      <Type />
      <Paper />
      <Panel />
      <Press />
      <Fill />
      <Choose />
      <Open />
      <Speak />
      <Marks />
      <Patterns />
      <Together />
    </AppShell>
  );
}

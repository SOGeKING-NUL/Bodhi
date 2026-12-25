import Link from "next/link";
import { ThemeSwitch } from "../_theme/ThemeSwitch";
import { AppShell, Button, Sheet } from "./_ui";
import { AdmitCard } from "./_landing/AdmitCard";
import { Attendance } from "./_landing/Attendance";
import { Evaluation } from "./_landing/Evaluation";
import { Instructions } from "./_landing/Instructions";
import { Specimen } from "./_landing/Specimen";
import { HOME, Stub } from "./_landing/Stub";
import "./_landing/landing.css";

const pen = "link inline-flex min-h-11 items-center whitespace-nowrap";

/** The landing: a stack of documents on a desk, the admit card on top. */
export default function AdmitLanding() {
  return (
    <AppShell className="gap-16" right={<><ThemeSwitch className="rounded-none" /><Link href={HOME} className={pen}>Sign in</Link><Button size="sm" href={HOME}>Start practising</Button></>}>
      <AdmitCard />
      <Instructions />
      <Specimen />
      <Attendance />
      <Evaluation />

      <Sheet as="aside" tone="slip-paper" size="narrow" pinned tilt={-1} className="lp-notice" aria-labelledby="notice">
        <h2 id="notice"><span lang="hi">सूचना</span> / Notice</h2>
        <ol>
          <li><p>The interviewers are AI, and so are their voices.</p></li>
          <li><p>The camera is optional. Its checks run in your browser and the video is never uploaded.</p></li>
          <li><p>If it goes quiet the session pauses. Nothing is lost.</p></li>
        </ol>
        <p className="label lp-notice__by">By order · Controller of practice (AI)</p>
      </Sheet>

      <Stub lone />

      <footer className="lp-foot">
        <p className="label">Bodhi · Practice only · Interviewers and voices are AI</p>
        <nav aria-label="Footer">
          <Link href="/lab/admit/kit" className="link">Kit</Link>
          <Link href={HOME} className="link">Sign in</Link>
        </nav>
      </footer>
    </AppShell>
  );
}

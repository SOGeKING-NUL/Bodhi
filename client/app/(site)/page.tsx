import Link from "next/link";
import { Across } from "@/app/lab/cabin/_landing/Across";
import { Close } from "@/app/lab/cabin/_landing/Close";
import { Header } from "@/app/lab/cabin/_landing/Header";
import { Notes } from "@/app/lab/cabin/_landing/Notes";
import { Rounds } from "@/app/lab/cabin/_landing/Rounds";
import { RoundTable } from "@/app/lab/cabin/_landing/RoundTable";
import { landingFonts } from "@/app/lab/cabin/_landing/hindi";
import Hero from "@/app/lab/cabin/_scene/Hero";
import { Wordmark } from "@/app/lab/cabin/_ui/Wordmark"; // not from the pack: a server page that imports the pack ships all of it
import "@/app/lab/cabin/_landing/landing.css";

/** Where every "Start practising" leads. Anyone who is not signed in is asked to sign in there first (middleware.ts). */
const START = "/home";
const RULES = [
  ["The interviewers are AI", "So are their voices."],
  ["Your video stays on your device", "The camera is optional and its checks run in your browser."],
  ["Use earphones", "So the other voices don't echo back."],
  ["It waits for you", "If it goes quiet the session pauses. Nothing is lost."],
];

export default function Landing() {
  return (
    <div className={landingFonts}>
      <Header home={START} />
      <main>
        <div id="scene"><Hero start={START} /><i className="cl-near" aria-hidden /></div>
        <div className="cl-rest">
          <Rounds />
          <Across />
          <RoundTable />
          <Notes example="/example" />

          <section className="c-stage" aria-labelledby="cl-rules">
            <div className="cl-plaque">
              <h2 id="cl-rules" className="c-title">House rules.</h2>
              <dl>
                {RULES.map(([rule, why]) => (
                  <div key={rule}>
                    <dt>{rule}</dt>
                    <dd>{why}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <Close start={START} />
        </div>
      </main>

      <footer className="cl-footer">
        <div className="c-stage">
          <Wordmark href="/" />
          <nav aria-label="Footer"><Link href={START} className="c-link">Sign in</Link></nav>
          <p className="c-small c-faint">Interviewers and voices are AI.</p>
        </div>
      </footer>
    </div>
  );
}

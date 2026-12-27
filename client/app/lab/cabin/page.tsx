import Link from "next/link";
import { Across } from "./_landing/Across";
import { Close } from "./_landing/Close";
import { Header } from "./_landing/Header";
import { Notes } from "./_landing/Notes";
import { Rounds } from "./_landing/Rounds";
import { RoundTable } from "./_landing/RoundTable";
import { landingFonts } from "./_landing/hindi";
import Hero from "./_scene/Hero";
import { Wordmark } from "./_ui/Wordmark"; // not from the pack: a server page that imports the pack ships all of it
import "./_landing/landing.css";

const RULES = [
  ["The interviewers are AI", "So are their voices."],
  ["Your video stays on your device", "The camera is optional and its checks run in your browser."],
  ["Use earphones", "So the other voices don't echo back."],
  ["It waits for you", "If it goes quiet the session pauses. Nothing is lost."],
];

export default function CabinLanding() {
  return (
    <div className={landingFonts}>
      <Header />
      <main>
        <div id="scene"><Hero /><i className="cl-near" aria-hidden /></div>
        <div className="cl-rest">
          <Rounds />
          <Across />
          <RoundTable />
          <Notes />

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

          <Close />
        </div>
      </main>

      <footer className="cl-footer">
        <div className="c-stage">
          <Wordmark />
          <nav aria-label="Footer">
            <Link href="/lab/cabin/kit" className="c-link">Kit</Link>
            <Link href="/lab/cabin/home" className="c-link">Sign in</Link>
          </nav>
          <p className="c-small c-faint">Interviewers and voices are AI.</p>
        </div>
      </footer>
    </div>
  );
}

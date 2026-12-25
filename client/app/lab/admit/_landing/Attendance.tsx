"use client";

import { useEffect, useRef, useState } from "react";
import { Cross, HoldStamp, Sheet, Signature, Tick, useLabName } from "../_ui";
import { DocHead } from "./DocHead";

const SIGN_MS = 1500;
const SEATED = [
  { name: "Moderator", tilt: "rotate-[-3deg]", scrawl: true },
  { name: "Kabir", tilt: "rotate-[-1.5deg]" },
  { name: "Meera", tilt: "rotate-[-4deg]" },
  { name: "Aarav", tilt: "rotate-[-2deg]" },
];

/** Sheet 4. Seat 5 is the visitor's: holding space (or the stamp button) signs it, which is how you take the floor in a discussion. */
export function Attendance() {
  const name = useLabName();
  const table = useRef<HTMLTableElement>(null);
  const [onScreen, setOnScreen] = useState(false); // the space bar is only ours while this table is in view
  const [holding, setHolding] = useState(false);
  const [written, setWritten] = useState(0);

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.6 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!holding) return;
    let frame = 0;
    const from = performance.now();
    const write = (t: number) => {
      const done = Math.min(1, (t - from) / SIGN_MS);
      setWritten((w) => Math.max(w, done));
      if (done < 1) frame = requestAnimationFrame(write);
    };
    frame = requestAnimationFrame(write);
    return () => cancelAnimationFrame(frame);
  }, [holding]);

  const hold = (on: boolean) => {
    setHolding(on);
    if (on) setWritten(matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0);
    else setWritten((w) => (w < 1 ? 0 : 1)); // let go early and the pen lifts: nothing is signed
  };
  const signed = written >= 1;

  return (
    <Sheet punched aria-labelledby="attendance">
      <DocHead id="attendance" title="Attendance sheet" hi="उपस्थिति पत्रक">
        <p className="typed">Paper B: group discussion</p>
        <p className="typed">Seats: 5</p>
      </DocHead>

      <table ref={table} className="lp-att">
        <colgroup><col /><col /><col /></colgroup>
        <thead>
          <tr><th className="label" scope="col">Seat</th><th className="label" scope="col">Name</th><th className="label" scope="col">Signature</th></tr>
        </thead>
        <tbody>
          {SEATED.map((s, i) => (
            <tr key={s.name}>
              <td className="lp-att__seat">{i + 1}</td>
              <td className="lp-att__name">{s.name} <span className="muted">(AI)</span></td>
              <td><Signature ink="print" size="sm" name={s.name} scrawl={s.scrawl} className={s.tilt} /></td>
            </tr>
          ))}
          <tr className="lp-att__you" data-live={holding || undefined}>
            <td className="lp-att__seat">5</td>
            <td className="lp-att__name">{name ? <span className="typed typed--pen">{name}</span> : "You"}</td>
            <td>
              <div className="lp-att__sign" data-held={holding || undefined} data-blank={(!holding && !signed) || undefined}>
                <span aria-hidden={!signed}><Signature size="sm" name={name || undefined} scrawl={!name} progress={written} /></span>
                <span className="small muted lp-att__state" role="status">
                  {holding ? (signed ? "Let go to finish" : "Listening to you")
                    : signed ? <><Tick ink="pen" size={16} draw /> Present</>
                    : <><Cross ink="pen" size={16} /><span className="lp-keys">hold space to sign</span><span className="lp-touch">hold the button to sign</span></>}
                </span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <div className="lp-att__below">
        <HoldStamp holding={holding} onHold={hold} space={onScreen} />
        <div>
          <p>You sit with three other candidates and a moderator, as in a placement round. There is one topic, yours or one from the list, and the discussion runs 5, 8 or 12 minutes.</p>
          <p>Hold the space bar to speak and let go when you are done. Holding it while someone else is talking cuts them off, so choose your moment. The moderator opens the floor, may turn to you if you stay silent, and asks for a summary near the end.</p>
        </div>
      </div>
    </Sheet>
  );
}

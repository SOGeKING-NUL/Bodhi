import type { CSSProperties } from "react";
import type { Report } from "@/lib/api";
import { Cross, Tick } from "./pen";

export interface Criterion {
  label: string;
  marks: number;
  /** the interviewer's remark, in handwriting */
  note?: string;
}

/** How you were marked: criterion, marks, a tick from 60% up or a cross, and a remark by hand. */
export function CriteriaTable({ rows, outOf = 100, caption, className = "" }: { rows: readonly Criterion[]; outOf?: number; caption: string; className?: string }) {
  return (
    <table className={`criteria ${className}`}>
      <caption className="sr">{caption}</caption>
      <thead>
        <tr><th className="label" scope="col">Criterion</th><th className="label" scope="col">Marks</th><th scope="col"><span className="sr">Verdict</span></th><th className="label" scope="col">Examiner&apos;s remark</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <td className="criteria__name">{r.label}</td>
            <td className="criteria__marks">{Math.round(r.marks)} <small>/ {outOf}</small></td>
            <td>{r.marks / outOf >= 0.6 ? <Tick ink="marker" size={22} title="Good" /> : <Cross ink="marker" size={20} title="Needs work" />}</td>
            <td className="criteria__remark">{r.note && <span className="hand hand--marker">{r.note}</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Round by round: one cell a round, the total at the end, as on the front of an answer booklet. */
export function Booklet({ rounds, overall }: { rounds: NonNullable<Report["rounds"]>; overall: number | null }) {
  const cell = (label: string, score: number | null, note: string) => (
    <div key={label}><dt className="label">{label}</dt><dd className="mt-2"><span className="redmark">{score == null ? "-" : Math.round(score)}</span><span className="small muted block">{note}</span></dd></div>
  );
  return (
    <dl className="booklet" style={{ "--cells": rounds.length + 1 } as CSSProperties}>
      {rounds.map((x) => cell(x.label, x.score, `${x.count} ${x.count === 1 ? "answer" : "answers"}`))}
      {cell("Overall", overall, "out of 100")}
    </dl>
  );
}

const FROM = 80, TO = 200;
const at = (wpm: number) => `${((Math.min(TO, Math.max(FROM, wpm)) - FROM) / (TO - FROM)) * 100}%`;

/** A drawn ruler of speaking pace, 80 to 200 words a minute, with 110 to 160 under the highlighter and a pen stroke where you were. */
export function PaceRuler({ wpm, className = "" }: { wpm: number; className?: string }) {
  const tens = Array.from({ length: (TO - FROM) / 10 + 1 }, (_, i) => FROM + i * 10);
  return (
    <div className={`pace ${className}`} role="img" aria-label={`Your pace: about ${wpm} words a minute. 110 to 160 is comfortable to follow.`}>
      <div className="pace__ruler">
        <span className="pace__band" />
        {tens.map((n) => <span key={n} className="pace__tick" style={{ left: at(n) }}>{n % 20 === 0 && <span className="pace__n">{n}</span>}</span>)}
      </div>
      <span className="pace__you" style={{ left: at(wpm) }}>
        <span className="hand hand--marker">{wpm}</span>
        <svg viewBox="0 0 12 56" preserveAspectRatio="none"><path d="M7.5 1C6.2 18 5.8 36 5 55" vectorEffect="non-scaling-stroke" /></svg>
      </span>
    </div>
  );
}

/** Your share of the talking, on a strip. The notch is an even share between four people. */
export const Share = ({ percent }: { percent: number }) => <span className="share" aria-hidden><span className="share__you" style={{ width: `${percent}%` }} /><span className="share__even" /></span>;

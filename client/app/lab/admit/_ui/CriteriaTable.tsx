import { cx } from "./cx";
import { Cross, Tick } from "./Icons";

export interface Criterion {
  label: string;
  marks: number;
  /** the examiner's remark, in handwriting */
  note?: string;
  /** a tick or a cross; by default a tick from 60% of the marks */
  good?: boolean;
}

/** How you were marked: criterion, marks, a tick or a cross, and the examiner's remark by hand. */
export function CriteriaTable({ rows, outOf = 10, caption, className }: { rows: readonly Criterion[]; outOf?: number; caption?: string; className?: string }) {
  return (
    <table className={cx("criteria", className)}>
      {caption && <caption className="sr">{caption}</caption>}
      <thead>
        <tr><th className="label" scope="col">Criterion</th><th className="label" scope="col">Marks</th><th scope="col"><span className="sr">Verdict</span></th><th className="label" scope="col">Examiner&apos;s remark</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const good = r.good ?? r.marks / outOf >= 0.6;
          return (
            <tr key={r.label}>
              <td className="criteria__name">{r.label}</td>
              <td className="criteria__marks">{Math.round(r.marks)} <small>/ {outOf}</small></td>
              <td>{good ? <Tick ink="marker" size={22} title="Good" /> : <Cross ink="marker" size={20} title="Needs work" />}</td>
              <td className="criteria__remark">{r.note && <span className="hand hand--marker">{r.note}</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

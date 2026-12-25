import { cx } from "./cx";

const FROM = 80, TO = 200;
const at = (wpm: number) => `${((Math.min(TO, Math.max(FROM, wpm)) - FROM) / (TO - FROM)) * 100}%`;

/** A drawn ruler of speaking pace, 80 to 200 words a minute, with 110 to 160 under the highlighter and the examiner's tick where you were. */
export function PaceRuler({ wpm, className }: { wpm: number; className?: string }) {
  const tens = Array.from({ length: (TO - FROM) / 10 + 1 }, (_, i) => FROM + i * 10);
  return (
    <div className={cx("pace", className)} role="img" aria-label={`Your pace: about ${wpm} words a minute. 110 to 160 is comfortable to follow.`}>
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

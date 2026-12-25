import { cx } from "./cx";

export interface MarksProps { value: number; outOf?: number; size?: "sm" | "lg"; /** the ring draws itself once */ draw?: boolean; className?: string }

/** The examiner's marks: a handwritten number with a ring round it, with "/ 100" printed beside it. */
export function Marks({ value, outOf = 100, size = "lg", draw, className }: MarksProps) {
  return (
    <span className={cx("marks", size === "sm" && "marks--sm", draw && "marks--draw", className)} role="img" aria-label={`${Math.round(value)} out of ${outOf}`}>
      <span className="marks__ringed" aria-hidden>
        {Math.round(value)}
        <svg className="marks__ring" viewBox="0 0 120 80" preserveAspectRatio="none">
          <path pathLength={1} d="M97 15C79 3 41 2 21 15 4 26 3 52 21 64c20 13 58 13 79 1 18-11 21-37 5-50C97 9 85 5 71 4" />
        </svg>
      </span>
      <span className="marks__of" aria-hidden>/ {outOf}</span>
    </span>
  );
}

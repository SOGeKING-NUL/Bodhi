import { cx } from "./cx";

const two = (n: number) => String(Math.floor(n)).padStart(2, "0");

/** The session clock, typed: TIME ELAPSED 04:12. */
export function Clock({ seconds, label = "Time elapsed", className }: { seconds: number; label?: string; className?: string }) {
  return <p className={cx("clock", className)} role="timer"><span className="uppercase">{label}</span> <b>{two(seconds / 60)}:{two(seconds % 60)}</b></p>;
}

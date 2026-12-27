export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Elapsed or remaining time in mono, tabular figures. `of` adds a quiet tail: "of about 6 min". */
export function Timer({ seconds, of, label = "Time" }: { seconds: number; of?: string; label?: string }) {
  return (
    <span className="c-time c-timer" role="timer" aria-label={label}>
      {clock(seconds)}{of && <span> {of}</span>}
    </span>
  );
}

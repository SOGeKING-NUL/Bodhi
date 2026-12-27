import type { CSSProperties } from "react";

const STEPS = [0.06, 0.24, 0.44, 0.64, 0.84];

/** Five dots that fill with the microphone level, 0 to 1. Each one comes up as the level passes it. */
export function LevelDots({ level, label = "Microphone level" }: { level: number; label?: string }) {
  return (
    <span className="c-dots" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)} style={{ "--level": level } as CSSProperties}>
      {STEPS.map((s) => <span key={s} style={{ "--at": s } as CSSProperties} />)}
    </span>
  );
}

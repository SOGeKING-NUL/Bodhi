import type { CSSProperties } from "react";

export interface CaptionProps {
  text: string;
  /** Shown above the words in plate type: "Priya", "You". */
  speaker?: string;
  size?: "md" | "lg";
  /** Time between words in ms. */
  pace?: number;
  className?: string;
}

/** What is being said, appearing a word at a time. A new `text` starts over. */
export function Caption({ text, speaker, size = "lg", pace = 150, className }: CaptionProps) {
  return (
    <p className={`c-caption ${className ?? ""}`} data-size={size} aria-live="polite" style={{ "--pace": `${pace}ms` } as CSSProperties}>
      {speaker && <span className="c-caption-who">{speaker}</span>}
      <span key={text} className="c-caption-words">
        {text.split(" ").map((word, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{word} </span>)}
      </span>
    </p>
  );
}

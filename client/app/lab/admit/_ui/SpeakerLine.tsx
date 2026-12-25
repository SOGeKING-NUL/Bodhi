import { cx } from "./cx";
import { Seal, type SealProps } from "./Seal";
import { Squiggle } from "./Squiggle";

export type SpeakerState = "speaking" | "listening" | "thinking";
export interface SpeakerLineProps {
  name: string;
  title?: string;
  state: SpeakerState;
  /** the speaker's loudness, passed to the squiggle */
  level?: number | (() => number);
  sealSize?: SealProps["size"];
  /** initials only, for a candidate in a group discussion */
  plain?: boolean;
  className?: string;
}

/** Who is on the other side and what they are doing: seal, name, the pen squiggle while they speak, and the state in label type, under the highlighter while they speak. */
export function SpeakerLine({ name, title, state, level, sealSize = 64, plain, className }: SpeakerLineProps) {
  return (
    <div className={cx("speaker", className)}>
      <Seal name={name} title={title} size={sealSize} plain={plain} />
      <div className="min-w-0">
        <p className="speaker__name">{name}</p>
        <Squiggle active={state === "speaking"} level={level} />
        <p className="label" role="status"><span className="hl" data-on={state === "speaking" ? "" : undefined}>{state}</span></p>
      </div>
    </div>
  );
}

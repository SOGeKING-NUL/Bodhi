import { CODE } from "../_data";
import { Block, Chapter } from "./parts";

const SCALE = [
  ["Display", "c-display", "Red Hat Display 800, 48 to 112 / 0.96", "Take a seat."],
  ["Title", "c-title", "Red Hat Display 800, 44 / 1.05", "What shall we practise, Nikhil?"],
  ["Heading", "c-heading", "Red Hat Display 700, 24 / 1.25", "Change this first"],
  ["Lead", "c-lead c-measure", "Red Hat Text 400, 20 / 1.55", "Three other candidates, one topic, a moderator. Hold the space bar to speak and let go when you are done."],
  ["Body", "c-body c-measure", "Red Hat Text 400, 16 / 1.6", "One interviewer, your resume if you upload one, and follow-up questions on what you actually said. If it goes quiet for a while the session pauses by itself."],
  ["Small", "c-small c-muted", "Red Hat Text 400, 14 / 1.45", "Camera checks run in your browser. Your video is never uploaded."],
  ["Nameplate and time", "", "Red Hat Mono 500 and 600, 11 and 14", ""],
] as const;

const SAID = [
  ["English", "en", "Red Hat Display", "Tell me about yourself, and what brought you to backend work."],
  ["Hinglish", "hi-Latn", "Red Hat Display", "Apne baare mein bataiye. Backend mein interest kaise aaya?"],
  ["हिन्दी", "hi", "Mukta", "अपने बारे में बताइए। Backend के काम में रुचि कैसे आई?"],
] as const;

export function Type() {
  return (
    <Chapter id="type" title="Type" note="One family in three cuts: Red Hat Display for headlines, Text to read, Mono for names, clocks and code. Hindi is set in Mukta, by Ek Type in Mumbai. Every specimen is a line the product says.">
      {SCALE.map(([role, cls, spec, text]) => (
        <Block key={role} title={role} note={spec}>
          {text ? <p className={cls}>{text}</p> : (
            <div className="flex flex-wrap items-baseline gap-x-12 gap-y-4"><span className="c-plate-type">Priya Sharma</span><span className="c-time">4:14 of about 6 min</span><code className="pk-code">{CODE.split("\n")[0]}</code></div>
          )}
        </Block>
      ))}
      <div className="pk-said">
        {SAID.map(([name, lang, face, line]) => (
          <figure key={name}><blockquote lang={lang}>{line}</blockquote><figcaption>{name}, {face}</figcaption></figure>
        ))}
      </div>
    </Chapter>
  );
}

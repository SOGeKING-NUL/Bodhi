import { Highlight as H, Sheet } from "../_ui";
import { DocHead } from "./DocHead";

/** Sheet 2. Each key phrase goes under the highlighter as its line scrolls into view. */
export function Instructions() {
  return (
    <Sheet aria-labelledby="instructions">
      <DocHead id="instructions" title="Instructions to candidates" hi="परीक्षार्थियों के लिए निर्देश" />
      <ol className="lp-rules">
        <li><p>This is a <H>spoken</H> paper. Answer out loud; nothing is typed except code.</p></li>
        <li><p>The interviewer is <H>an AI, and so is the voice</H>. It asks follow-up questions about what you actually said.</p></li>
        <li><p>In a group discussion you sit with <H>three other candidates and a moderator</H>. Hold the space bar to speak. Holding it while someone else is talking cuts them off, so choose your moment.</p></li>
        <li><p><H>Use earphones</H>, so the other voices do not echo back.</p></li>
        <li><p>The camera is optional. Its checks run in your browser and <H>the video is never uploaded</H>.</p></li>
        <li><p>A report follows every session: <H>what to change first</H>, what to keep, and a stronger version of each answer. You may keep a PDF.</p></li>
        <li><p>You may sit the paper again, as often as you like. A short round takes <H>about 6 minutes</H>.</p></li>
      </ol>
    </Sheet>
  );
}

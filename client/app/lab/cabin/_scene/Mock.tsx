import type { ComponentProps } from "react";
import { CODE, PROBLEM } from "../_data";
import { Caption, CodeEditor, Peg } from "../_ui";

/** The coding round as real DOM: her words on top, the problem at the left, the editor at the right.
    It fades in exactly over the 3D laptop screen, which textures.ts draws to the same layout. */
export function Mock(props: ComponentProps<"div">) {
  return (
    <div {...props} className="cs-mock">
      <div className="cs-mock-top">
        <Peg who="priya" size={32} state="listening" />
        <Caption size="md" speaker="Priya" text="Open your editor. Talk me through it as you type." pace={0} />
        <span className="c-plate-type c-faint">Coding round</span>
      </div>
      <div className="cs-mock-body">
        <div className="cs-mock-problem">
          <h3 className="c-heading">{PROBLEM.title}</h3>
          <p className="c-muted">{PROBLEM.statement}</p>
          <pre>{PROBLEM.example}</pre>
          <p className="cs-mock-phone c-small c-faint">On a phone there is no editor. You talk through your approach instead.</p>
        </div>
        <div className="cs-mock-editor">
          <CodeEditor code={CODE} label="An example answer, as the candidate types it" />
          <p className="c-small c-faint">Any language. They can see this as you type, so think out loud.</p>
        </div>
      </div>
    </div>
  );
}

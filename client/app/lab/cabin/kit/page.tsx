import "./kit.css";
import { AppShell } from "../_ui";
import { Colour } from "./Colour";
import { Cover, Jump } from "./Cover";
import { Fill } from "./Fill";
import { Paperwork } from "./Paperwork";
import { Patterns } from "./Patterns";
import { People, Rooms } from "./People";
import { Press } from "./Press";
import { Shape } from "./Shape";
import { Speak, Wait } from "./Speak";
import { Together } from "./Together";
import { Type } from "./Type";

/** The pack, presented: the colours, the type, the corners, the people, every part in every state, and the paper you are marked on. */
export default function Kit() {
  return (
    <AppShell>
      <Cover />
      <Jump />
      <div className="c-stage">
        <Colour /><Type /><Shape /><People /><Rooms /><Press /><Fill /><Speak /><Wait /><Paperwork /><Patterns /><Together />
      </div>
    </AppShell>
  );
}

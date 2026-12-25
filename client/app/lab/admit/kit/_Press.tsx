"use client";

import { Button, HoldToStamp, type ButtonProps } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const KINDS: { variant: NonNullable<ButtonProps["variant"]>; title: string; note: string; says: string }[] = [
  { variant: "primary", title: "Stamp button", note: "The one next step on a sheet.", says: "Continue" },
  { variant: "secondary", title: "Outline", note: "Everything else worth a button.", says: "Carry on" },
  { variant: "quiet", title: "Pen link", note: "A way out, or a detail. The pen underlines it.", says: "Sign in" },
  { variant: "danger", title: "Red outline", note: "Ends or removes. It then asks for a hold.", says: "End" },
];

export function Press() {
  return (
    <KitSheet id="press" intro="A button here is a block of ink standing off the paper. Press it and it goes down flat.">
      {KINDS.map(({ variant, title, note, says }) => (
        <Row key={variant} title={title} note={note}>
          <Specs>
            <figure className="kit-spec"><Button variant={variant}>{says}</Button><figcaption className="label">Live</figcaption></figure>
            <Spec state="Hover" force="hover"><Button variant={variant}>{says}</Button></Spec>
            <Spec state="Focus" force="focus"><Button variant={variant}>{says}</Button></Spec>
            <Spec state="Press" force="press"><Button variant={variant}>{says}</Button></Spec>
            <Spec state="Disabled"><Button variant={variant} disabled>{says}</Button></Spec>
          </Specs>
        </Row>
      ))}
      <Row title="Sizes">
        <Specs min={200}>
          <Spec state="Small, 36px"><Button size="sm">Resume</Button></Spec>
          <Spec state="Medium, 44px"><Button>Continue</Button></Spec>
          <Spec state="Large, 56px"><Button size="lg">Start practising</Button></Spec>
        </Specs>
      </Row>
      <Row title="Busy" note="The button becomes a ticket strip and says what it is waiting for.">
        <Specs min={290}>
          <Spec state="Busy, just begun" wide><Button full progress={12} busyLabel="Preparing your questions">Continue</Button></Spec>
          <Spec state="Busy, nearly there" wide><Button full progress={78} busyLabel="Preparing your questions">Continue</Button></Spec>
        </Specs>
      </Row>
      <Row title="Hold to stamp" note="For what cannot be undone. Let go early and it lifts away.">
        <Specs min={200}>
          <Spec state="Rest"><HoldToStamp stamp="Ended" onConfirm={() => {}}>Hold to end</HoldToStamp></Spec>
          <Spec state="Half way" force="half"><HoldToStamp stamp="Ended" onConfirm={() => {}}>Hold to end</HoldToStamp></Spec>
          <Spec state="Done" force="done"><HoldToStamp stamp="Ended" onConfirm={() => {}}>Hold to end</HoldToStamp></Spec>
        </Specs>
      </Row>
    </KitSheet>
  );
}

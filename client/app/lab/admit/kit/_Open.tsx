"use client";

import { useState } from "react";
import { Button, Dialog, HoldToStamp, Menu, SearchExpand, Toast, Tooltip } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const nothing = () => {};

export function Open() {
  const [dialog, setDialog] = useState(0);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const ask = () => { setDialog(dialog + 1); setOpen(true); };
  const items = [{ label: "Practise again", onSelect: nothing }, { label: "Save as PDF", onSelect: nothing }, { label: "End the interview", danger: true, onSelect: ask }];
  return (
    <KitSheet id="open" intro="Small slips are marigold paper and grow out of what they belong to. Anything that stops you is a white sheet laid over the desk.">
      <Row title="Menu" note="Unfolds from its trigger's corner. Arrow keys, Home, End and Escape work.">
        <Specs min={230}>
          <figure className="kit-spec"><span className="flex gap-5"><Menu trigger="This report" items={items} /><Menu align="end" variant="quiet" trigger="Options" items={items} /></span><figcaption className="label">Live, from either corner</figcaption></figure>
          <Spec state="Open" force="open"><Menu trigger="This report" items={items} /></Spec>
        </Specs>
      </Row>
      <Row title="Tooltip" note="On hover after a moment, on focus at once.">
        <Specs min={230}>
          <figure className="kit-spec"><Tooltip text="The video stays on this device."><Button variant="secondary" size="sm">Camera, optional</Button></Tooltip><figcaption className="label">Live</figcaption></figure>
          <Spec state="Open" force="open"><Tooltip text="The video stays on this device."><Button variant="secondary" size="sm">Camera, optional</Button></Tooltip></Spec>
        </Specs>
      </Row>
      <Row title="Dialog" note="Traps the focus and closes on Escape.">
        <div className="kit-over">
          <Spec state="Open" force="open" wide>
            <dialog open className="dlg">
              <p className="heading">End the interview?</p>
              <div className="dlg__body"><p>Your report will cover everything up to this point. You can&apos;t rejoin afterwards.</p></div>
              <div className="dlg__actions"><Button variant="quiet">Keep going</Button><HoldToStamp stamp="Ended" onConfirm={nothing}>Hold to end</HoldToStamp></div>
            </dialog>
          </Spec>
        </div>
        <Button variant="secondary" onClick={ask}>Open the dialog</Button>
      </Row>
      <Row title="Notice slip" note="Leaves by itself after six seconds.">
        <Spec state="Open" force="open"><Toast open onClose={nothing} duration={0}>It went quiet, so we paused. Nothing is lost.</Toast></Spec>
        <Button variant="secondary" onClick={() => setToast(true)}>Show the slip</Button>
      </Row>
      <Row title="Search" note="Unrolls from its magnifier. A live one is on the patterns sheet.">
        <Specs min={300}>
          <Spec state="Closed"><SearchExpand value="" onChange={nothing} /></Spec>
          <Spec state="Holding text" wide><SearchExpand value="infosys" onChange={nothing} /></Spec>
        </Specs>
      </Row>
      <Dialog open={open} onClose={() => setOpen(false)} title="End the interview?"
        actions={<><Button variant="quiet" onClick={() => setOpen(false)}>Keep going</Button><HoldToStamp key={dialog} stamp="Ended" onConfirm={() => setOpen(false)}>Hold to end and see my report</HoldToStamp></>}>
        <p>Your report will cover everything up to this point. You can&apos;t rejoin afterwards.</p>
      </Dialog>
      <Toast open={toast} onClose={() => setToast(false)}>It went quiet, so we paused. Nothing is lost.</Toast>
    </KitSheet>
  );
}

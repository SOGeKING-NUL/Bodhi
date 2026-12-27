"use client";

import { useEffect, useState } from "react";
import OPTIONS from "./palettes.json";
import "./rooms"; // the 3D room in the other colours
import "./picker.css";

// Lab only: shows any lab page in the colours that were not chosen (Kajal was). Goes when the lab goes, with palettes.css, palettes.json and rooms.ts.
const ALL = [{ id: "green", label: "Pista", note: "Bottle green, as built first.", swatch: "#246540" }, ...Object.entries(OPTIONS).map(([id, o]) => ({ id, label: o.label, note: o.note, swatch: o.swatch }))];

export function PalettePicker() {
  const [now, setNow] = useState("kajal");
  useEffect(() => setNow(document.querySelector<HTMLElement>("[data-lab]")?.dataset.palette ?? "kajal"), []);

  const choose = (id: string) => {
    const root = document.querySelector<HTMLElement>("[data-lab]");
    if (!root) return;
    root.dataset.palette = id;
    try { localStorage.setItem("bodhi-palette", id); } catch { /* private window */ }
    setNow(id);
    // The 3D room is painted once when it is built, so a page with one starts again.
    if (document.querySelector("canvas")) location.reload();
  };
  return (
    <div className="b-picker" role="radiogroup" aria-label="Colour option">
      <span>Colour</span>
      {ALL.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={now === o.id} title={`${o.label}: ${o.note}`} onClick={() => choose(o.id)}>
          <i style={{ background: o.swatch }} />{o.label}
        </button>
      ))}
    </div>
  );
}

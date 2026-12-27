"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PerspectiveCamera } from "three";
import { useTheme } from "@/components/cabin/theme/useTheme";
import { Cabin, RoundTable } from "@/components/cabin/scene/Cabin";
import { DESK_CAMERA, DESK_VIEW, laptopBox, TABLE_CAMERA, TABLE_VIEW, type Camera, type Layer } from "@/components/cabin/scene/views";

/* One backdrop picture for the flat scenes (DeskScene, TableScene): the 3D room, held still, at twice the scene's size, every effect on,
   since a picture costs nothing when the page runs. page.tsx shows it; scripts/room-pictures.mjs saves it.
   The page says when it is ready in window.__roomReady, and window.__roomShot(quality, scale) returns the picture as a WebP data URL. */
const SCALE = 2;
declare global { interface Window { __roomReady?: boolean; __roomShot?: (quality?: number, scale?: number) => string } }

function Aim({ view }: { view: Camera }) {
  useFrame(({ camera, size }) => {
    const c = camera as PerspectiveCamera;
    c.position.set(...view.from);
    c.up.set(...view.up);
    c.lookAt(...view.at);
    c.fov = view.fov;
    c.setViewOffset(size.width, view.full * SCALE, 0, view.top * SCALE, size.width, size.height);
    c.updateMatrixWorld();
  });
  return null;
}

export default function Shot({ table, layer }: { table: boolean; layer: Layer }) {
  const theme = useTheme(), box = useRef<HTMLDivElement>(null), progress = useRef(0);
  const [drawn, setDrawn] = useState(table);
  const done = useCallback(() => setDrawn(true), []);
  const [w, h] = table ? [TABLE_VIEW.w, TABLE_VIEW.h] : [DESK_VIEW.w, DESK_VIEW.h];

  useEffect(() => {
    if (!drawn) return;
    window.__roomShot = (quality = 0.82, scale = SCALE) => {
      const gl = box.current?.querySelector("canvas"), out = document.createElement("canvas"), c = out.getContext("2d");
      // the laptop is saved as its own small picture: only the part of the scene it stands in
      const [x, y, cw, ch] = layer === "room" || table ? [0, 0, w, h] : laptopBox(layer);
      if (!gl || !c) return "";
      out.width = Math.round(cw * scale);
      out.height = Math.round(ch * scale);
      c.imageSmoothingQuality = "high";
      c.drawImage(gl, x * SCALE, y * SCALE, cw * SCALE, ch * SCALE, 0, 0, out.width, out.height);
      return out.toDataURL("image/webp", quality);
    };
    // long enough for the floor's sheet to arrive and for two more frames
    const id = setTimeout(() => { window.__roomReady = true; }, 1800);
    return () => clearTimeout(id);
  }, [drawn, layer, table, w, h]);

  return (
    <div ref={box} style={{ width: w * SCALE, height: h * SCALE }}>
      <Canvas flat shadows="percentage" dpr={1} camera={{ near: 0.5, far: 80 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
        <Aim view={table ? TABLE_CAMERA : DESK_CAMERA} />
        {table ? <RoundTable theme={theme} /> : <Cabin progress={progress} still shadow={2048} soft={4} theme={theme} picture={layer} onArt={done} />}
      </Canvas>
    </div>
  );
}

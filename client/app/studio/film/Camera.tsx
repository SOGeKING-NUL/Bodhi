"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Mesh, PerspectiveCamera } from "three";
import { useTheme } from "@/components/cabin/theme/useTheme";
import { loadPart } from "@/components/cabin/people/load";
import { Cabin } from "@/components/cabin/scene/Cabin";
import { filmed, lay } from "@/components/cabin/scene/filmPlane";
import { Mock } from "@/components/cabin/scene/Mock";
import { TIERS } from "@/components/cabin/scene/quality";
import "@/components/cabin/scene/scene.css";
import { plan, type Rect } from "./plan";

/* The camera of the phones' film: the live scene, on the best tier with every effect, drawn only when it is told to, at the moment it is told.
   Fiber's loop is off and its clock is set by hand, so nothing that runs on a clock moves by itself. scripts/film/shoot.mjs works it through window.__film. */
declare global {
  interface Window { __film?: { plan: typeof plan; lay: typeof lay; shoot: (p: number, rect: Rect, w: number, h: number, t?: number) => Promise<string> } }
}
const NEAR = 0.1, FAR = 80;
const soon = (ms: number) => new Promise((next) => setTimeout(next, ms));

function Crew({ progress, drawn }: { progress: { current: number }; drawn: boolean }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), advance = useThree((s) => s.advance), camera = useThree((s) => s.camera) as PerspectiveCamera;
  useEffect(() => {
    let live = true;
    /** Her body and head as she sits, and as she stands. */
    const cast = () => { let n = 0; scene.traverse((o) => { if ((o as Mesh).geometry?.attributes.aMat) n++; }); return n; };
    const take = (p: number, [x0, y0, x1, y1]: Rect, w: number, h: number, t = 0) => {
      const { pos, look } = filmed(p);
      progress.current = p;
      camera.position.set(...pos);
      camera.lookAt(...look);
      camera.updateMatrixWorld();
      camera.projectionMatrix.makePerspective(x0 * NEAR, x1 * NEAR, -y0 * NEAR, -y1 * NEAR, NEAR, FAR);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      gl.setSize(w, h, false);
      gl.shadowMap.needsUpdate = true;
      advance(t);
    };
    (async () => {
      await Promise.all([loadPart("priya", "standing"), loadPart("priya", "seated")]);
      // the room is drawn until everything in it has arrived: what is written on the walls, the laptop's screen, the floor's sheet, and her
      for (let still = 0; live && still < 12; still += drawn && cast() === 3 ? 1 : 0) { take(0.5, [-0.2, -0.2, 0.2, 0.2], 200, 200); await soon(150); }
      if (!live) return;
      window.__film = {
        plan, lay,
        shoot: async (p, rect, w, h, t) => {
          take(p, rect, w, h, t); // twice: what one frame asks React for is there in the next
          take(p, rect, w, h, t);
          if (gl.domElement.width !== w || gl.domElement.height !== h || cast() !== 3) throw new Error("the stage is not as it was");
          const blob = await new Promise<Blob | null>((done) => gl.domElement.toBlob(done));
          return new Promise<string>((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = fail; if (blob) r.readAsDataURL(blob); else fail(new Error("no picture")); });
        },
      };
    })();
    return () => { live = false; delete window.__film; };
  }, [gl, scene, camera, advance, progress, drawn]);
  return null;
}

export default function Camera() {
  const theme = useTheme(), progress = useRef(0);
  const [drawn, setDrawn] = useState(false);
  const done = useCallback(() => setDrawn(true), []);
  return (
    <div className="cs-scene cs-pin">
      {/* the laptop's screen is a copy of the page's own panel, so that has to be here, laid out as on a phone; the wide box makes it a sharp copy */}
      <div className="cs-stage"><Mock /></div>
      <div style={{ position: "absolute", top: 0, left: 0, width: 1000, height: 800 }}>
        <Canvas flat shadows="percentage" dpr={1} frameloop="never" camera={{ near: NEAR, far: FAR }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <Cabin progress={progress} shadow={TIERS.high.shadow} soft={TIERS.high.soft} theme={theme} onArt={done} />
          <Crew progress={progress} drawn={drawn} />
        </Canvas>
      </div>
    </div>
  );
}

"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import type { Group } from "three";
import { Figurine } from "../_people/Figurine";
import { TREATMENTS, type Face, type Treatment } from "../_people/face";
import type { Pose } from "../_people/load";
import type { Who } from "../_people/tones";
import { Seated, Show } from "./Show";
import { SoftFigurine } from "./Soft";
import { VIEWS, type Spin } from "./spin";
import { DESK, VIEWS as SHOTS, type View } from "./views";

const ONLY: Record<Pose, readonly Pose[]> = { standing: ["standing"], seated: ["seated"] };
const posed = (pose: Pose, figure: ReactNode) => (pose === "seated" ? <Seated>{figure}</Seated> : figure);
/** How the head is held for each face. */
const HELD: Record<Face, { nod?: number; turn?: number; tilt?: number }> = { calm: {}, speak: { nod: 0.06 }, think: { nod: -0.05, turn: -0.1, tilt: 0.08 }, blink: {} };

/** Front, three-quarter, side and back in one picture, each a quarter of the width apart. Made for a box twice as wide as it is tall. */
export function Turnaround({ who, pose }: { who: Who; pose: Pose }) {
  const tall = 2.05, gap = (tall * 2) / 4.4;
  return (
    <Show from={[0, 1.05, 14]} at={[0, 0.84, 0]} tall={tall}>
      {VIEWS.map(([name, turn], i) => (
        <group key={name} position={[(i - 1.5) * gap, 0, 0]} rotation={[0, turn, 0]}>{posed(pose, <Figurine who={who} pose={pose} poses={ONLY[pose]} shadows />)}</group>
      ))}
    </Show>
  );
}

/** Heads close up, side by side: three, unless `n` says otherwise. Made for a box n times as wide as it is tall. */
function Heads({ n = 3, children }: { n?: number; children: (i: number) => ReactNode }) {
  const tall = 0.68, gap = tall;
  return (
    <Show from={[0, 1.5, 7]} at={[0, 1.36, 0]} tall={tall} reach={1.6} light="studio" ground={false}>
      {Array.from({ length: n }, (_, i) => <group key={i} position={[(i - (n - 1) / 2) * gap, 0, 0]}>{children(i)}</group>)}
    </Show>
  );
}
const FACES: Face[] = ["calm", "speak", "think"];
/** One person at rest, speaking and thinking. */
export const Faces = ({ who }: { who: Who }) => <Heads>{(i) => <group rotation={[0, [0, -0.4, 0.4][i], 0]}><Figurine who={who} poses={ONLY.standing} face={FACES[i]} {...HELD[FACES[i]]} /></group>}</Heads>;
/** One person with each of the three face treatments, in the order of TREATMENTS. */
export const Treatments = ({ who, turned = 0 }: { who: Who; turned?: number }) => <Heads>{(i) => <group rotation={[0, turned, 0]}><Figurine who={who} poses={ONLY.standing} treatment={TREATMENTS[i].id} /></group>}</Heads>;
/** Today's face and the softer one, from the front and then turned: today's is the first of each pair. Made for a box four times as wide as it is tall. */
export const Softer = ({ who }: { who: Who }) => (
  <Heads n={4}>{(i) => <group rotation={[0, i < 2 ? 0 : -0.6, 0]}>{i % 2 ? <SoftFigurine who={who} /> : <Figurine who={who} poses={ONLY.standing} />}</group>}</Heads>
);
/** The same pairs across a desk, as the desk pictures are taken (see views.ts): today's first, then the softer one, for each woman. Made for a box 3.5 times as wide as it is tall. */
export function SofterAtDesk({ people }: { people: readonly Who[] }) {
  const { from, at, tall } = SHOTS.desk, gap = 0.75, n = people.length * 2;
  return (
    <Show from={[...from]} at={[...at]} tall={tall} light="studio" ground={false}>
      <mesh position={[0, DESK.top - 1, DESK.edge + 2]} renderOrder={-2}><boxGeometry args={[8, 2, 4]} /><meshBasicMaterial colorWrite={false} /></mesh>
      {people.flatMap((who, i) => [
        <group key={who} position={[(i * 2 - (n - 1) / 2) * gap, 0, 0]}><Figurine who={who} pose="seated" poses={ONLY.seated} /></group>,
        <group key={who + "-soft"} position={[(i * 2 + 1 - (n - 1) / 2) * gap, 0, 0]}><SoftFigurine who={who} pose="seated" /></group>,
      ])}
    </Show>
  );
}
/** The same three, whole and small: the size they are on a shelf. Made for a box 1.2 times as wide as it is tall. */
export function TreatmentsSmall({ who }: { who: Who }) {
  return (
    <Show from={[0, 1.6, 14]} at={[0, 0.8, 0]} tall={1.78} light="studio" ground={false}>
      {TREATMENTS.map((t, i) => <group key={t.id} position={[(i - 1) * 0.71, 0, 0]} rotation={[0, -0.2, 0]}><Figurine who={who} poses={ONLY.standing} treatment={t.id} /></group>)}
    </Show>
  );
}

function Turning({ table, children }: { table: { current: Spin }; children: ReactNode }) {
  const group = useRef<Group>(null), lean = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { const spin = table.current; spin.wake = () => invalidate(); return () => { spin.wake = () => {}; }; }, [table, invalidate]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), spin = table.current;
    if (!spin.held && spin.to !== null) {
      // asked to stop at a view: ease in to it, and let a new drag or a new view take over at any moment
      const gone = spin.still ? 1 : 1 - Math.exp(-dt * 8);
      spin.speed = ((spin.to - spin.angle) * gone) / dt;
      spin.angle += (spin.to - spin.angle) * gone;
      if (Math.abs(spin.to - spin.angle) < 0.002) { spin.angle = spin.to; spin.to = null; spin.speed = 0; }
    } else if (!spin.held) {
      // let go: the figure coasts and slows
      spin.angle += spin.speed * dt;
      spin.speed *= Math.exp(-dt * 3.4);
      if (Math.abs(spin.speed) < 0.03 || spin.still) spin.speed = 0;
    }
    // a figurine has weight: it leans a little into a fast turn and rights itself
    const want = spin.still ? 0 : Math.max(-0.07, Math.min(0.07, spin.speed * 0.012));
    lean.current += (want - lean.current) * (1 - Math.exp(-dt * 10));
    if (group.current) group.current.rotation.set(0, spin.angle, -lean.current, "YXZ");
    if (spin.held || spin.to !== null || spin.speed !== 0 || Math.abs(lean.current) > 0.001) invalidate();
  });
  return <group ref={group}>{children}</group>;
}

/** One figure that the page turns by hand. */
export function Turntable({ table, who, pose, face }: { table: { current: Spin }; who: Who; pose: Pose; face: Face }) {
  return (
    <Show from={[0, 1.2, 11]} at={[0, 0.84, 0]} tall={1.9}>
      <Turning table={table}>{posed(pose, <Figurine who={who} pose={pose} poses={ONLY[pose]} face={face} {...HELD[face]} shadows />)}</Turning>
    </Show>
  );
}

/** One person posed for a picture (see views.ts), in the studio's light: from the room's key, or from overhead for a picture taken from above, which is turned to face the table. `desk` hides whatever the desk would.
    `soft` shows her softer head instead (whole figures only: it is not made in layers); `room` lights her as the cabin does at this hour, to check a face by day and by night. */
export function Posed({ who, view, desk, yaw, layer, soft, room, onReady, ...head }: {
  who: Who; view: View; desk?: { top: number; edge: number }; yaw: number; layer?: "body" | "head"; soft?: boolean; room?: boolean; onReady?: () => void;
  face?: Face; treatment?: Treatment; nod?: number; turn?: number; tilt?: number;
}) {
  return (
    <Show from={view.from} at={view.at} tall={view.tall} up={view.up} light={room ? "room" : view.up ? "overhead" : "studio"} ground={false} still>
      {desk && <mesh position={[0, desk.top - 1, desk.edge + 2]} renderOrder={-2}><boxGeometry args={[8, 2, 4]} /><meshBasicMaterial colorWrite={false} /></mesh>}
      <group rotation={[0, yaw, 0]}>
        {soft ? <SoftFigurine who={who} pose={view.pose} onReady={onReady} face={head.face} nod={head.nod} turn={head.turn} tilt={head.tilt} />
          : <Figurine who={who} pose={view.pose} poses={ONLY[view.pose]} layer={layer} onReady={onReady} {...head} />}
      </group>
    </Show>
  );
}

"use client";

import { Figurine } from "@/components/cabin/people/Figurine";
import type { Face } from "@/components/cabin/people/face";
import type { Pose } from "@/components/cabin/people/load";
import type { Who } from "@/components/cabin/people/tones";
import { Show } from "./Show";
import type { View } from "./views";

const ONLY: Record<Pose, readonly Pose[]> = { standing: ["standing"], seated: ["seated"] };

/** One person posed for a picture (see views.ts), in the studio's light: from the room's key, or from overhead for a picture taken from above, which is turned to face the table. `desk` hides whatever the desk would.
    `room` lights them as the cabin does at this hour, to check a face by day and by night. */
export function Posed({ who, view, desk, yaw, layer, room, onReady, ...head }: {
  who: Who; view: View; desk?: { top: number; edge: number }; yaw: number; layer?: "body" | "head"; room?: boolean; onReady?: () => void;
  face?: Face; nod?: number; turn?: number; tilt?: number;
}) {
  return (
    <Show from={view.from} at={view.at} tall={view.tall} up={view.up} light={room ? "room" : view.up ? "overhead" : "studio"} ground={false} still>
      {desk && <mesh position={[0, desk.top - 1, desk.edge + 2]} renderOrder={-2}><boxGeometry args={[8, 2, 4]} /><meshBasicMaterial colorWrite={false} /></mesh>}
      <group rotation={[0, yaw, 0]}><Figurine who={who} pose={view.pose} poses={ONLY[view.pose]} layer={layer} onReady={onReady} {...head} /></group>
    </Show>
  );
}

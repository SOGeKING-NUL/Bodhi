import type { Pose } from "@/components/cabin/people/load";

type V3 = [number, number, number];
/** How a picture of a person is taken. Sizes are the saved picture's, in pixels; `tall` is how many metres fit its height. */
export interface View {
  pose: Pose; w: number; h: number; tall: number; at: V3; from: V3; up?: V3; yaw: number; desk?: boolean;
  /** The soft shadow drawn under the figure in its picture, and the row of the picture (in pixels) where the floor or the desk's far edge is. */
  shadow?: { on: "floor" | "desk" | "seat"; line?: number };
}

/* The pictures that stand in for a figurine wherever nothing turns (see Peg, DeskScene, TableScene in components/cabin/ui).
   They are lit from where the room's key light stands (Show.tsx reads it from components/cabin/scene/set.ts), except the one from above.
   One framing per view for the whole cast, so that swapping who is shown never moves anything. */
export const VIEWS = {
  /** Standing, a little turned, in Peg's box (64 by 104). */
  stand: { pose: "standing", w: 384, h: 624, tall: 1.72, at: [0, 0.795, 0], from: [0, 2.2, 14], yaw: -0.2, shadow: { on: "floor", line: 599 } },
  /** Across the desk: seated, from the candidate's chair, cut off by the desk's far edge, forearms resting on it. */
  desk: { pose: "seated", w: 720, h: 620, tall: 0.861, at: [0, 0.795, 0.2], from: [0, 2.35, 9.2], yaw: 0, desk: true, shadow: { on: "desk", line: 549 } },
  /** Seated, from straight above, facing down the picture: for the round table. */
  top: { pose: "seated", w: 288, h: 288, tall: 0.96, at: [0, 0.4, 0.2], from: [0, 30, 0.2], up: [0, 0, -1], yaw: 0, shadow: { on: "seat" } },
  /** The head, close. */
  face: { pose: "standing", w: 640, h: 640, tall: 0.52, at: [0, 1.365, 0], from: [0, 1.55, 8], yaw: 0 },
} as const satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;

/** Where the top of the desk is for someone seated (their seat is y = 0), and how near its edge comes to them. */
export const DESK = { top: 0.475, edge: 0.3 };

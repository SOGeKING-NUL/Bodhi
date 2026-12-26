"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, type ReactNode } from "react";
import { useTheme } from "../../_theme/useTheme";
import { LIGHT, Parts } from "../_scene/Cabin";
import { CHAIR_PARTS, DESK_Y, HER_CHAIR_Z, KEY_FROM, SEAT_Y, type Part } from "../_scene/set";
import { setOf } from "../_ui/paint";

type V3 = [number, number, number];

/* Every light here comes from where the room's key light stands (KEY_FROM in _scene/set.ts), so a figure and the room it is
   put into are lit from the same side and their shadows fall the same way. */
const KEY: V3 = [KEY_FROM[0], KEY_FROM[1], KEY_FROM[2]];
/** Straight down from as far away: a figure lit like this looks the same whichever way its picture is turned. */
const OVERHEAD: V3 = [0, Math.hypot(...KEY_FROM), 0];

/** The cabin's own light: day in the light variant, golden hour with the lamp on in the dark one. */
function Light({ reach }: { reach: number }) {
  const theme = useTheme(), l = LIGHT[theme], lamp = theme === "dark" ? 1 : 0;
  return <Lamps over={l.over} under={l.under} sky={l.sky[lamp]} from={KEY} colour={lamp ? l.warm : l.cool} key_={l.key[lamp]} reach={reach} />;
}
/** The light the pictures are made in: the same at any hour, so one picture serves every page. From the room's key, or from overhead. */
const Neutral = ({ reach, from }: { reach: number; from: V3 }) => <Lamps over="#FFFFFF" under="#DCD6CC" sky={2.05} from={from} colour="#FFF9F0" key_={1.9} reach={reach} />;

function Lamps({ over, under, sky, from, colour, key_, reach }: { over: string; under: string; sky: number; from: V3; colour: string; key_: number; reach: number }) {
  return (
    <>
      <hemisphereLight args={[over, under, sky]} />
      <directionalLight position={from} color={colour} intensity={key_} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 20]} />
      </directionalLight>
    </>
  );
}

function Aim({ at, up = UP }: { at: V3; up?: V3 }) {
  const camera = useThree((s) => s.camera), invalidate = useThree((s) => s.invalidate);
  const [x, y, z] = at, [ux, uy, uz] = up;
  useLayoutEffect(() => { camera.up.set(ux, uy, uz); camera.lookAt(x, y, z); invalidate(); }, [camera, invalidate, x, y, z, ux, uy, uz]);
  return null;
}
const UP: V3 = [0, 1, 0];

export interface Stage {
  /** Where the camera stands, what it looks at, and how many metres fit top to bottom. */
  from: V3; at: V3; tall: number;
  /** Which way is up in the picture, for a camera that looks straight down. */
  up?: V3;
  /** How far the shadow light must reach. */
  reach?: number;
  /** "room" follows the time of day like the cabin; "studio" is always the same, for pictures; "overhead" is the studio's light from straight above, for pictures that are turned. */
  light?: "room" | "studio" | "overhead";
  /** A floor that only catches the shadow. */
  ground?: boolean;
  /** A picture is being taken: twice the pixels, and the drawing is kept so that it can be read back. */
  still?: boolean;
  children: ReactNode;
}

/** A small stage on the page's own background. */
export function Show({ from, at, tall, up, reach = 3, light = "room", ground = true, still = false, children }: Stage) {
  const far = Math.hypot(from[0] - at[0], from[1] - at[1], from[2] - at[2]);
  return (
    <Canvas flat shadows dpr={still ? 2 : [1, 1.75]} frameloop="demand" camera={{ position: from, fov: (2 * Math.atan(tall / 2 / far) * 180) / Math.PI, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: still }}>
      <Aim at={at} up={up} />
      {light === "room" ? <Light reach={reach} /> : <Neutral reach={reach} from={light === "overhead" ? OVERHEAD : KEY} />}
      {children}
      {ground && <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 8]} /><shadowMaterial transparent opacity={0.2} /></mesh>}
    </Canvas>
  );
}

/** The near edge of her desk, cut short, where it stands once her chair is in: her forearms rest on it. */
const DESK_EDGE: Part[] = [{ min: [-0.42, DESK_Y - 0.08, -0.6 - HER_CHAIR_Z], max: [0.42, DESK_Y, -0.3 - HER_CHAIR_Z], color: "desk" }];

/** Her chair from the cabin and a piece of her desk, with whoever sits there. */
export function Seated({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <><Parts parts={[...CHAIR_PARTS, ...DESK_EDGE]} shadows set={setOf(theme)} /><group position={[0, SEAT_Y, 0]}>{children}</group></>;
}

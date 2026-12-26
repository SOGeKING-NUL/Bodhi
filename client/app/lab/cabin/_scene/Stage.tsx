"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { Cabin } from "./Cabin";
import { useTheme } from "../../_theme/useTheme";
import { MODEL, REACH, see } from "./Poster";
import { effects, ladder, startTier } from "./quality";
import { LAPTOP, SCREEN_AT, SCREEN_FACES } from "./set";
import { frameAt, mix } from "./timeline";

export interface StageProps {
  /** Scroll progress, 0 to 1. Read every frame, never copied into state. */
  progress: { current: number };
  /** Filled in with a function that asks for one more frame. */
  wake?: { current: () => void };
  /** Where the laptop screen must land at the end, in px inside the canvas. Left out: it covers the canvas. */
  screenRect?: { current: { cx: number; cy: number; w: number } | null };
  /** One frame, drawn once: no idle motion, no words beside it. */
  still?: boolean;
  phone?: boolean;
  onDrawn?: () => void;
}

const RAD = Math.PI / 180;
const PUSHED = Math.tan(15 * RAD);
const SCREEN = new Vector3(...SCREEN_AT), FACES = new Vector3(...SCREEN_FACES);
const pos = new Vector3(), look = new Vector3(), to = new Vector3(), head = new Vector3();
/** Between two sizes, so that a zoom feels even all the way. */
const grow = (a: number, b: number, t: number) => a * (b / a) ** t;

function Rig({ progress, wake, screenRect, still, phone, onDrawn, onSlow }: StageProps & { onSlow?: (average: number) => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  const onScreen = useRef(true);
  const drawn = useRef(false);
  const last = useRef({ p: -1, cast: NaN, ax: -1, ay: -1, w: 0, h: 0, box: { x: 0, y: 0, w: 0, h: 0 } });
  const cards = useRef<HTMLElement[] | null>(null);
  const pace = useRef({ frames: 0, spent: 0 });

  useEffect(() => {
    if (wake) wake.current = () => invalidate();
    const watch = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting; if (e.isIntersecting) invalidate(); });
    watch.observe(canvas);
    return () => { watch.disconnect(); if (wake) wake.current = () => {}; };
  }, [wake, invalidate, canvas]);

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const f = frameAt(progress.current);
    const was = last.current;

    // Too slow? Forty frames are timed (after a dozen that build shaders, and never across a pause); under thirty a second, the scene is asked to spend less.
    if (onSlow && !still && delta < 0.25 && ++pace.current.frames > 12) {
      pace.current.spent += delta;
      if (pace.current.frames === 52) {
        if (pace.current.spent / 40 > 1 / 30) onSlow(pace.current.spent / 40);
        pace.current = { frames: 0, spent: 0 };
      }
    }

    if (was.w !== width || was.h !== height) {
      // the poster's own box, so that the 3D picture opens exactly where the drawing is
      const el = canvas.closest(".cs-view")?.querySelector<HTMLElement>(".cs-poster");
      was.box = el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : { x: 16, y: 16, w: width - 32, h: height - 32 };
      was.w = width;
      was.h = height;
      was.p = -1;
    }
    /* The shadow map is drawn once and kept. It is drawn again only on a frame where something that throws a shadow has moved:
       the door, her, a chair, the laptop. Not when only the camera moves, and never on the clock. */
    const cast = f.door * 1.1 + f.priya.x * 2.3 + f.priya.y * 3.7 + f.priya.z * 5.3 + f.priya.yaw * 7.1 + f.priya.lean * 1.7 + f.priya.tip * 2.9 + f.priya.squash * 11 + (f.priya.seated ? 37 : 0)
      + f.herChair * 13 + f.yourChair.x * 17 + f.yourChair.turn * 19 + f.lid * 23 + f.laptopTurn * 29 + f.laptopZ * 31;
    state.gl.shadowMap.autoUpdate = false;
    if (was.cast !== cast) state.gl.shadowMap.needsUpdate = true;
    was.cast = cast;
    was.p = progress.current;

    /* The model view. k is the size of the picture (px for a tangent of 1) and (cx, cy) is where the point the camera looks at lands. */
    const { box } = was;
    const far = Math.min(box.w / MODEL.w, box.h / MODEL.h);
    const [fx, fy] = see(f.focus);
    const near = phone ? f.near.phone : f.near.wide;
    let k = grow(far, phone ? (width / 3.7) * REACH : far * 1.5, near);
    let cx = mix(box.x + box.w / 2 + far * (fx - MODEL.x - MODEL.w / 2), width * (phone || still ? 0.5 : 0.42), near) - k * fx;
    let cy = mix(box.y + box.h / 2 + far * (fy - MODEL.y - MODEL.h / 2), height * (phone ? 0.56 : 0.6), near) - k * fy;

    // your seat: the back wall fills the picture, unless the stage is so narrow that the desk would be cut
    const seat = height / 2 / Math.max(Math.min(0.295, (0.47 * height) / width), (0.31 * height) / width);
    k = grow(k, seat, f.down);
    cx = mix(cx, width / 2, f.down);
    cy = mix(cy, height / 2, f.down);
    pos.set(...f.pos);
    look.set(...f.look);

    if (f.push > 0) {
      // into the laptop: end square on to the screen, at the distance where it is exactly as wide as the DOM mock
      const rect = screenRect?.current ?? { cx: width / 2, cy: height / 2, w: Math.max(width, height * (LAPTOP.screenW / LAPTOP.screenH)) };
      to.copy(SCREEN).addScaledVector(FACES, (LAPTOP.screenW * height) / (2 * PUSHED * rect.w));
      pos.lerp(to, f.push);
      look.lerp(SCREEN, f.push);
      k = grow(k, height / 2 / PUSHED, f.push);
      cx = mix(cx, rect.cx, f.push);
      cy = mix(cy, rect.cy, f.push);
    }

    camera.position.copy(pos);
    camera.lookAt(look);
    camera.fov = (2 * Math.atan(height / 2 / k)) / RAD;
    camera.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height);
    camera.updateMatrixWorld();

    /* Tell the cards that stand beside her where her head is. Only those two cards, and only when it has moved a pixel:
       set on the stage, the properties are inherited, and every element in it is restyled on every frame. */
    if (!phone && !still) {
      head.set(f.priya.x, f.priya.y + 1.22, f.priya.z).project(camera);
      const ax = Math.round(((head.x + 1) / 2) * width), ay = Math.round(((1 - head.y) / 2) * height);
      if (ax !== was.ax || ay !== was.ay) {
        was.ax = ax;
        was.ay = ay;
        cards.current ??= [...(canvas.closest(".cs-stage")?.querySelectorAll<HTMLElement>(".cs-said") ?? [])];
        for (const card of cards.current) { card.style.setProperty("--ax", String(ax)); card.style.setProperty("--ay", String(ay)); }
      }
    }

    if (!drawn.current) {
      drawn.current = true;
      requestAnimationFrame(() => onDrawn?.());
    }
    if (!still && onScreen.current) state.invalidate(); // idle motion: the window lights, her bob
  });
  return null;
}

const FX = effects();

/** The WebGL stage. Load it with next/dynamic and ssr: false; the poster stands in until onDrawn.
    It starts on the tier quality.ts picks for the device and, unless the address fixed one, steps down its ladder while frames run slow.
    A step is taken only if the one before it made the frames at least a sixth quicker: when it did not, it is the page that is slow,
    not the picture, and fewer pixels will not help. It is memoised: the words over it change often, and it need not be drawn again for them. */
function Stage(props: StageProps) {
  const theme = useTheme();
  const [start] = useState(() => startTier(!!props.phone));
  const steps = useMemo(() => ladder(start.tier, !!props.phone), [start, props.phone]);
  const [step, setStep] = useState(0);
  const pace = useRef({ before: Infinity, done: false });
  const slower = useCallback((average: number) => {
    if (pace.current.done) return;
    if (average > pace.current.before * 0.85) { pace.current.done = true; return; }
    pace.current.before = average;
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }, [steps]);
  const { dpr, shadow, soft } = steps[Math.min(step, steps.length - 1)], size = FX.shadow ? shadow : 0;
  return (
    <Canvas flat shadows={size ? "percentage" : false} dpr={[1, dpr]} frameloop="demand" camera={{ near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true }} data-tier={step ? `${start.tier}-${step}` : start.tier}>
      <Rig {...props} onSlow={start.fixed ? undefined : slower} />
      <Cabin progress={props.progress} still={props.still} shadow={size} soft={soft} theme={theme} />
    </Canvas>
  );
}
export default memo(Stage);

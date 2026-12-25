"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { Cabin } from "./Cabin";
import { useTheme } from "../../_theme/useTheme";
import { MODEL, REACH, see } from "./Poster";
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

function Rig({ progress, wake, screenRect, still, phone, onDrawn }: StageProps) {
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  const onScreen = useRef(true);
  const drawn = useRef(false);
  const last = useRef({ p: -1, w: 0, h: 0, box: { x: 0, y: 0, w: 0, h: 0 } });

  useEffect(() => {
    if (wake) wake.current = () => invalidate();
    const watch = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting; if (e.isIntersecting) invalidate(); });
    watch.observe(canvas);
    return () => { watch.disconnect(); if (wake) wake.current = () => {}; };
  }, [wake, invalidate, canvas]);

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const f = frameAt(progress.current);
    const was = last.current;

    if (was.w !== width || was.h !== height) {
      // the poster's own box, so that the 3D picture opens exactly where the drawing is
      const el = canvas.closest(".cs-view")?.querySelector<HTMLElement>(".cs-poster");
      was.box = el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : { x: 16, y: 16, w: width - 32, h: height - 32 };
      was.w = width;
      was.h = height;
      was.p = -1;
    }
    // nothing that throws a shadow moves on the clock, so the shadows are only drawn again when the scene has moved on
    state.gl.shadowMap.autoUpdate = false;
    state.gl.shadowMap.needsUpdate = was.p !== progress.current;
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

    // tell the DOM where her head is, so her words can stand beside her
    if (!phone && !still) {
      head.set(f.priya.x, f.priya.y + 1.22, f.priya.z).project(camera);
      const stage = canvas.closest<HTMLElement>(".cs-stage");
      stage?.style.setProperty("--ax", (((head.x + 1) / 2) * width).toFixed(1));
      stage?.style.setProperty("--ay", (((1 - head.y) / 2) * height).toFixed(1));
    }

    if (!drawn.current) {
      drawn.current = true;
      requestAnimationFrame(() => onDrawn?.());
    }
    if (!still && onScreen.current) state.invalidate(); // idle motion: the window lights, her bob
  });
  return null;
}

/** The WebGL stage. Load it with next/dynamic and ssr: false; the poster stands in until onDrawn. */
export default function Stage(props: StageProps) {
  const shadows = !props.phone;
  const theme = useTheme();
  return (
    <Canvas flat shadows={shadows} dpr={[1, props.phone ? 1.5 : 1.75]} frameloop="demand" camera={{ near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true }}>
      <Rig {...props} />
      <Cabin progress={props.progress} still={props.still} shadows={shadows} theme={theme} />
    </Canvas>
  );
}

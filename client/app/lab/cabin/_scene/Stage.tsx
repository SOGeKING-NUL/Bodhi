"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { Cabin, prepare } from "./Cabin";
import { useTheme } from "../../_theme/useTheme";
import { MODEL, REACH, see } from "./Poster";
import { effects, ladder, startTier } from "./quality";
import { LAPTOP, SCREEN_AT, SCREEN_FACES } from "./set";
import { away, frameAt, mix, WINGS } from "./timeline";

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
  /** The browser has taken the graphics context away (a phone short of memory does), and then given it back. The picture is gone meanwhile. */
  onLost?: () => void;
  onRestored?: () => void;
}

const RAD = Math.PI / 180;
const PUSHED = Math.tan(15 * RAD);
const SCREEN = new Vector3(...SCREEN_AT), FACES = new Vector3(...SCREEN_FACES);
const pos = new Vector3(), look = new Vector3(), to = new Vector3(), head = new Vector3();
/** Between two sizes, so that a zoom feels even all the way. */
const grow = (a: number, b: number, t: number) => a * (b / a) ** t;

function Rig({ progress, wake, screenRect, still, phone, onDrawn, onLost, onRestored, onSlow, lively }: StageProps & { onSlow?: (gap: number) => void; lively: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  const onScreen = useRef(true);
  const drawn = useRef(false);
  const last = useRef({ p: -1, moved: false, cast: NaN, ax: -1, ay: -1, w: 0, h: 0, box: { x: 0, y: 0, w: 0, h: 0 } });
  const cards = useRef<HTMLElement[] | null>(null);
  const pace = useRef<number[]>([]);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(idle.current), []);

  useEffect(() => {
    if (wake) wake.current = () => invalidate();
    const watch = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting; if (e.isIntersecting) invalidate(); });
    watch.observe(canvas);
    const lost = (e: Event) => { e.preventDefault(); onLost?.(); }, back = () => onRestored?.();
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    invalidate();
    return () => { watch.disconnect(); canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back); if (wake) wake.current = () => {}; };
  }, [wake, invalidate, canvas, onLost, onRestored]);

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const f = frameAt(progress.current);
    const was = last.current;

    clearTimeout(idle.current);
    /* Too slow? Only the frames of a scroll are timed: this one and the one before it both moved the scene, so a frame drawn after a rest
       (a blink, the windows twinkling) is never counted. Forty at a time; if the middle one took longer than a twenty-sixth of a second, the scene is asked to spend less. */
    const moved = was.p !== progress.current;
    if (onSlow && !still && moved && was.moved && delta < 0.25 && pace.current.push(delta) === 40) {
      const gap = pace.current.sort((a, b) => a - b)[20];
      pace.current = [];
      if (gap > 1 / 26) onSlow(gap);
    }
    was.moved = moved;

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

    /* Tell the cards that stand beside her where her head is. Only those two cards, only while one of them is on or in the wings, and only when it has moved a pixel. */
    if (!phone && !still && Math.min(away(progress.current, "hi"), away(progress.current, "editor")) < WINGS) {
      head.set(f.priya.x, f.priya.y + 1.22, f.priya.z).project(camera);
      const ax = Math.round(((head.x + 1) / 2) * width), ay = Math.round(((1 - head.y) / 2) * height);
      if (ax !== was.ax || ay !== was.ay) {
        was.ax = ax;
        was.ay = ay;
        cards.current ??= [...(canvas.closest(".cs-stage")?.querySelectorAll<HTMLElement>(".cs-said") ?? [])];
        for (const card of cards.current) { card.style.setProperty("--cs-ax", String(ax)); card.style.setProperty("--cs-ay", String(ay)); }
      }
    }

    if (!drawn.current) {
      drawn.current = true;
      requestAnimationFrame(() => onDrawn?.());
    }
    /* Another frame is asked for only if something will have moved by then: she is speaking (the next frame); after dark the windows
       over there twinkle (ten times a second); by day she is about to blink, or to open her eyes again (at that moment). Scrolling wakes
       the scene by itself. Nothing at all once the picture has given way to the editor. */
    if (!still && onScreen.current && progress.current < 0.985) {
      const t = state.clock.elapsedTime % 4.6;
      if (f.speaking > 0) state.invalidate();
      else if (lively) idle.current = setTimeout(invalidate, 100);
      else if (progress.current > 0.095) idle.current = setTimeout(invalidate, (t > 4.48 ? 4.6 - t : 4.48 - t) * 1000 + 8);
    }
  });
  return null;
}

const FX = effects();
/** Nothing in the scene can be pressed. Fiber's own handlers would read where the pointer is on every turn of the wheel, and to answer the page has to be laid out there and then. */
const DEAF = () => ({ enabled: false, priority: 0 });

/** Builds every shader the room uses before anything is drawn, all together and, where the browser can, off the main thread. The poster is still up. */
function Shaders({ done }: { done: () => void }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera);
  useEffect(() => {
    let live = true;
    const go = () => { if (live) done(); }, late = setTimeout(go, 3000); // never wait for ever
    // in a task of its own: putting the room into the scene has just taken one
    const soon = setTimeout(() => { gl.compileAsync(scene, camera).then(go, go); });
    return () => { live = false; clearTimeout(late); clearTimeout(soon); };
  }, [gl, scene, camera, done]);
  return null;
}

/** The WebGL stage. Load it with next/dynamic and ssr: false; the poster stands in until onDrawn.
    It comes up in steps, so that a slow phone is never held for long: the room is got ready (Cabin's prepare), then mounted, then its shaders are built,
    and only then is the first frame drawn.
    It starts on the tier quality.ts picks for the device and, unless the address fixed one, steps down its ladder when a scroll runs slow.
    A step only ever changes how many pixels are drawn (and once, the shadow map's size): nothing that builds a shader. If a step did not make
    the frames at least a sixth quicker, the picture was not what was slow: it is taken back, and the scene is left alone from then on.
    It is memoised: the words over it change often, and it need not be drawn again for them. */
function Live(props: StageProps) {
  const theme = useTheme();
  const [start] = useState(() => startTier(!!props.phone));
  const steps = useMemo(() => ladder(start.tier, !!props.phone), [start, props.phone]);
  const [step, setStep] = useState(0);
  const pace = useRef({ before: Infinity, done: false });
  const slower = useCallback((gap: number) => {
    if (pace.current.done) return;
    const helped = gap < pace.current.before * 0.85;
    pace.current = { before: gap, done: !helped };
    setStep((s) => (helped ? Math.min(s + 1, steps.length - 1) : Math.max(s - 1, 0)));
  }, [steps]);
  const [idle, setIdle] = useState(false), [made, setMade] = useState(false), [built, setBuilt] = useState(false);
  // Its files arrive with the page's first scripts, but its work waits until the page has taken itself over and has a moment: done in the middle of that, the two make one long task.
  useEffect(() => {
    let live = true;
    const go = () => { if (!live) return; setIdle(true); prepare().then(() => { if (live) setMade(true); }); };
    const calm = "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 2000 }) : 0, timer = calm ? undefined : setTimeout(go, 200);
    return () => { live = false; if (calm) cancelIdleCallback(calm); clearTimeout(timer); };
  }, []);
  const ready = useCallback(() => setBuilt(true), []);
  const { dpr, shadow, soft } = steps[Math.min(step, steps.length - 1)], size = FX.shadow ? shadow : 0;
  if (!idle) return null;
  return (
    <Canvas events={DEAF} flat shadows={size ? "percentage" : false} dpr={[1, dpr]} frameloop={built ? "demand" : "never"} resize={{ scroll: false }} camera={{ near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => { gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; }} data-tier={step ? `${start.tier}-${step}` : start.tier}>
      {/* the canvas and its graphics context come first, in a task of their own; the room goes into it when it is ready */}
      {made && (
        <>
          {built && <Rig {...props} onSlow={start.fixed ? undefined : slower} lively={theme !== "light"} />}
          <Cabin progress={props.progress} still={props.still} shadow={size} soft={soft} theme={theme} />
          <Shaders done={ready} />
        </>
      )}
    </Canvas>
  );
}
const never = () => () => {};
/** On the server, and for the one render in which the browser takes the server's page over, there is nothing to draw. */
function Stage(props: StageProps) {
  return useSyncExternalStore(never, () => true, () => false) ? <Live {...props} /> : null;
}
export default memo(Stage);

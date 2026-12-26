"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { FACE_CELL, faceTexture, TREATMENT, type Face, type Treatment } from "./face";
import { loadPart, type Part, type Pose } from "./load";
import { bodyMaterial, headMaterial } from "./material";
import { CAST, type Who } from "./tones";

/** How a figurine is held: which body, how the head sits on the neck (radians), which face is painted on. */
export interface Held { pose: Pose; nod: number; turn: number; tilt: number; face: Face }
/** For a scene that poses her every frame without going through React. */
export interface FigurineHandle { hold(next: Partial<Held>): void }

interface Props extends Partial<Held> {
  who: Who;
  shadows?: boolean;
  ref?: Ref<FigurineHandle>;
  /** How the eyes are painted. The default is the one used everywhere. */
  treatment?: Treatment;
  /** Which bodies to fetch. Both, unless a page only ever shows one: the one in use comes first, the other after it. */
  poses?: readonly Pose[];
  /** For pictures made in two layers: only the body, or only the head with the body hiding what is behind it. */
  layer?: "body" | "head";
  /** Called once every body asked for has arrived. */
  onReady?: () => void;
}

const BOTH: readonly Pose[] = ["standing", "seated"];
/** Draws nothing, but hides what is behind it. */
const UNSEEN = new MeshBasicMaterial({ colorWrite: false });

/** A painted clay figurine, standing on y = 0 or sitting on it, facing +z. Nothing is drawn until its meshes arrive. */
export function Figurine({ who, shadows = false, ref, pose = "standing", nod = 0, turn = 0, tilt = 0, face = "calm", treatment = TREATMENT, poses = BOTH, layer, onReady }: Props) {
  const invalidate = useThree((s) => s.invalidate), gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera);
  const alt = treatment === "painted" ? "painted" : undefined, key = `${who}/${alt ?? ""}/`;
  const [got, setGot] = useState<Record<string, Part>>({});
  const held = useRef<Held>({ pose, nod, turn, tilt, face });
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; }, [onReady]);
  useEffect(() => {
    let live = true;
    const first = held.current.pose, order = [...poses].sort((a, b) => +(b === first) - +(a === first));
    (async () => {
      for (const p of order) {
        const part = await loadPart(who, p, alt).catch(() => null); // not everyone has both bodies
        if (!live) return;
        if (part) setGot((g) => ({ ...g, [key + p]: part }));
      }
      ready.current?.();
    })();
    return () => { live = false; };
  }, [who, alt, key, poses]);

  const paint = useMemo(() => ({ body: bodyMaterial(CAST[who]), head: headMaterial(CAST[who], faceTexture(CAST[who], treatment)) }), [who, treatment]);
  useEffect(() => () => { paint.body.dispose(); paint.head.dispose(); }, [paint]);
  /* Her two shaders are the dearest in the scene to build: half a second and more on a phone, and if the first frame that draws her has to
     wait for them the page stops. So they are built ahead, on one small triangle, two frames after the stage starts (the room's own come first);
     where the browser can, that happens off the main thread. She is shown when they are ready, or after four seconds whatever happens. */
  const [built, setBuilt] = useState<object | null>(null);
  useEffect(() => {
    let live = true;
    const speck = new BufferGeometry(), probe = new Group();
    speck.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    speck.setAttribute("normal", new BufferAttribute(new Float32Array(9), 3));
    probe.add(new Mesh(speck, paint.body), new Mesh(speck, paint.head));
    const done = () => { if (live) { setBuilt(paint); invalidate(); } };
    const late = setTimeout(done, 4000);
    const soon = requestAnimationFrame(() => requestAnimationFrame(() => { gl.compileAsync(probe, camera, scene).then(done, done); }));
    return () => { live = false; clearTimeout(late); cancelAnimationFrame(soon); speck.dispose(); };
  }, [paint, gl, scene, camera, invalidate]);

  const standing = got[key + "standing"], seated = got[key + "seated"], any = standing ?? seated;
  const bodies = useRef<Partial<Record<Pose, Mesh | null>>>({}), neck = useRef<Group>(null);
  const moved = useRef(false);

  const hold = useCallback((next: Partial<Held>) => {
    const h = Object.assign(held.current, next);
    // a body that has not arrived yet is stood in for by the one that has
    const shown = (h.pose === "seated" ? seated ?? standing : standing ?? seated), as: Pose = shown === seated && seated ? "seated" : "standing";
    if (!shown || !neck.current) return;
    for (const p of BOTH) { const m = bodies.current[p]; if (m) m.visible = p === as; }
    neck.current.position.fromArray(shown.neck);
    neck.current.rotation.set(h.nod, h.turn, h.tilt, "YXZ");
    paint.head.uniforms.uFaceCell.value.fromArray(FACE_CELL[h.face]);
  }, [standing, seated, paint]);

  useImperativeHandle(ref, () => ({ hold }), [hold]);
  useLayoutEffect(() => {
    hold({ pose, nod, turn, tilt, face });
    moved.current = true;
    invalidate();
  }, [hold, invalidate, pose, nod, turn, tilt, face]);
  // the scene only redraws its shadows when it has moved on; a figure that has just arrived or changed asks for them
  useFrame(({ gl }) => { if (moved.current) { gl.shadowMap.needsUpdate = true; moved.current = false; } });

  if (!any || built !== paint) return null;
  const cloth = layer === "head" ? UNSEEN : paint.body, cast = shadows && layer !== "head";
  return (
    <group>
      {standing && <mesh ref={(m) => { bodies.current.standing = m; }} geometry={standing.body} material={cloth} castShadow={cast} renderOrder={layer === "head" ? -1 : 0} />}
      {seated && <mesh ref={(m) => { bodies.current.seated = m; }} geometry={seated.body} material={cloth} castShadow={cast} renderOrder={layer === "head" ? -1 : 0} />}
      <group ref={neck} visible={layer !== "body"}><mesh geometry={any.head} material={paint.head} castShadow={cast} /></group>
    </group>
  );
}

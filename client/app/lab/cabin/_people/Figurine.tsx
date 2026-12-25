"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import { MeshBasicMaterial, type Group, type Mesh } from "three";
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
  const invalidate = useThree((s) => s.invalidate);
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

  if (!any) return null;
  const cloth = layer === "head" ? UNSEEN : paint.body, cast = shadows && layer !== "head";
  return (
    <group>
      {standing && <mesh ref={(m) => { bodies.current.standing = m; }} geometry={standing.body} material={cloth} castShadow={cast} renderOrder={layer === "head" ? -1 : 0} />}
      {seated && <mesh ref={(m) => { bodies.current.seated = m; }} geometry={seated.body} material={cloth} castShadow={cast} renderOrder={layer === "head" ? -1 : 0} />}
      <group ref={neck} visible={layer !== "body"}><mesh geometry={any.head} material={paint.head} castShadow={cast} /></group>
    </group>
  );
}

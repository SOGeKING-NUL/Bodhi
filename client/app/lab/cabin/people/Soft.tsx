"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FACE_CELL, faceTexture, type Face } from "../_people/face";
import { loadManifest, loadMesh, loadPart, type Baked, type Part, type Pose } from "../_people/load";
import { bodyMaterial, headMaterial } from "../_people/material";
import { SOFT, type Who } from "../_people/tones";

/* A woman with her softer head (the alternate head baked as `soft`, see scripts/people/cast.mjs), its paint, and the body baked for it
   (`softer` in the manifest: the softer neck, and a blouse that stops where the neck begins).
   It stands in for Figurine only on this page, while the softer faces are a proposal and the site must not change: once they are chosen
   the soft head and bodies are baked as hers, `soft` moves into CAST, Figurine draws her as she is, and this file goes. */

/** A person as baked, with the bodies made for a softer head where there are any. */
type Softer = Baked & { softer?: Partial<Record<Pose, { body: string }>> };
/** Her softer head on the body made for it (or, where none is, on the body she has). */
async function loadSoft(who: Who, pose: Pose): Promise<Part> {
  const [part, all] = await Promise.all([loadPart(who, pose, "soft"), loadManifest()]), own = (all.people[who] as Softer).softer?.[pose];
  return own ? { ...part, body: await loadMesh(own.body) } : part;
}

/** How matte her hair is (the family's is 0.42). */
const HAIR_ROUGH = 0.6;

export function SoftFigurine({ who, pose = "standing", nod = 0, turn = 0, tilt = 0, face = "calm", onReady }: {
  who: Who; pose?: Pose; nod?: number; turn?: number; tilt?: number; face?: Face; onReady?: () => void;
}) {
  const invalidate = useThree((s) => s.invalidate), look = SOFT[who];
  const [got, setGot] = useState<{ of: string; part: Part } | null>(null);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; }, [onReady]);
  useEffect(() => {
    let live = true;
    loadSoft(who, pose).then((part) => { if (live) setGot({ of: who + pose, part }); }, () => {});
    return () => { live = false; };
  }, [who, pose]);
  const paint = useMemo(() => {
    if (!look) return null;
    const head = headMaterial(look, faceTexture(look));
    // what material.ts will do for a soft look once these heads are hers: hair with a broad, dim sheen in place of one hard spot, and her own frames
    head.uniforms.uRough.value.y = HAIR_ROUGH;
    if (look.soft?.frames) head.uniforms.uPaint.value[2].set(look.soft.frames);
    return { body: bodyMaterial(look), head };
  }, [look]);
  useEffect(() => () => { paint?.body.dispose(); paint?.head.dispose(); }, [paint]);

  const part = got?.of === who + pose ? got.part : null;
  useLayoutEffect(() => {
    if (!part || !paint) return;
    paint.head.uniforms.uFaceCell.value.fromArray(FACE_CELL[face]);
    invalidate();
    ready.current?.();
  }, [part, paint, face, nod, turn, tilt, invalidate]);

  if (!part || !paint) return null;
  return (
    <group>
      <mesh geometry={part.body} material={paint.body} />
      <group position={part.neck} rotation={[nod + (look?.soft?.held ?? 0), turn, tilt, "YXZ"]}><mesh geometry={part.head} material={paint.head} /></group>
    </group>
  );
}

import { Color, ShaderMaterial, UniformsLib, UniformsUtils, Vector2, Vector4, type Texture } from "three";
import { PAINT } from "../_ui/paint";
import { FACE_RECT } from "./face";
import { FRAG, VERT } from "./shader";
import { ZARI, type Look, type Weave } from "./tones";

/* The two paint jobs. The slots are in the order the meshes were baked with (see `mats` in scripts/people). */
const slots = (...on: number[]) => new Vector4(...[0, 1, 2, 3].map((i) => (on.includes(i) ? 1 : 0)));
const WEAVE: Record<Weave, number> = { zari: 0, handloom: 1, check: 2, plain: 3, khadi: 4 };
/** Painted skin is a little smoother than bare clay. */
const SKIN_ROUGH = 0.66;
/** On a softer head, how wide the soft edge between skin and hair is: about a millimetre and a half, as a part of the mesh's paint range (see RANGE in scripts/people/mesh.mjs). */
const SOFT_EDGE = 0.035;

function clay(paints: string[], uniforms: Record<string, { value: unknown }>) {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    lights: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      uPaint: { value: paints.map((p) => new Color(p)) },
      uCloth: { value: slots() }, uEdged: { value: slots() }, uSkin: { value: slots() }, uHair: { value: slots() }, uShiny: { value: slots() }, uRough: { value: new Vector4(0.86, 0.86, 0.86, 0.86) },
      uWeave: { value: 3 }, uHands: { value: 0 }, uZari: { value: new Color(ZARI) }, uTrim: { value: new Color(paints[0]) },
      uFace: { value: null }, uFaceRect: { value: new Vector4(...FACE_RECT) }, uFaceCell: { value: new Vector2(0, 1) }, uFaceOn: { value: 0 }, uSoft: { value: 0 }, uEdge: { value: 0 }, uGrey: { value: 0 },
      ...uniforms,
    },
  });
}

/** cloth, second cloth, skin, prop. Only a saree is edged (its border is baked into the mesh); a braid on the body is combed like hair. */
export function bodyMaterial(look: Look) {
  const saree = look.weave === "zari" || look.weave === "handloom";
  return clay([look.cloth, look.second, look.skin, look.prop], {
    uCloth: { value: slots(0) }, uEdged: { value: saree ? slots(0, 1) : slots() }, uSkin: { value: slots(2) }, uHair: { value: look.prop === look.hair ? slots(3) : slots() },
    uWeave: { value: WEAVE[look.weave] }, uHands: { value: 1 }, uTrim: { value: new Color(look.trim) },
    uRough: { value: new Vector4(saree ? 0.7 : 0.88, 0.86, SKIN_ROUGH, look.prop === look.hair ? 0.44 : 0.5) }, // silk has more sheen than cotton; what is held is smoother than cloth
  });
}

/** skin, hair, frames, gold (her earrings); the face is a picture laid over the front of the skin */
export const headMaterial = (look: Look, face: Texture) => {
  const soft = look.soft?.more; // one of the softer heads: hair with light and dark in it, a broad dim sheen in place of one hard spot, soft edges, her own frames (see FRAG)
  return clay([look.skin, look.hair, look.soft?.frames ?? PAINT.frames, ZARI], {
    uSkin: { value: slots(0) }, uHair: { value: slots(1) }, uShiny: { value: slots(2, 3) }, uRough: { value: new Vector4(SKIN_ROUGH, soft ? 0.72 : 0.42, 0.14, 0.12) }, uFace: { value: face }, uFaceOn: { value: 1 },
    uSoft: { value: soft ? 1 : 0 }, uEdge: { value: soft ? SOFT_EDGE : 0 }, uGrey: { value: soft?.grey ?? 0 },
  });
};

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearSRGBColorSpace, MeshLambertMaterial, MeshStandardMaterial, RGBAFormat, ShaderChunk, Vector3, type CanvasTexture, type DirectionalLight, type Group, type HemisphereLight, type MeshBasicMaterial } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAINT, setOf } from "../_ui/paint";
import type { Theme } from "../../_theme/useTheme";
import { Figurine, type FigurineHandle } from "../_people/Figurine";
import { loadPart, type Pose } from "../_people/load";
import { build, footprints, pictures, shadeCorners, tint, type Built } from "./build";
import { settled, TURN, whenCalm } from "./calm";
import { effects } from "./quality";
import { BLIND, CHAIR_PARTS, CHAIR_PRINT, DESK_Y, DOOR, DOOR_PARTS, FOOTPRINTS, GLOW_FROM, KEY_FROM, LAMP_AT, POLISH, LAMP_TURN, LAPTOP, LAPTOP_BASE, LAPTOP_LID, LIGHT, POOL_AT, ROOM, STILL, SUN, TABLE_PARTS, TUBE, VISITOR_PARTS, WINDOW, type Kind, type Part } from "./set";
import { artTexture, blobTexture, codeTexture, floorTexture, grainTexture, mottleTexture, pageFonts, peelTexture, plainTexture, poolTexture, screenTexture, SHEET, standing, SUN_EDGE, sunTexture, viewTexture, weaveTexture } from "./textures";
import { frameAt, mix, type Frame } from "./timeline";
import { HER_CHAIR_AT, type Layer } from "./views";

export { LIGHT };
type Room = ReturnType<typeof setOf>;

/* One material for each kind of surface, shared by every mesh and every canvas on the page. A part's colour is in its corners.
   A shader takes a tenth of a second or more to build the first time it is used, and the first picture waits for all of them.
   So the room is drawn by three: every lit surface has a sheet and colours in its corners (plain paint has a white sheet),
   and everything unlit, see-through or not, is drawn as see-through with a sheet (a white one where it has no pattern). */
const FX = effects();
/* What the polished surfaces mirror: the room itself, as a tiny picture of all the way round, made here from the room's own light: bright above,
   darker below, and brightest towards the window (at night, the tube light). Three renders it down once, when the shaders are built, into the blurred
   copies a rough surface looks up. One for each time of day and colour option, kept for the life of the page: each is 8 kB. */
const ENVS = new Map<string, DataTexture>(), GLOW = new Vector3(...GLOW_FROM).normalize(), WINDOW_GAIN = 3.5; // a window is brighter than the room it lights; much more than this and the whole floor mirrors it white
function mirrored(sky: Color, ground: Color, glow: Color) {
  const key = sky.getHexString() + ground.getHexString() + glow.getHexString(), had = ENVS.get(key);
  if (had) return had;
  const W = 64, H = 32, px = new Uint16Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lat = ((j + 0.5) / H - 0.5) * Math.PI, lon = ((i + 0.5) / W - 0.5) * 2 * Math.PI, y = Math.sin(lat), x = Math.cos(lat) * Math.cos(lon), z = Math.cos(lat) * Math.sin(lon);
    const t = Math.min(1, Math.max(0, (y + 0.15) / 0.65)), up = t * t * (3 - 2 * t), lobe = WINDOW_GAIN * Math.max(0, x * GLOW.x + y * GLOW.y + z * GLOW.z) ** 30;
    px.set([mix(ground.r, sky.r, up) + lobe * glow.r, mix(ground.g, sky.g, up) + lobe * glow.g, mix(ground.b, sky.b, up) + lobe * glow.b, 1].map(DataUtils.toHalfFloat), (j * W + i) * 4);
  }
  const env = new DataTexture(px, W, H, RGBAFormat, HalfFloatType, EquirectangularReflectionMapping);
  env.colorSpace = LinearSRGBColorSpace;
  env.magFilter = env.minFilter = LinearFilter;
  env.needsUpdate = true;
  ENVS.set(key, env);
  return env;
}
const envOf = (theme: Theme, glow: string) => mirrored(new Color(LIGHT[theme].over).multiplyScalar(0.9), new Color(LIGHT[theme].under).multiplyScalar(0.35), new Color(theme === "dark" ? glow : LIGHT[theme].over).multiplyScalar(LIGHT[theme].glow));

/** How each kind of surface answers light: how rough it is on average, how far the marks on its sheet roughen it (`vary`), how much of a metal it is,
    and how deep the sheet's marks stand as a relief (`bump`). How much of the room it mirrors is POLISH, in set.ts. */
const FINISH: Record<Kind, { rough: number; vary: number; metal: number; bump: number }> = {
  paint: { rough: 0.9, vary: 0.4, metal: 0, bump: 0.5 }, // distemper
  wood: { rough: 0.5, vary: 1.1, metal: 0, bump: 0.45 }, // satin varnish, dull in the pores
  cloth: { rough: 1, vary: 0, metal: 0, bump: 1.2 },
  // ponytail: painted steel and brass share one material, so both are part metal; a metal of its own is one more draw call each for the room, the door, the chairs and the laptop
  steel: { rough: 0.36, vary: 1.2, metal: 0.3, bump: 0.5 },
  floor: { rough: 0.42, vary: 1.6, metal: 0, bump: 0.35 }, // polished chips, rougher joints
  glass: { rough: 0.1, vary: 0, metal: 0, bump: 0 },
};
type Skin = MeshLambertMaterial | MeshStandardMaterial;
/** The standard shader, with two changes. The sheet doubles as the roughness map: its dark marks (the grain, the pores, the joints) are the rough places,
    its light ones the smooth (the material's colour is the sheet's gain, so sheet times colour is 1 on average and the average roughness is the one asked for).
    And what is mirrored lights only the shine: the room's even light is already the sky light's, and counting it twice would wash the colours out. */
function finish(this: MeshStandardMaterial, shader: { uniforms: Record<string, { value: unknown }>; fragmentShader: string }) {
  shader.uniforms.uVary = { value: this.userData.vary };
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float uVary;")
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness;\n#ifdef USE_MAP\n\troughnessFactor = clamp( roughness + uVary * ( 1.0 - sampledDiffuseColor.g * diffuse.g ), 0.06, 1.0 );\n#endif")
    .replace("#include <lights_fragment_maps>", ShaderChunk.lights_fragment_maps.replace(/\w+ \+= getIBLIrradiance\( geometryNormal \);/g, "")); // whatever three calls the sum this year: left in, every top that faces the sky is washed out
}
/** A lit surface. With `rough` off it is plain Lambert, as dull as paper; with `noise` off its sheet is blank, so it has no relief either. */
function skin(map: CanvasTexture, kind: Kind, polish = POLISH[kind]): Skin {
  const color = new Color().setScalar(map.userData.gain as number);
  if (!FX.rough) return new MeshLambertMaterial({ vertexColors: true, map, color });
  const { rough, vary, metal, bump } = FINISH[kind];
  const m = new MeshStandardMaterial({ vertexColors: true, map, color, roughness: rough, metalness: metal, envMap: envOf("light", "#fff"), envMapIntensity: Math.min(1, polish * 1.5) }); // a desk seen from a chair is seen at a glance, where everything mirrors: at full strength the wood goes pale
  if (FX.noise && bump) { m.bumpMap = map; m.bumpScale = bump; }
  m.userData.vary = vary;
  m.onBeforeCompile = finish;
  return m;
}
let skins: (Record<Kind, Skin> & { plain: CanvasTexture }) | undefined;
const redraw = new Set<() => void>(), cones = new Set<Skin>();
function surfaces() {
  if (skins) return skins;
  const plain = plainTexture(), sheet = (make: () => CanvasTexture) => (FX.noise ? make() : plain);
  const floor = FX.noise ? floorTexture(() => { skins?.floor.color.setScalar(floor.userData.gain as number); redraw.forEach((wake) => wake()); }) : plain;
  return (skins = { plain, paint: skin(sheet(mottleTexture), "paint"), wood: skin(sheet(grainTexture), "wood"), cloth: skin(sheet(weaveTexture), "cloth"), steel: skin(sheet(peelTexture), "steel"), floor: skin(floor, "floor"), glass: skin(sheet(grainTexture), "glass") });
}

/* The room's own pieces, made once for the page by prepare() and found here by Parts. */
const READY = new Map<Part[], Built[]>();
/** Gets the room ready before the stage is mounted, in steps with a breath between them: the sheets, the room's geometry, the shading of its corners,
    then the things that move. Done in one go this is a second or more on a slow phone, in which the page cannot answer a touch; the poster is up meanwhile. */
let preparing: Promise<void> | undefined;
export const prepare = () => (preparing ??= getReady()); // once for the page, however many stages ask
async function getReady() {
  const breath = () => new Promise<void>((next) => setTimeout(next));
  surfaces();
  await breath();
  const room = build(STILL);
  await breath();
  if (FX.ao) shadeCorners(room, STILL);
  READY.set(STILL, room);
  await breath();
  for (const parts of [CHAIR_PARTS, VISITOR_PARTS, DOOR_PARTS, LAPTOP_BASE, LAPTOP_LID]) READY.set(parts, build(parts));
}

/** Parts of set.ts as a handful of meshes: one for each kind of surface. */
export function Parts({ parts, shadows, set, shaded }: { parts: Part[]; shadows: boolean; set: Room; shaded?: boolean }) {
  const built = useMemo(() => READY.get(parts) ?? build(parts, shaded && FX.ao), [parts, shaded]);
  const skin = surfaces();
  useLayoutEffect(() => tint(built, { ...PAINT, ...set }), [built, set]);
  useEffect(() => () => { if (READY.get(parts) !== built) built.forEach((b) => b.geometry.dispose()); }, [built, parts]); // what prepare() made is kept for the life of the page
  return built.map((b) => <mesh key={b.id} geometry={b.geometry} material={skin[b.kind]} castShadow={shadows && b.cast} receiveShadow={shadows} />);
}

/* What never changes shape is made once for the page. */
const SHADE = { room: footprints(FOOTPRINTS, 0.0095), chair: footprints([CHAIR_PRINT], 0.0095), her: footprints([[-0.2, -0.17, 0.2, 0.17]], 0.0095, 0.14) }; // over the rug, which is 7.5 mm thick
const PICTURES = pictures(STILL, SHEET), LETTERS = pictures(LAPTOP_BASE, SHEET);

/* Outside the window: a sheet set at the back of the wall's depth, wider than the opening, because you look through it at a slant.
   Roofs are [from, to, height] in metres from the sheet's left (the end nearer you) and its foot. */
const VIEW = { z0: WINDOW.z0 - 0.6, z1: WINDOW.z1 + 0.5, y0: WINDOW.y0 - 0.4, y1: WINDOW.y1 + 0.2 };
const WIDE = VIEW.z1 - VIEW.z0, TALL = VIEW.y1 - VIEW.y0;
const ROOFS = [[0, 0.5, 0.6], [0.55, 1.0, 0.82], [1.05, 1.55, 0.56], [1.6, 2.2, 0.9], [2.25, 2.6, 0.66], [2.65, 3.2, 0.84], [3.2, 3.5, 0.5]] as const;
const frac = (x: number) => x - Math.floor(x);
/** The windows over there that are lit after dark, in two lots that twinkle out of step. */
const LIT = [0, 1].map((lot) => {
  const g = new BufferGeometry(), at: number[] = [];
  for (let i = lot; i < 14; i += 2) {
    const [from, to, up] = ROOFS[i % ROOFS.length], x = mix(from + 0.08, to - 0.08, frac(i * 0.37 + 0.21)) - WIDE / 2, y = 0.34 + frac(i * 0.61 + 0.13) * (up - 0.44) - TALL / 2;
    at.push(x - 0.035, y - 0.028, 0, x + 0.035, y - 0.028, 0, x + 0.035, y + 0.028, 0, x - 0.035, y - 0.028, 0, x + 0.035, y + 0.028, 0, x - 0.035, y + 0.028, 0);
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  return g;
});

/* The lamp's shade: a cone with an inside as well as an outside, as two skins facing opposite ways, so it needs no shader of its own. */
const LAMPSHADE = (() => {
  const out = new CylinderGeometry(0.045, 0.16, 0.19, 28, 1, true), inside = out.clone(), index = inside.index, normal = inside.attributes.normal;
  if (index) for (let i = 0; i < index.count; i += 3) { const a = index.getX(i + 1); index.setX(i + 1, index.getX(i + 2)); index.setX(i + 2, a); }
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  const g = mergeGeometries([out, inside]);
  g.setAttribute("color", new BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
})();

/* Sunlight on the floor: the window's opening under the blind, slid along the sun's rays until it meets the floor. */
const SUNLIGHT = (() => {
  const grow = SUN_EDGE / (1 - 2 * SUN_EDGE), ez = (WINDOW.z1 - WINDOW.z0) * grow, top = WINDOW.y1 - BLIND, ey = (top - WINDOW.y0) * grow;
  const fall = (y: number, z: number) => [-ROOM - (SUN[0] / SUN[1]) * y, 0.0105, z - (SUN[2] / SUN[1]) * y];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([fall(WINDOW.y0 - ey, WINDOW.z0 - ez), fall(WINDOW.y0 - ey, WINDOW.z1 + ez), fall(top + ey, WINDOW.z1 + ez), fall(top + ey, WINDOW.z0 - ez)].flat()), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
})();
/* The light that falls in at the open door: bright at the threshold, gone by the desk. It borrows the soft edge of the floor shadows' sheet. */
const WEDGE = (() => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([DOOR.x0 + 0.03, 0.01, -ROOM, DOOR.x1 - 0.03, 0.01, -ROOM, 3.1, 0.01, -1.1, 1.5, 0.01, -1.1]), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array([0.5, 0.6, 0.5, 0.6, 0.5, 1, 0.5, 1]), 2));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  return g;
})();

/** A soft shadow on the floor. */
function Shade({ geometry, map, opacity }: { geometry: BufferGeometry; map: CanvasTexture; opacity: number }) {
  return <mesh geometry={geometry} renderOrder={1}><meshBasicMaterial map={map} color={PAINT.ink} transparent opacity={opacity} depthWrite={false} /></mesh>;
}

/** The colour option on screen. The picker only sets an attribute, so that is what is watched. */
const lab = () => document.querySelector<HTMLElement>("[data-lab]");
function usePalette() {
  return useSyncExternalStore((changed) => {
    const el = lab(), watch = new MutationObserver(changed);
    if (el) watch.observe(el, { attributes: true, attributeFilter: ["data-palette"] });
    return () => watch.disconnect();
  }, () => lab()?.dataset.palette ?? "", () => "");
}

const STANDING: readonly Pose[] = ["standing"], BOTH: readonly Pose[] = ["standing", "seated"];
/** What the polished surfaces mirror changes with the time of day. */
function useRoomLight(theme: Theme, set: Room) {
  useLayoutEffect(() => {
    const env = envOf(theme, set.tube), all = surfaces();
    for (const m of [all.paint, all.wood, all.cloth, all.steel, all.floor, all.glass, ...cones]) if (FX.rough && m.envMap !== env) m.envMap = env;
  }, [theme, set]);
}

/** The room as the flat scenes' backdrops show it: nobody in, the lamp on, her chair drawn up to the desk; or only the laptop, open, hers or turned to you. */
const staged = (layer: Layer): Frame => ({ ...frameAt(0), herChair: HER_CHAIR_AT, lid: (LAPTOP.open * Math.PI) / 180, screen: 1, laptopTurn: layer === "yours" ? 0 : Math.PI, laptopZ: LAPTOP.z0 + (layer === "yours" ? LAPTOP.slide : 0) });

/** `shadow` is the size of the key light's shadow map (0: it casts none, and the soft shadows painted on the floor stand alone); `soft` is how far its edge is blurred.
    With `picture` the scene holds still for a backdrop (see views.ts) and `onArt` says when what is written in the room has been drawn. */
export function Cabin({ progress, still, shadow, soft: blur = 2, theme, picture, onArt }: { progress: { current: number }; still?: boolean; shadow: number; soft?: number; theme: Theme; picture?: Layer; onArt?: () => void }) {
  const shadows = shadow > 0;
  usePalette(); // setOf reads the option off the page: this only makes the room paint itself again when it changes
  const SET = setOf(theme), light = LIGHT[theme];
  const invalidate = useThree((s) => s.invalidate), canvas = useThree((s) => s.gl.domElement), width = useThree((s) => s.size.width);
  const [art, setArt] = useState<{ sheet: CanvasTexture; screen: CanvasTexture | null } | null>(null);
  useEffect(() => {
    const made: CanvasTexture[] = [];
    let gone = false;
    // The room is whole without what is written in it, and the laptop opens late: so this waits until the browser has a moment after the first frame.
    /* What is written in the room is drawn as soon as the page's fonts are in, so it is there before the poster has faded and nothing changes after.
       The laptop's screen opens late, and copying it is dear: that waits until the browser has a moment. */
    pageFonts().then((f) => {
      if (gone) return;
      // a backdrop has no name on its plate: the scene writes in whoever is sitting there
      const sheet = artTexture(picture ? "" : "Priya Sharma", f, SET, theme);
      made.push(sheet);
      setArt({ sheet, screen: null });
      invalidate();
      const later = async () => {
        const mock = canvas.closest(".cs-scene")?.querySelector(".cs-mock"), figure = mock ? await standing() : [];
        if (gone) return;
        const screen = mock ? screenTexture(mock, figure, width < 900) : picture === "yours" ? codeTexture(SET) : null;
        if (screen) { made.push(screen); setArt({ sheet, screen }); invalidate(); }
        onArt?.();
      };
      if (picture || !("requestIdleCallback" in window)) setTimeout(later, picture ? 0 : 250); else requestIdleCallback(later, { timeout: 1500 });
    });
    return () => { gone = true; made.forEach((t) => t.dispose()); };
  }, [invalidate, theme, SET, canvas, width, picture, onArt]); // the screen copies the mock, so it is drawn again when the layout changes
  const soft = useMemo(() => ({ pool: poolTexture(), blob: blobTexture(), sun: sunTexture() }), []);
  const view = useMemo(() => viewTexture(SET, ROOFS, WIDE, TALL, theme === "light"), [SET, theme]);
  useEffect(() => () => Object.values(soft).forEach((t) => t.dispose()), [soft]);
  useEffect(() => () => view.dispose(), [view]);
  useEffect(() => { redraw.add(invalidate); return () => { redraw.delete(invalidate); }; }, [invalidate]);
  const [cool, warm, bulbOff, bulbOn] = useMemo(() => [LIGHT[theme].cool, LIGHT[theme].warm, SET.metalDark, SET.lampHot].map((c) => new Color(c)), [theme, SET]);
  const plain = surfaces().plain;
  const cone = useMemo(() => skin(plain, "glass", 0.12), [plain]); // enamel: as smooth as glass, mirroring less
  useLayoutEffect(() => { cones.add(cone); return () => { cones.delete(cone); }; }, [cone]); // before useRoomLight, which hands it what it mirrors
  useRoomLight(theme, SET);
  useEffect(() => () => cone.dispose(), [cone]);
  useLayoutEffect(() => { cone.color.set(SET.shade); }, [cone, SET]);

  const key = useRef<DirectionalLight>(null), sky = useRef<HemisphereLight>(null);
  // a shadow map of another size: the old one is thrown away and the next frame draws the new one
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const lit = key.current?.shadow;
    if (lit?.map) { lit.map.dispose(); lit.map = null; }
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [shadow, gl, invalidate]);
  const door = useRef<Group>(null), wedge = useRef<MeshBasicMaterial>(null);
  const priya = useRef<Group>(null), sway = useRef<Group>(null), weight = useRef<Group>(null), figure = useRef<FigurineHandle>(null);
  const herShade = useRef<Group>(null), herChair = useRef<Group>(null), yourChair = useRef<Group>(null);
  const room = useRef<Group>(null), laptop = useRef<Group>(null), lid = useRef<Group>(null), screen = useRef<MeshBasicMaterial>(null);
  const pool = useRef<MeshBasicMaterial>(null), bulb = useRef<MeshBasicMaterial>(null);
  const lit = useRef<(MeshBasicMaterial | null)[]>([]), warmed = useRef(0);
  /* She is not in the first picture: her meshes are asked for once it has been drawn, the standing body first, and the sitting one in a calm moment after that or as the scroll nears her chair. */
  const [cast, setCast] = useState<readonly Pose[] | null>(null), asked = useRef(0), calm = useRef(false);
  useEffect(() => whenCalm(TURN.body, () => loadPart("priya", "seated").then(() => { calm.current = true; invalidate(); })), [invalidate]);

  useFrame(({ clock }) => {
    const p = picture ? 0 : progress.current, f = picture ? staged(picture) : frameAt(p);
    const want = picture ? 0 : p > 0.18 || calm.current ? 2 : 1;
    if (want > asked.current) { asked.current = want; setCast(want > 1 ? BOTH : STANDING); }
    const t = still ? 0 : clock.elapsedTime;
    if (!key.current || !sky.current || !room.current || !door.current || !priya.current || !sway.current || !weight.current || !herShade.current || !herChair.current || !yourChair.current || !laptop.current || !lid.current) return;
    const lamp = picture ? 1 : mix(light.lit, 1, f.lamp);
    room.current.visible = picture !== "theirs" && picture !== "yours";
    laptop.current.visible = picture !== "room";
    yourChair.current.visible = !picture;
    key.current.color.lerpColors(cool, warm, lamp);
    key.current.intensity = mix(light.key[0], light.key[1], lamp);
    sky.current.intensity = mix(light.sky[0], light.sky[1], lamp);
    cone.emissive.set(SET.shade).multiplyScalar(0.45 * lamp);
    door.current.rotation.y = f.door;
    if (wedge.current) wedge.current.opacity = light.wedge * Math.min(1, -f.door / 1.2);
    /* Until the door opens she is behind the wall and is not drawn. She is drawn twice as soon as she has loaded, so her paint is ready when it does, and once
       more when her sitting body has come, which has to be sent to the graphics card too: so three frames with it, and two (her parts: a body and a head) without. */
    const parts = weight.current.children[0]?.children.length ?? 0, here = parts > warmed.current;
    if (here) { warmed.current++; invalidate(); } // the scene may be at rest, and these frames must still be drawn
    else if (parts > 1 && !still && !picture) settled(); // the start is over: what is wanted further down may be got ready
    priya.current.visible = !picture && (here || p > 0.095);
    priya.current.position.set(f.priya.x, f.priya.y, f.priya.z);
    priya.current.rotation.y = f.priya.yaw;
    sway.current.rotation.set(f.priya.tip, 0, f.priya.lean);
    weight.current.scale.set(1 / Math.sqrt(f.priya.squash), f.priya.squash, 1 / Math.sqrt(f.priya.squash));
    // her shadow stays on the floor as she hops, and leaves it as she climbs into her chair
    herShade.current.visible = !picture && p > 0.095 && !f.priya.seated && f.priya.z > -ROOM - 0.2;
    herShade.current.position.set(f.priya.x, 0, f.priya.z);
    herShade.current.scale.setScalar(1 - Math.min(0.5, f.priya.y));
    // she nods as she speaks, her mouth moves, and now and then she blinks
    const talking = f.speaking > 0.5 && Math.sin(t * 11) + Math.sin(t * 17.3) > 0.3;
    figure.current?.hold({ pose: f.priya.seated || (warmed.current > 2 && here && p < 0.095) ? "seated" : "standing", nod: f.speaking * (0.06 + 0.04 * Math.sin(t * 5)), face: talking ? "speak" : t % 4.6 > 4.48 ? "blink" : "calm" });
    herChair.current.position.z = f.herChair;
    yourChair.current.position.set(f.yourChair.x, 0, f.yourChair.z);
    yourChair.current.rotation.y = f.yourChair.turn;
    laptop.current.position.z = f.laptopZ;
    laptop.current.rotation.y = f.laptopTurn;
    lid.current.rotation.x = -f.lid;
    screen.current?.color.setScalar(mix(0.1, 1, f.screen));
    if (pool.current) pool.current.opacity = picture ? 0 : light.pool * lamp; // in a backdrop the scene lays the pool on itself, to say who is speaking
    bulb.current?.color.lerpColors(bulbOff, bulbOn, Math.min(1, lamp * 1.6));
    lit.current.forEach((m, i) => { if (m) m.opacity = 0.62 + 0.38 * Math.sin(t * (0.45 + i * 0.22) + i * 2.1); });
  });

  return (
    <>
      <hemisphereLight ref={sky} args={[light.over, light.under, 1]} />
      <directionalLight ref={key} position={[KEY_FROM[0], KEY_FROM[1], KEY_FROM[2]]} castShadow={shadows} shadow-mapSize={[shadow || 512, shadow || 512]} shadow-radius={blur} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-5, 5, 5, -5, 1, 20]} />
      </directionalLight>

      <group ref={room}>
        <Parts parts={STILL} shadows={shadows} set={SET} shaded />
        <Shade geometry={SHADE.room} map={soft.blob} opacity={light.blob} />
        {/* what is written in the room. It is there from the first frame, unseen, on a blank sheet, so that its shader is built behind the poster and not in a frame of the scroll */}
        <mesh geometry={PICTURES} renderOrder={4} receiveShadow={shadows}><meshLambertMaterial map={art?.sheet ?? plain} transparent opacity={art ? 1 : 0} depthWrite={false} /></mesh>

        {/* outside the window, and the windows over there that are lit once the sun has gone */}
        <group position={[-ROOM - 0.23, (VIEW.y0 + VIEW.y1) / 2, (VIEW.z0 + VIEW.z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
          <mesh><planeGeometry args={[WIDE, TALL]} /><meshBasicMaterial map={view} transparent /></mesh>
          {theme !== "light" && LIT.map((g, i) => <mesh key={i} geometry={g} position={[0, 0, 0.004]}><meshBasicMaterial ref={(m) => { lit.current[i] = m; }} map={plain} color={i ? SET.lightCool : SET.lightWarm} transparent /></mesh>)}
        </group>
        {light.sun > 0 && <mesh geometry={SUNLIGHT} renderOrder={2}><meshBasicMaterial map={soft.sun} color={SET.sun} transparent opacity={light.sun} blending={AdditiveBlending} depthWrite={false} /></mesh>}

        {/* the tube light, and at night its glow on the wall */}
        <mesh position={[-ROOM + 0.066, TUBE.y, (TUBE.z0 + TUBE.z1) / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.019, 0.019, TUBE.z1 - TUBE.z0, 10]} />
          <meshBasicMaterial map={plain} color={light.tube ? SET.tube : SET.tin} transparent />
        </mesh>
        {light.tube > 0 && (
          <mesh position={[-ROOM + 0.05, TUBE.y, (TUBE.z0 + TUBE.z1) / 2]} rotation={[0, Math.PI / 2, 0]} renderOrder={5}>
            <planeGeometry args={[(TUBE.z1 - TUBE.z0) * 1.7, 1]} />
            <meshBasicMaterial map={soft.pool} color={SET.tube} transparent opacity={0.4 * light.tube} depthWrite={false} blending={AdditiveBlending} />
          </mesh>
        )}

        {/* door: hinged on its left, a lit corridor behind it, a wedge of that light on the floor */}
        <mesh position={[(DOOR.x0 + DOOR.x1) / 2, DOOR.h / 2, -ROOM - 0.3]}><planeGeometry args={[DOOR.x1 - DOOR.x0 + 0.6, DOOR.h]} /><meshBasicMaterial map={plain} color={SET.lightWarm} transparent /></mesh>
        <group ref={door} position={[DOOR.x0, 0, DOOR.z + DOOR.thick / 2]}><Parts parts={DOOR_PARTS} shadows={shadows} set={SET} /></group>
        <mesh geometry={WEDGE} renderOrder={2}><meshBasicMaterial ref={wedge} map={soft.blob} color={SET.lamp} transparent opacity={0} depthWrite={false} /></mesh>

        {/* chairs */}
        <group ref={herChair}><Parts parts={CHAIR_PARTS} shadows={shadows} set={SET} /><Shade geometry={SHADE.chair} map={soft.blob} opacity={light.blob} /></group>
        <group ref={yourChair}><Parts parts={VISITOR_PARTS} shadows={shadows} set={SET} /><Shade geometry={SHADE.chair} map={soft.blob} opacity={light.blob} /></group>

        {/* Priya */}
        <group ref={priya}><group ref={sway}><group ref={weight}>{cast && <Figurine ref={figure} who="priya" shadows={shadows} poses={cast} />}</group></group></group>
        <group ref={herShade}><Shade geometry={SHADE.her} map={soft.blob} opacity={light.blob * 1.2} /></group>

        {/* the lamp's shade and bulb, and its light on the desk */}
        <group position={[LAMP_AT[0], LAMP_AT[1], LAMP_AT[2]]} rotation={[0, LAMP_TURN, 0]}>
          <group position={[0, 0.03, 0]} rotation={[0, 0, 0.42]}>
            <group position={[0, 0.5, 0]} rotation={[0, 0, -1.25]}>
              <mesh position={[0, -0.05, 0]} geometry={LAMPSHADE} material={cone} castShadow={shadows} receiveShadow={shadows} />
              <mesh position={[0, -0.07, 0]}><sphereGeometry args={[0.055, 16, 12]} /><meshBasicMaterial ref={bulb} map={plain} transparent /></mesh>
            </group>
          </group>
        </group>
        <mesh position={[POOL_AT[0], POOL_AT[1], POOL_AT[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
          <circleGeometry args={[0.47, 40]} />
          <meshBasicMaterial ref={pool} map={soft.pool} color={SET.lamp} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      </group>

      {/* laptop: its own +z is the side you type from */}
      <group ref={laptop} position={[LAPTOP.x, DESK_Y, LAPTOP.z0]}>
        <Parts parts={LAPTOP_BASE} shadows={shadows} set={SET} />
        <mesh geometry={LETTERS} renderOrder={4}><meshBasicMaterial map={art?.sheet ?? plain} transparent opacity={art ? 0.85 : 0} depthWrite={false} /></mesh>
        <group ref={lid} position={[0, LAPTOP.base, -LAPTOP.d / 2]}>
          <Parts parts={LAPTOP_LID} shadows={shadows} set={SET} />
          {art?.screen && (
            <mesh position={[0, -0.0014, 0.035 + LAPTOP.screenH / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[LAPTOP.screenW, LAPTOP.screenH]} />
              <meshBasicMaterial ref={screen} map={art.screen} transparent />
            </mesh>
          )}
        </group>
      </group>
    </>
  );
}

/** The discussion's round table from above, for TableScene's backdrop: the table, its five chairs and what is on it, on a clear ground that only catches their shadow. */
export function RoundTable({ theme }: { theme: Theme }) {
  usePalette();
  const SET = setOf(theme), light = LIGHT[theme];
  useRoomLight(theme, SET);
  return (
    <>
      <hemisphereLight args={[light.over, light.under, light.sky[0]]} />
      {/* the same light as the cabin's, from higher up: seen from above, a long shadow reads as a low sun */}
      <directionalLight position={[KEY_FROM[0] * 0.45, KEY_FROM[1] * 1.15, KEY_FROM[2] * 0.45]} color={light.cool} intensity={light.key[0]} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 4, -4, 1, 20]} />
      </directionalLight>
      <Parts parts={TABLE_PARTS} shadows set={SET} shaded />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[12, 12]} /><shadowMaterial transparent opacity={0.2} /></mesh>
    </>
  );
}

import OPTIONS from "../../_theme/palettes.json";

/* Every colour that is drawn, in one place, so the SVG scenes and the 3D set stay the same room.
   People keep their clothes in both variants. The room changes with the light: a green-walled office by day,
   the same office at dusk, and at night with the walls gone grey, the window dark and the tube light on. */

/** The people. Seven cloths of one lightness and strength, so nobody shouts. */
export const PAINT = {
  rose: "#D88192", teal: "#36B4AB", violet: "#A391DB", leaf: "#85AD65", sky: "#52A9D8", ochre: "#CB9150", plum: "#C485BE", bone: "#DDD6C3",
  wood: "#D9B38C", hair: "#5E4638", grey: "#8E978F", ink: "#2A1F1A",
  roseLight: "#EDB0BB", frames: "#26312B", gadget: "#2F3A34", gadgetLight: "#6C7A71",
} as const;

const DAY = {
  wall: "#D5E6CF", wallLow: "#9DBF9D", rail: "#6F9A78", frame: "#3F5E4B", floor: "#DCE3CE",
  skyHigh: "#D9EDE3", skyLow: "#F3EFCF", skyEdge: "#F9DDA0", skyline: "#A9C6AD", lightWarm: "#FBF6DF", lightCool: "#E4F1E6",
  desk: "#C08A57", deskLip: "#D3A370", deskLeg: "#95663F",
  chair: "#4E7A5F", chairShade: "#3F664F",
  laptop: "#D9DFD9", laptopShade: "#BCC6BE", laptopBase: "#A5B0A8", keys: "#8E9A91", screen: "#FBFEFA", codeLine: "#8FA595",
  paper: "#FFFFFF", paperLine: "#B9C4B8", chai: "#A85B2A",
  plate: "#FBFEFA", plateBase: "#B7C9B4", plateLine: "#46574C",
  lamp: "#F6B84D", lampHot: "#FFE3A3", shade: "#2E7A4E", shadeDark: "#1F5A38", metal: "#C2954A", metalDark: "#9A7333",
  // the room's furniture: the steel cupboard's enamel, stainless steel, the desk's wood seen through its sheet of glass, the plant, sunlight on the floor, the tube light
  almirah: "#A3AEA2", almirahShade: "#84907F", tin: "#D9DDD9", deskGlass: "#C0A880", plant: "#4C8055", plantLight: "#8DB56E", sun: "#FFF0BF", tube: "#F1F3EF",
  // the desk: a lacquered body and its lighter fronts, a walnut top, the leather let into it; the rug and its stripes; the laptop's keys
  lacquer: "#47423D", lacquerLip: "#5A544D", walnut: "#7A5236", leather: "#4D4F50", rug: "#C9B79E", rugLine: "#A4614C", key: "#2C2C2D",
};
/* Dusk: the sun has gone and the lamp is not yet needed. Softer walls, a mauve sky with the last peach at the roofline. */
const DUSK: typeof DAY = {
  ...DAY,
  wall: "#BDCDBA", wallLow: "#8CA88E", rail: "#618669", frame: "#36513F", floor: "#C5CDBB",
  skyHigh: "#B7B6CB", skyLow: "#DCC3BC", skyEdge: "#EDB58A", skyline: "#8C97A2", lightWarm: "#FFE3A6", lightCool: "#ECE9F2",
  desk: "#B58050", deskLip: "#C89763", deskLeg: "#8A5D38",
  chair: "#47715B", chairShade: "#3A5E4A",
  laptop: "#CED5CF", laptopShade: "#B2BCB4", laptopBase: "#9CA79F", paper: "#F5F3EB", plate: "#F2F5F0", plateBase: "#A6B6A4",
  lamp: "#F4BC57", shade: "#2C7149", shadeDark: "#1E5535",
  almirah: "#939E93", almirahShade: "#778373", tin: "#CDD1CE", deskGlass: "#B39B76", plant: "#457650", plantLight: "#80A766",
  lacquer: "#423D39", lacquerLip: "#544E48", walnut: "#714C32", leather: "#474949", rug: "#B7A68F", rugLine: "#955745",
};
const EVENING: typeof DAY = {
  wall: "#5A5F5C", wallLow: "#4B504D", rail: "#6B716D", frame: "#2A2E2B", floor: "#515552",
  skyHigh: "#22252A", skyLow: "#2E3136", skyEdge: "#4A453F", skyline: "#17191B", lightWarm: "#FFD98A", lightCool: "#FFF1CF",
  desk: "#A87547", deskLip: "#BE8B5C", deskLeg: "#7C5433",
  chair: "#5F8170", chairShade: "#4C6A5B",
  laptop: "#C9D0CA", laptopShade: "#AFB8B1", laptopBase: "#98A29B", keys: "#4C5650", screen: "#242725", codeLine: "#8E9A92",
  paper: "#E9E6DA", paperLine: "#B5B5A3", chai: "#A85B2A",
  plate: "#424744", plateBase: "#1F2321", plateLine: "#B8C0BA",
  lamp: "#F1C272", lampHot: "#FFE6B0", shade: "#3E8A5E", shadeDark: "#2F6D49", metal: "#B8914F", metalDark: "#8A6C3A",
  almirah: "#757C77", almirahShade: "#5F6661", tin: "#C2C7C3", deskGlass: "#A08A66", plant: "#3F6B49", plantLight: "#6F9A5E", sun: "#FFE9C6", tube: "#F2F6F8",
  lacquer: "#3D3834", lacquerLip: "#4E4843", walnut: "#7B553A", leather: "#424344", rug: "#7C7061", rugLine: "#8F5949", key: "#242425",
};

export type SetName = keyof typeof DAY;

/* Colour options (scripts/palettes.py): the same room, with everything that is painted in the room's colour turned to
   the option's hue. Wood, paper, brass and the lamp's light stay as they are. */
const SKY: SetName[] = ["skyHigh", "skyline", "lightCool"]; // by day the sky takes the room's tint; at dusk and at night it keeps its own colours
const TINTED: SetName[] = ["wall", "wallLow", "rail", "frame", "floor", ...SKY, "chair", "chairShade", "laptop", "laptopShade", "laptopBase", "keys", "codeLine", "plateBase", "plateLine", "shade", "shadeDark", "almirah", "almirahShade"];
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
/** The same lightness in another hue (OKLCH), with its strength scaled. */
function retint(hex: string, hue: number, strength: number) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), t = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * t;
  const C = Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * t, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * t) * strength;
  const x = C * Math.cos((hue * Math.PI) / 180), y = C * Math.sin((hue * Math.PI) / 180);
  const l3 = (L + 0.3963377774 * x + 0.2158037573 * y) ** 3, m3 = (L - 0.1055613458 * x - 0.0638541728 * y) ** 3, t3 = (L - 0.0894841775 * x - 1.291485548 * y) ** 3;
  const rgb = [4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * t3, -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * t3, -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * t3];
  return "#" + rgb.map((v) => Math.round(255 * toSrgb(Math.min(1, Math.max(0, v)))).toString(16).padStart(2, "0")).join("");
}
const turned = (set: typeof DAY, [hue, strength]: number[], sky = true) => ({ ...set, ...Object.fromEntries(TINTED.filter((k) => sky || !SKY.includes(k)).map((k) => [k, retint(set[k], hue, strength)])) }) as typeof DAY;
/* Kajal is charcoal on stone. Turned with the walls, the cloth and the lamp would go grey too, and the room with them.
   So there they keep a colour of their own: warm lime plaster over panelling in clay, red-oxide cloth on the chairs, and the charcoal shade of the wordmark's lamp. */
const OWN: Record<string, { light: Partial<typeof DAY>; dusk: Partial<typeof DAY>; dark: Partial<typeof DAY> }> = {
  kajal: {
    light: { wall: "#F3E6D8", wallLow: "#BE8F78", rail: "#8E6350", chair: "#9C5B4C", chairShade: "#834A3E", shade: "#3D3935", shadeDark: "#2B2825" },
    dusk: { wall: "#DFD0C1", wallLow: "#AA7E6A", rail: "#7D5746", chair: "#8F5447", chairShade: "#77443A", shade: "#393531", shadeDark: "#292623" },
    dark: { wall: "#6E665E", wallLow: "#7A5B4E", rail: "#553F36", chair: "#A56A5B", chairShade: "#8A5547", shade: "#4C4742", shadeDark: "#37332F" },
  },
};
const ROOMS: Record<string, { light: typeof DAY; dusk: typeof DAY; dark: typeof DAY }> = { green: { light: DAY, dusk: DUSK, dark: EVENING } };
for (const [name, option] of Object.entries(OPTIONS)) ROOMS[name] = { light: { ...turned(DAY, option.room), ...OWN[name]?.light }, dusk: { ...turned(DUSK, option.room, false), ...OWN[name]?.dusk }, dark: { ...turned(EVENING, option.room, false), ...OWN[name]?.dark } };

/** The room as plain hexes, for the 3D set, which cannot read CSS variables. It reads the colour option off the page. */
export function setOf(variant: "light" | "dusk" | "dark"): Record<SetName, string> {
  const option = typeof document === "undefined" ? undefined : document.querySelector<HTMLElement>("[data-lab]")?.dataset.palette;
  return (ROOMS[option ?? ""] ?? ROOMS.green)[variant];
}
/** The room as CSS variables, for anything drawn in SVG: it follows the variant and the colour option by itself. */
export const SET = Object.fromEntries(Object.keys(DAY).map((k) => [k, `var(--s-${k})`])) as Record<SetName, string>;

const rules = (set: typeof DAY) => Object.entries(set).map(([k, hex]) => `--s-${k}:${hex}`).join(";");
const others = Object.keys(OPTIONS);
/** Written into the page once by layout.tsx, so the hexes above are the only copy. Light rules first: a dark rule must win over them. */
const at = (time: "light" | "dusk" | "dark") => (time === "light" ? "" : `[data-theme="${time}"]`);
export const SET_CSS = (["light", "dusk", "dark"] as const).map((time) =>
  `${at(time)} .t-cabin{${rules(ROOMS.green[time])}}` + others.map((o) => `[data-palette="${o}"]${at(time)} .t-cabin{${rules(ROOMS[o][time])}}`).join("")).join("");

/* Every colour that is drawn, in one place, so the SVG scenes and the 3D set stay the same room.
   People keep their clothes at every time of day. The room changes with the light: warm lime plaster over panelling in clay, red-oxide cloth
   on the chairs and the charcoal shade of the wordmark's lamp by day; the same office at dusk; and at night with the walls gone dim, the window dark and the tube light on. */

/** The people. Seven cloths of one lightness and strength, so nobody shouts. */
export const PAINT = {
  rose: "#D88192", teal: "#36B4AB", violet: "#A391DB", leaf: "#85AD65", sky: "#52A9D8", ochre: "#CB9150", plum: "#C485BE", bone: "#DDD6C3",
  wood: "#D9B38C", hair: "#5E4638", grey: "#8E978F", ink: "#2A1F1A",
  roseLight: "#EDB0BB", frames: "#26312B", gadget: "#2F3A34", gadgetLight: "#6C7A71",
} as const;

const DAY = {
  wall: "#F3E6D8", wallLow: "#BE8F78", rail: "#8E6350", frame: "#5A554C", floor: "#E3DFD9",
  skyHigh: "#EAE7E1", skyLow: "#F3EFCF", skyEdge: "#F9DDA0", skyline: "#C2BCB3", lightWarm: "#FBF6DF", lightCool: "#EFECE8",
  desk: "#C08A57", deskLip: "#D3A370", deskLeg: "#95663F",
  chair: "#9C5B4C", chairShade: "#834A3E",
  laptop: "#DEDDDB", laptopShade: "#C5C3BF", laptopBase: "#AEACA9", keys: "#989692", screen: "#FBFEFA", codeLine: "#A29E97",
  paper: "#FFFFFF", paperLine: "#B9C4B8", chai: "#A85B2A",
  plate: "#FBFEFA", plateBase: "#C7C2BB", plateLine: "#55524D",
  lamp: "#F6B84D", lampHot: "#FFE3A3", shade: "#3D3935", shadeDark: "#2B2825", metal: "#C2954A", metalDark: "#9A7333",
  // the room's furniture: the steel cupboard's enamel, stainless steel, the desk's wood seen through its sheet of glass, the plant, sunlight on the floor, the tube light
  almirah: "#ADAAA6", almirahShade: "#8F8B86", tin: "#D9DDD9", deskGlass: "#C0A880", plant: "#4C8055", plantLight: "#8DB56E", sun: "#FFF0BF", tube: "#F1F3EF",
  // the desk: a lacquered body and its lighter fronts, a walnut top, the leather let into it; the rug and its stripes; the laptop's keys
  lacquer: "#47423D", lacquerLip: "#5A544D", walnut: "#7A5236", leather: "#4D4F50", rug: "#C9B79E", rugLine: "#A4614C", key: "#2C2C2D",
};
/* Dusk: the sun has gone and the lamp is not yet needed. Softer walls, a mauve sky with the last peach at the roofline. */
const DUSK: typeof DAY = {
  ...DAY,
  wall: "#DFD0C1", wallLow: "#AA7E6A", rail: "#7D5746", frame: "#4E4941", floor: "#CCC9C4",
  skyHigh: "#B7B6CB", skyLow: "#DCC3BC", skyEdge: "#EDB58A", skyline: "#8C97A2", lightWarm: "#FFE3A6", lightCool: "#ECE9F2",
  desk: "#B58050", deskLip: "#C89763", deskLeg: "#8A5D38",
  chair: "#8F5447", chairShade: "#77443A",
  laptop: "#D4D3D0", laptopShade: "#BBB9B5", laptopBase: "#A5A3A0", paper: "#F5F3EB", plate: "#F2F5F0", plateBase: "#B4B0AA",
  lamp: "#F4BC57", shade: "#393531", shadeDark: "#292623",
  almirah: "#9C9A96", almirahShade: "#827E79", tin: "#CDD1CE", deskGlass: "#B39B76", plant: "#457650", plantLight: "#80A766",
  lacquer: "#423D39", lacquerLip: "#544E48", walnut: "#714C32", leather: "#474949", rug: "#B7A68F", rugLine: "#955745",
};
const EVENING: typeof DAY = {
  wall: "#6E665E", wallLow: "#7A5B4E", rail: "#553F36", frame: "#2D2D2B", floor: "#545452",
  skyHigh: "#22252A", skyLow: "#2E3136", skyEdge: "#4A453F", skyline: "#17191B", lightWarm: "#FFD98A", lightCool: "#FFF1CF",
  desk: "#A87547", deskLip: "#BE8B5C", deskLeg: "#7C5433",
  chair: "#A56A5B", chairShade: "#8A5547",
  laptop: "#CFCECB", laptopShade: "#B7B5B2", laptopBase: "#A19F9C", keys: "#555350", screen: "#242725", codeLine: "#989693",
  paper: "#E9E6DA", paperLine: "#B5B5A3", chai: "#A85B2A",
  plate: "#424744", plateBase: "#222221", plateLine: "#BFBDBB",
  lamp: "#F1C272", lampHot: "#FFE6B0", shade: "#4C4742", shadeDark: "#37332F", metal: "#B8914F", metalDark: "#8A6C3A",
  almirah: "#7B7A78", almirahShade: "#656462", tin: "#C2C7C3", deskGlass: "#A08A66", plant: "#3F6B49", plantLight: "#6F9A5E", sun: "#FFE9C6", tube: "#F2F6F8",
  lacquer: "#3D3834", lacquerLip: "#4E4843", walnut: "#7B553A", leather: "#424344", rug: "#7C7061", rugLine: "#8F5949", key: "#242425",
};

export type SetName = keyof typeof DAY;

export type Room = typeof DAY;
export type Time = "light" | "dusk" | "dark";
/** The rooms by the name of their colour. The site has this one; the lab adds its other options (_theme/rooms.ts). */
export const ROOMS: Record<string, Record<Time, Room>> = { kajal: { light: DAY, dusk: DUSK, dark: EVENING } };

/** The room as plain hexes, for the 3D set, which cannot read CSS variables. It reads the colour option off the page. */
export function setOf(variant: Time): Record<SetName, string> {
  const option = typeof document === "undefined" ? undefined : document.querySelector<HTMLElement>("[data-lab]")?.dataset.palette;
  return (ROOMS[option ?? ""] ?? ROOMS.kajal)[variant];
}
/** The room as CSS variables, for anything drawn in SVG: it follows the variant and the colour option by itself. */
export const SET = Object.fromEntries(Object.keys(DAY).map((k) => [k, `var(--s-${k})`])) as Record<SetName, string>;

/** One room as a style sheet. Light rules first: a dark rule must win over them. */
export const roomCss = (room: Record<Time, Room>, within = "") => (["light", "dusk", "dark"] as const).map((time) =>
  `${within}${time === "light" ? "" : `[data-theme="${time}"]`} .t-cabin{${Object.entries(room[time]).map(([k, hex]) => `--s-${k}:${hex}`).join(";")}}`).join("");
/** Written into the page once by layout.tsx, so the hexes above are the only copy. */
export const SET_CSS = roomCss(ROOMS.kajal);

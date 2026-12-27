import OPTIONS from "./palettes.json";
import { ROOMS, roomCss, type Room, type SetName, type Time } from "../cabin/_ui/paint";

/* Lab only: the room in the colours that were not chosen. The first one was green; the others are that room with everything that is painted
   in its colour turned to another hue. Wood, paper, brass and the lamp's light are Kajal's. The site never loads this file. */
const GREEN: Record<Time, Partial<Room>> = {
  light: {
    wall: "#D5E6CF", wallLow: "#9DBF9D", rail: "#6F9A78", frame: "#3F5E4B", floor: "#DCE3CE", skyHigh: "#D9EDE3", skyline: "#A9C6AD",
    lightCool: "#E4F1E6", chair: "#4E7A5F", chairShade: "#3F664F", laptop: "#D9DFD9", laptopShade: "#BCC6BE", laptopBase: "#A5B0A8", keys: "#8E9A91",
    codeLine: "#8FA595", plateBase: "#B7C9B4", plateLine: "#46574C", shade: "#2E7A4E", shadeDark: "#1F5A38", almirah: "#A3AEA2", almirahShade: "#84907F",
  },
  dusk: {
    keys: "#8E9A91", codeLine: "#8FA595", plateLine: "#46574C", wall: "#BDCDBA", wallLow: "#8CA88E", rail: "#618669", frame: "#36513F", floor: "#C5CDBB", skyHigh: "#B7B6CB", skyline: "#8C97A2",
    lightCool: "#ECE9F2", chair: "#47715B", chairShade: "#3A5E4A", laptop: "#CED5CF", laptopShade: "#B2BCB4", laptopBase: "#9CA79F", plateBase: "#A6B6A4",
    shade: "#2C7149", shadeDark: "#1E5535", almirah: "#939E93", almirahShade: "#778373",
  },
  dark: {
    wall: "#5A5F5C", wallLow: "#4B504D", rail: "#6B716D", frame: "#2A2E2B", floor: "#515552", skyHigh: "#22252A", skyline: "#17191B",
    lightCool: "#FFF1CF", chair: "#5F8170", chairShade: "#4C6A5B", laptop: "#C9D0CA", laptopShade: "#AFB8B1", laptopBase: "#98A29B", keys: "#4C5650",
    codeLine: "#8E9A92", plateBase: "#1F2321", plateLine: "#B8C0BA", shade: "#3E8A5E", shadeDark: "#2F6D49", almirah: "#757C77", almirahShade: "#5F6661",
  },
};
const SKY: SetName[] = ["skyHigh", "skyline", "lightCool"]; // by day the sky takes the room's tint; at dusk and at night it keeps its own colours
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
const turned = (time: Time, [hue, strength]: number[]): Room => ({
  ...ROOMS.kajal[time],
  ...Object.fromEntries(Object.entries(GREEN[time]).map(([k, hex]) => [k, time !== "light" && SKY.includes(k as SetName) ? hex : retint(hex, hue, strength)])),
});
ROOMS.green = { light: { ...ROOMS.kajal.light, ...GREEN.light }, dusk: { ...ROOMS.kajal.dusk, ...GREEN.dusk }, dark: { ...ROOMS.kajal.dark, ...GREEN.dark } };
for (const [name, { room }] of Object.entries(OPTIONS)) if (name !== "kajal") ROOMS[name] = { light: turned("light", room), dusk: turned("dusk", room), dark: turned("dark", room) };

/** Every option but Kajal as a style sheet, for the lab's layout. */
export const OPTIONS_CSS = Object.entries(ROOMS).filter(([name]) => name !== "kajal").map(([name, room]) => roomCss(room, `[data-palette="${name}"]`)).join("");

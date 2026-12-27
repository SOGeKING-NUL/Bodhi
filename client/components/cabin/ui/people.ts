import { PAINT } from "./paint";
import taken from "./pictures.json";

/** Who is who in the cabin: the four interviewers, the moderator and the six peers. */
export type PegId = "priya" | "rajesh" | "arjun" | "meenakshi" | "moderator" | "aarav" | "kabir" | "dev" | "meera" | "ananya" | "sana";
export type PegState = "idle" | "speaking" | "listening" | "thinking";

export const PEOPLE: Record<PegId, { name: string; first: string; paint: string }> = {
  priya: { name: "Priya Sharma", first: "Priya", paint: PAINT.rose },
  rajesh: { name: "Rajesh Krishnan", first: "Rajesh", paint: PAINT.teal },
  arjun: { name: "Arjun Mehta", first: "Arjun", paint: PAINT.violet },
  meenakshi: { name: "Meenakshi Iyer", first: "Meenakshi", paint: PAINT.leaf },
  moderator: { name: "Prof. Kulkarni", first: "Moderator", paint: PAINT.bone },
  aarav: { name: "Aarav", first: "Aarav", paint: PAINT.sky },
  kabir: { name: "Kabir", first: "Kabir", paint: PAINT.ochre },
  dev: { name: "Dev", first: "Dev", paint: PAINT.plum },
  meera: { name: "Meera", first: "Meera", paint: PAINT.rose },
  ananya: { name: "Ananya", first: "Ananya", paint: PAINT.teal },
  sana: { name: "Sana", first: "Sana", paint: PAINT.leaf },
};

export const INTERVIEWERS = ["priya", "rajesh", "arjun", "meenakshi"] as const satisfies readonly PegId[];
export const PEERS = ["aarav", "kabir", "dev", "meera", "ananya", "sana"] as const satisfies readonly PegId[];
export type InterviewerId = (typeof INTERVIEWERS)[number];

/** Where a person's pictures are: their clay figurine, photographed (scripts/people/pictures.mjs). `view` is "stand-body", "stand-head", "top", "desk-body", "desk-calm" ...
    The pictures keep their names when they are taken again, so the address says which taking it is (the script writes that down): a browser never shows an old face. */
export const picture = (who: PegId, view: string) => `/people/pic/${who}-${view}.webp?v=${taken.version}`;

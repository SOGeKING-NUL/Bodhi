// The cast: who is made of what. Ids are the ones in components/cabin/ui/people.ts.
// The four interviewers are seen close (`near`): finer meshes. Everyone else is only ever seen small.
import { makeBody, MAN, WOMAN } from "./body.mjs";
import { makeHead } from "./head.mjs";
import { makeSaree } from "./saree.mjs";

const both = (make) => ({ standing: make("standing"), seated: make("seated") });
const saree = (id, s) => both((pose) => makeSaree(id, pose, s));
const body = (id, s) => both((pose) => makeBody(id, pose, s));
/* The two heads. A woman's is a skull of her own (`her`): her measures are in components/cabin/people/landmarks.json and her hair in head.mjs and hair.mjs.
   A man's is the family's skull with a heavy brow, a broad square jaw, a bigger nose and a thick neck. A person then varies a little from that. */
const MEN = { neck: 0.06, jaw: 1.05, corner: 1.14, chin: 1.12, cheek: 0.7, brow: 1, nose: 1.15, lips: 0.82, eye: 0.95 };

export const PEOPLE = {
  priya: {
    head: makeHead("priya-head", { her: "priya", earrings: "jhumka", near: true }),
    ...saree("priya", { carries: "file", bangles: [0, 1], near: true }),
  },
  rajesh: {
    head: makeHead("rajesh-head", { ...MEN, hair: "side", glasses: true, near: true, age: 0.3, jaw: 1.08 }),
    ...body("rajesh", { build: { ...MAN, belly: 0.35 }, top: "shirt", legs: "trousers", wear: ["pen"], near: true, arms: { standing: ["side", "pocket"], seated: ["desk", "desk"] } }),
  },
  arjun: {
    head: makeHead("arjun-head", { ...MEN, hair: "quiff", near: true, jaw: 1.02, chin: 1.06, brow: 0.8, nose: 1.05 }),
    ...body("arjun", { build: { ...MAN, shoulder: 0.204, waist: 0.136, ribs: 0.154 }, top: "hoodie", legs: "trousers", wear: ["phones"], near: true, arms: { standing: ["pouch", "pouch"], seated: ["desk", "desk"] } }),
  },
  meenakshi: {
    head: makeHead("meenakshi-head", { her: "meenakshi", glasses: true, earrings: "stud", near: true }),
    ...saree("meenakshi", { carries: "braid", bangles: [0], near: true }),
  },
  moderator: {
    head: makeHead("moderator-head", { ...MEN, hair: "crop", thin: true, moustache: true, age: 1, nose: 1.25 }),
    ...body("moderator", { build: { ...MAN, belly: 0.7 }, top: "kurta", legs: "narrow", wear: ["jacket", "lanyard"], arms: { standing: ["back", "back"], seated: ["lap", "lap"] } }),
  },
  aarav: {
    head: makeHead("aarav-head", { ...MEN, hair: "mop", jaw: 1, corner: 1.02, brow: 0.75, nose: 1.05 }),
    ...body("aarav", { build: { ...MAN, waist: 0.136, ribs: 0.156 }, top: "shirt", legs: "trousers", wear: ["pack"], arms: { standing: ["strap", "side"], seated: ["lap", "lap"] } }),
  },
  kabir: {
    head: makeHead("kabir-head", { ...MEN, hair: "crop", beard: true }),
    ...body("kabir", { build: MAN, top: "kurta", legs: "narrow", wear: ["book"], arms: { standing: ["side", "hold"], seated: ["lap", "lap"] } }),
  },
  dev: {
    head: makeHead("dev-head", { ...MEN, hair: "curls", jaw: 1.02, nose: 1.1 }),
    ...body("dev", { build: { ...MAN, waist: 0.138, ribs: 0.158 }, top: "shirt", legs: "trousers", arms: { standing: ["pocket", "pocket"], seated: ["lap", "lap"] } }),
  },
  meera: {
    head: makeHead("meera-head", { her: "meera", earrings: "stud" }),
    ...body("meera", { build: WOMAN, top: "kurti", legs: "narrow", wear: ["book"], bangles: [1], chain: 1.09, arms: { standing: ["side", "hold"], seated: ["lap", "lap"] } }),
  },
  ananya: {
    head: makeHead("ananya-head", { her: "ananya", earrings: "jhumka" }),
    ...body("ananya", { build: WOMAN, top: "kurti", legs: "narrow", wear: ["pack"], bangles: [0, 1], arms: { standing: ["side", "strap"], seated: ["lap", "lap"] } }),
  },
  sana: {
    head: makeHead("sana-head", { her: "sana", earrings: "stud" }),
    ...body("sana", { build: WOMAN, top: "kurti", legs: "narrow", wear: ["book"], bangles: [0], chain: 1.09, arms: { standing: ["side", "hold"], seated: ["lap", "lap"] } }),
  },
};

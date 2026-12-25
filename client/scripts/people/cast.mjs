// The cast: who is made of what. Ids are the ones in app/lab/cabin/_ui/people.ts.
// The four interviewers are seen close (`near`): finer meshes. Everyone else is only ever seen small.
import { makeBody, MAN, WOMAN } from "./body.mjs";
import { makeHead } from "./head.mjs";
import { makeSaree } from "./saree.mjs";

const both = (make) => ({ standing: make("standing"), seated: make("seated") });
const saree = (id, s) => both((pose) => makeSaree(id, pose, s));
const body = (id, s) => both((pose) => makeBody(id, pose, s));
const MEN = { neck: 0.054, jaw: 1.04, chin: 1.08, brow: 0.8, nose: 1.1, lips: 0.85 }, WOMEN = { neck: 0.044, jaw: 0.92, chin: 0.9, brow: 0.3, nose: 0.9 };

const priyaHead = { ...WOMEN, hair: "bun", near: true };
export const PEOPLE = {
  priya: {
    head: makeHead("priya-head", priyaHead),
    // the same woman with eyes that are all paint, for the people page to set beside the sculpted ones
    alt: { painted: makeHead("priya-head-painted", { ...priyaHead, lids: false }) },
    ...saree("priya", { carries: "file", near: true }),
  },
  rajesh: {
    head: makeHead("rajesh-head", { ...MEN, hair: "side", glasses: "square", near: true, age: 0.3, jaw: 1.06 }),
    ...body("rajesh", { build: { ...MAN, belly: 0.35 }, top: "shirt", legs: "trousers", wear: ["pen"], near: true, arms: { standing: ["side", "pocket"], seated: ["desk", "desk"] } }),
  },
  arjun: {
    head: makeHead("arjun-head", { ...MEN, hair: "quiff", near: true, jaw: 1, chin: 1, brow: 0.6, nose: 1 }),
    ...body("arjun", { build: { ...MAN, waist: 0.128, chest: 0.154 }, top: "hoodie", legs: "trousers", wear: ["phones"], near: true, arms: { standing: ["pouch", "pouch"], seated: ["desk", "desk"] } }),
  },
  meenakshi: {
    head: makeHead("meenakshi-head", { ...WOMEN, hair: "braid", glasses: "round", near: true, age: 0.3, jaw: 0.98, nose: 0.98 }),
    ...saree("meenakshi", { carries: "braid", near: true }),
  },
  moderator: {
    head: makeHead("moderator-head", { ...MEN, hair: "crop", thin: true, moustache: true, age: 1, brow: 1, nose: 1.2 }),
    ...body("moderator", { build: { ...MAN, belly: 0.7 }, top: "kurta", legs: "narrow", wear: ["jacket", "lanyard"], arms: { standing: ["back", "back"], seated: ["lap", "lap"] } }),
  },
  aarav: {
    head: makeHead("aarav-head", { ...MEN, hair: "mop", jaw: 0.98, brow: 0.55, nose: 1 }),
    ...body("aarav", { build: { ...MAN, waist: 0.126, chest: 0.152 }, top: "shirt", legs: "trousers", wear: ["pack"], arms: { standing: ["strap", "side"], seated: ["lap", "lap"] } }),
  },
  kabir: {
    head: makeHead("kabir-head", { ...MEN, hair: "crop", beard: true }),
    ...body("kabir", { build: MAN, top: "kurta", legs: "narrow", wear: ["book"], arms: { standing: ["side", "hold"], seated: ["lap", "lap"] } }),
  },
  dev: {
    head: makeHead("dev-head", { ...MEN, hair: "curls", jaw: 0.98, nose: 1.05 }),
    ...body("dev", { build: { ...MAN, waist: 0.128, chest: 0.154 }, top: "shirt", legs: "trousers", arms: { standing: ["pocket", "pocket"], seated: ["lap", "lap"] } }),
  },
  meera: {
    head: makeHead("meera-head", { ...WOMEN, hair: "topbun" }),
    ...body("meera", { build: WOMAN, top: "kurti", legs: "narrow", wear: ["book"], arms: { standing: ["side", "hold"], seated: ["lap", "lap"] } }),
  },
  ananya: {
    head: makeHead("ananya-head", { ...WOMEN, hair: "fringe", jaw: 0.96 }),
    ...body("ananya", { build: WOMAN, top: "kurti", legs: "narrow", wear: ["pack"], arms: { standing: ["side", "strap"], seated: ["lap", "lap"] } }),
  },
  sana: {
    head: makeHead("sana-head", { ...WOMEN, hair: "open", chin: 0.95 }),
    ...body("sana", { build: WOMAN, top: "kurti", legs: "narrow", wear: ["book"], arms: { standing: ["side", "hold"], seated: ["lap", "lap"] } }),
  },
};

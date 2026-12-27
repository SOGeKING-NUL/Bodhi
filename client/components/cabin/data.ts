/** What the landing and the example report show: one made-up candidate, his interview and its report. Nothing here is fetched. */
import type { Report } from "@/lib/api";
import type { PegId } from "./ui/people";

const NAME = "Nikhil Rao", ROLE = "Backend Engineer", COMPANY = "Infosys";

/* ---------- a discussion ---------- */
export const DISCUSSION_SETUP: { topic: string; peers: readonly [PegId, PegId, PegId] } = { topic: "Will AI take away entry-level IT jobs?", peers: ["aarav", "meera", "kabir"] };

/* ---------- an interview ---------- */
export const ROUNDS = [
  { id: "intro", label: "Intro" }, { id: "technical", label: "Technical" }, { id: "behavioral", label: "Behavioural" },
  { id: "dsa", label: "DSA" }, { id: "project", label: "Project" }, { id: "wrapup", label: "Wrap-up" },
] as const;
export type RoundId = (typeof ROUNDS)[number]["id"];
export const QUICK_ROUNDS: RoundId[] = ["intro", "technical", "behavioral", "wrapup"];

/** The coding problem, as the server words it. */
export const PROBLEM = {
  title: "Pair of payments",
  statement: "You have a list of UPI payment amounts and a target. Return the positions of the two different payments that add up to the target. Exactly one such pair exists. Try to do better than checking every pair.",
  example: "Input: amounts = [250, 100, 400, 150], target = 550\nOutput: [2, 3]",
};
/** What Nikhil types while he talks. */
export const CODE = `def pair_of_payments(amounts, target):
    seen = {}  # amount -> position
    for i, amount in enumerate(amounts):
        partner = target - amount
        if partner in seen:
            return [seen[partner], i]
        seen[amount] = i`;

/** What was said, in order. `coding`: he is typing CODE meanwhile. */
const SCRIPT: { who: "interviewer" | "you"; text: string; coding?: true }[] = [
  { who: "interviewer", text: "Hi Nikhil, I'm Priya. Thanks for making time this evening. Tell me about yourself, and what brought you to this kind of work." },
  { who: "you", text: "Thanks, Priya. I'm in my final year of computer science in Bengaluru. Last summer I interned at a logistics startup, where I built the service that assigns delivery slots. That is where I found I like the parts nobody sees." },
  { who: "interviewer", text: "You said you built the slot service. What happened when two customers asked for the same slot at the same moment?" },
  { who: "you", text: "At first both got it. We had a check and then an insert, with nothing between them. I moved the check into the database with a unique constraint on slot and date, so the second request gets a clear error and the next free slots." },
  { who: "interviewer", text: "Tell me about a time you disagreed with a teammate. What did you do?" },
  { who: "you", text: "My teammate wanted to cache every slot lookup. I thought stale slots would be worse than slow ones. I measured both for a day, showed him the numbers, and we cached only the list of pin codes." },
  { who: "interviewer", text: "Good. Let's write some code. Open your editor: the problem is on your screen. Talk me through it as you type." },
  { who: "you", coding: true, text: "Okay. Checking every pair would be n squared. I'll keep a map of the amounts I've seen, and for each payment look up the target minus that amount." },
  { who: "interviewer", text: "What does your function return if the same amount appears twice, say two payments of 275?" },
  { who: "you", text: "It still works, because I look for the partner before I store the current one. The first 275 goes into the map, and the second one finds it." },
  { who: "interviewer", text: "On the college attendance app, which part was yours and which was the team's?" },
  { who: "you", text: "We built it together in a team of four. I mostly worked on the backend and helped with the database, and also did some of the testing near the end." },
  { who: "interviewer", text: "That's clear. We're almost at time. Is there anything you'd like to ask me?" },
  { who: "you", text: "No, I don't have any questions. Thank you for your time." },
];

/* ---------- its report ---------- */
/** Without a time zone, so that the server and every visitor read the same day. */
export const INTERVIEW_REPORT_DATE = "2026-12-22T19:10:00";
export const INTERVIEW_REPORT: Report = {
  kind: "interview", name: NAME, with: "Priya Sharma, Senior HR partner", minutes: 41, role: ROLE, company: COMPANY,
  overall_score: 72, band: "Good",
  headline: "Clear on what you built, thinner on why you built it that way.",
  summary: "You explained the slot service well, and your answer about the disagreement was a real story. Twice you said what you did without saying what else you had considered, so your judgement did not show.",
  improvements: [
    { point: "Say what you chose between", detail: "On the unique constraint, add one line: \"I also considered a lock in the application, but it would not hold across two servers.\"" },
    { point: "End each answer on the result", detail: "Your introduction stopped at what you like. Finish with what the slot service changed, and by how much." },
    { point: "Ask a real question at the end", detail: "\"What does the first month look like for a fresher on your team?\" shows more interest than saying you have none." },
  ],
  strengths: [
    { point: "You used a real incident", detail: "The double-booking story had a cause, a fix and a result. Keep one such story ready for each project on your resume." },
    { point: "You talked while you coded", detail: "You named the slow approach, rejected it and said why before typing. That let your interviewer follow your thinking." },
  ],
  next_steps: [
    "Tell the slot service story in 90 seconds, ending with one number.",
    "For two projects on your resume, write down the option you rejected and why.",
    "Solve one easy array problem a day out loud, and state the time and space cost before you finish.",
  ],
  dimensions: [
    { id: "substance", label: "Substance", score: 76, note: "Your answers were about things you actually did, with the slot service as the thread." },
    { id: "reasoning", label: "Reasoning", score: 62, note: "You gave the decision and left out the alternatives, most clearly on the unique constraint." },
    { id: "structure", label: "Structure", score: 70, note: "Most answers had a start and a middle. Two of them trailed off without a result." },
    { id: "clarity", label: "Clarity", score: 80, note: "Short sentences and plain words. Your explanations were easy to follow." },
  ],
  rounds: [
    { id: "technical", label: "Technical", score: 74, count: 1 },
    { id: "behavioral", label: "Behavioural", score: 78, count: 1 },
    { id: "dsa", label: "DSA", score: 76, count: 2 },
    { id: "project", label: "Project", score: 61, count: 1 },
  ],
  questions: [
    {
      label: "Technical", topic: "Concurrency", score: 74,
      question: "What happened when two customers asked for the same slot at the same moment?",
      answer: "At first both got it. We had a check and then an insert, with nothing between them. I moved the check into the database with a unique constraint on slot and date, so the second request gets a clear error and the next free slots.",
      feedback: "Correct, and you named the cause. You did not say why the database was the right place for the check, which is the part an interviewer is listening for.",
      stronger_answer: "Both got the slot, because we checked and then inserted with nothing between the two steps. I thought about a lock in the application, but we ran two servers, so it would not have held. I put a unique constraint on slot and date instead. The database refuses the second insert, and we return the next three free slots. Double bookings went from about five a week to none.",
    },
    {
      label: "Behavioural", topic: "Disagreement", score: 78,
      question: "Tell me about a time you disagreed with a teammate. What did you do?",
      answer: "My teammate wanted to cache every slot lookup. I thought stale slots would be worse than slow ones. I measured both for a day, showed him the numbers, and we cached only the list of pin codes.",
      feedback: "A good, specific story. It would land better with the numbers themselves and one line on how your teammate took it.",
      stronger_answer: "My teammate wanted to cache every slot lookup to make the page faster. I was worried a customer would pick a slot that had just gone. Instead of arguing, I logged both for a day: lookups took 180 milliseconds, and one in twelve cached slots was already stale. I showed him, he agreed, and we cached only the pin code list. We still work together on the project.",
    },
    {
      label: "DSA", topic: "Pair of payments", score: 80,
      question: "Return the positions of the two payments that add up to the target. Talk me through it as you type.",
      answer: "Checking every pair would be n squared. I'll keep a map of the amounts I've seen, and for each payment look up the target minus that amount.",
      feedback: "Right approach, said before you typed. You did not state the cost of the map at the end.",
      stronger_answer: "Checking every pair is n squared. I'll go through the list once and keep a map from amount to position. For each payment I look up target minus the amount; if it is there, I return both positions. That is one pass, so order n time, and order n extra space for the map.",
    },
    {
      label: "DSA", topic: "Edge case", score: 72,
      question: "What does your function return if the same amount appears twice, say two payments of 275?",
      answer: "It still works, because I look for the partner before I store the current one. The first 275 goes into the map, and the second one finds it.",
      feedback: "Correct. Walking through it with the actual positions would have removed any doubt.",
      stronger_answer: "It works. Take amounts 275, 100, 275 and a target of 550. At position 0 the map is empty, so I store 275. At position 2 I look up 550 minus 275, find position 0, and return 0 and 2. I check before I store, so a payment never pairs with itself.",
    },
    {
      label: "Project", topic: "Your part", score: 61,
      question: "On the college attendance app, which part was yours and which was the team's?",
      answer: "We built it together in a team of four. I mostly worked on the backend and helped with the database, and also did some of the testing near the end.",
      feedback: "\"We\" and \"mostly\" hide what you did. Name the endpoints or tables that were yours.",
      stronger_answer: "Four of us built it. The backend was mine: six REST endpoints in Spring Boot and the attendance tables in PostgreSQL. A teammate built the Android app and two others did the teacher's dashboard. Near the end I also wrote the tests for the report export, because that was where most of our bugs were.",
    },
  ],
  speaking: { wpm: 148, fillers_per_100: 3.4, avg_words: 46, notes: [] },
  attention: [
    { label: "Looked away from the screen for a while", count: 3 },
    { label: "Switched away from the interview tab", count: 1 },
  ],
  transcript: SCRIPT.flatMap((t) => [{ who: t.who, text: t.text }, ...(t.coding ? [{ who: "code", text: CODE }] : [])]),
};

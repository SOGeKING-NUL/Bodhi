/** Fake data for every Cabin screen, in the shapes the real server sends. Nothing here is fetched. */
import type { Experience, Language, Me, PastSession, Report } from "@/lib/api";
import { PERSONAS } from "@/lib/data";
import { PEOPLE, type InterviewerId, type PegId } from "./_ui/people";

/* ---------- the candidate ---------- */
export const ME: Me = {
  full_name: "Nikhil Rao",
  experience: "fresher",
  resume: { file_name: "Nikhil_Rao_Resume.pdf", suggested_role: "Backend Engineer", skills: ["Java", "Spring Boot", "PostgreSQL", "REST APIs", "Git"] },
};
export const FIRST_NAME = ME.full_name.split(" ")[0];

/* ---------- what the setup screens start with ---------- */
export interface InterviewSetup { company: string; role: string; name: string; experience: Experience; language: Language; persona: InterviewerId; quick: boolean }
export const INTERVIEW_SETUP: InterviewSetup & { jd: string } = {
  company: "Infosys", role: "Backend Engineer", name: ME.full_name, experience: "fresher", language: "en", persona: "priya", quick: false,
  jd: "Backend Engineer, Bengaluru. You will build and maintain REST services in Java and Spring Boot, write SQL against PostgreSQL, and take part in code reviews. Freshers with a strong internship or project are welcome.",
};
export const LENGTHS = [
  { value: "quick", label: "Quick, about 6 minutes", rounds: "Intro, Technical, Behavioural, Wrap-up" },
  { value: "full", label: "Full, about 45 minutes", rounds: "Intro, Technical, Behavioural, DSA, Project, Wrap-up" },
] as const;

export interface DiscussionSetup { topic: string; name: string; minutes: number; language: Language; peers: readonly [PegId, PegId, PegId] }
export const DISCUSSION_SETUP: DiscussionSetup = {
  topic: "Will AI take away entry-level IT jobs?", name: ME.full_name, minutes: 8, language: "en", peers: ["aarav", "meera", "kabir"],
};
export const DISCUSSION_MINUTES = [5, 8, 12] as const;
export const SPOKEN: Record<Language, string> = { en: "in English", hinglish: "in Hinglish", hi: "in हिन्दी" };
export const firstOf = (name: string) => name.trim().split(/\s+/)[0];

/* ---------- home ---------- */
export const TITLE = `${INTERVIEW_SETUP.role} at ${INTERVIEW_SETUP.company}`;
/** Newest first. One is live and one was left unfinished. */
export const SESSIONS: PastSession[] = [
  { id: "c7f1a2e0", kind: "interview", status: "live", score: null, started_at: "2026-12-24T19:42:00+05:30", title: TITLE },
  { id: "9b3d5c11", kind: "interview", status: "report", score: 72, started_at: "2026-12-22T19:10:00+05:30", title: TITLE },
  { id: "4e8a7f26", kind: "gd", status: "report", score: 66.3, started_at: "2026-12-21T18:05:00+05:30", title: DISCUSSION_SETUP.topic },
  { id: "1d0c9b47", kind: "interview", status: "ended", score: null, started_at: "2026-12-19T21:30:00+05:30", title: "Software Engineer at TCS" },
  { id: "a56e3d92", kind: "interview", status: "report", score: 58, started_at: "2026-12-17T20:15:00+05:30", title: "Backend Engineer at Wipro" },
  { id: "f2b84c05", kind: "gd", status: "report", score: 50, started_at: "2026-12-14T17:40:00+05:30", title: "Is work from home hurting freshers?" },
];
export const LIVE_SESSION = SESSIONS[0];

/* ---------- the interview room ---------- */
export const ROUNDS = [
  { id: "intro", label: "Intro" }, { id: "technical", label: "Technical" }, { id: "behavioral", label: "Behavioural" },
  { id: "dsa", label: "DSA" }, { id: "project", label: "Project" }, { id: "wrapup", label: "Wrap-up" },
] as const;
export type RoundId = (typeof ROUNDS)[number]["id"];
export const QUICK_ROUNDS: RoundId[] = ["intro", "technical", "behavioral", "wrapup"];
/** The server decides this from the role; the roles in the list all say it in their name. */
const CODING_ROLE = /engineer|developer|data scientist|software|programmer|sde/i;
export const isCodingRole = (role: string) => CODING_ROLE.test(role);
/** The rounds this interview will have. */
export const roundsOf = ({ quick, role }: Pick<InterviewSetup, "quick" | "role">) => ROUNDS.filter((r) => (quick ? QUICK_ROUNDS.includes(r.id) : r.id !== "dsa" || isCodingRole(role)));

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

export interface InterviewTurn { who: "interviewer" | "you"; text: string; round: RoundId; /** The candidate is typing CODE during this turn. */ coding?: true }
/** A scripted exchange with Priya, in order. The coding round opens at the turn in "dsa". */
export const INTERVIEW_SCRIPT: InterviewTurn[] = [
  { who: "interviewer", round: "intro", text: "Hi Nikhil, I'm Priya. Thanks for making time this evening. Tell me about yourself, and what brought you to this kind of work." },
  { who: "you", round: "intro", text: "Thanks, Priya. I'm in my final year of computer science in Bengaluru. Last summer I interned at a logistics startup, where I built the service that assigns delivery slots. That is where I found I like the parts nobody sees." },
  { who: "interviewer", round: "technical", text: "You said you built the slot service. What happened when two customers asked for the same slot at the same moment?" },
  { who: "you", round: "technical", text: "At first both got it. We had a check and then an insert, with nothing between them. I moved the check into the database with a unique constraint on slot and date, so the second request gets a clear error and the next free slots." },
  { who: "interviewer", round: "behavioral", text: "Tell me about a time you disagreed with a teammate. What did you do?" },
  { who: "you", round: "behavioral", text: "My teammate wanted to cache every slot lookup. I thought stale slots would be worse than slow ones. I measured both for a day, showed him the numbers, and we cached only the list of pin codes." },
  { who: "interviewer", round: "dsa", text: "Good. Let's write some code. Open your editor: the problem is on your screen. Talk me through it as you type." },
  { who: "you", round: "dsa", coding: true, text: "Okay. Checking every pair would be n squared. I'll keep a map of the amounts I've seen, and for each payment look up the target minus that amount." },
  { who: "interviewer", round: "dsa", text: "What does your function return if the same amount appears twice, say two payments of 275?" },
  { who: "you", round: "dsa", text: "It still works, because I look for the partner before I store the current one. The first 275 goes into the map, and the second one finds it." },
  { who: "interviewer", round: "project", text: "On the college attendance app, which part was yours and which was the team's?" },
  { who: "you", round: "project", text: "We built it together in a team of four. I mostly worked on the backend and helped with the database, and also did some of the testing near the end." },
  { who: "interviewer", round: "wrapup", text: "That's clear. We're almost at time. Is there anything you'd like to ask me?" },
  { who: "you", round: "wrapup", text: "No, I don't have any questions. Thank you for your time." },
];
/** The same script, with the names and the rounds that were chosen. */
export function interviewScript(s: InterviewSetup, rounds: readonly { id: RoundId }[]) {
  return INTERVIEW_SCRIPT.filter((t) => rounds.some((r) => r.id === t.round))
    .map((t) => ({ ...t, text: t.text.replace("Nikhil", firstOf(s.name)).replace("Priya", PEOPLE[s.persona].first) }));
}

/* ---------- the discussion room ---------- */
export const MODERATOR_NAME = "Prof. Kulkarni";
export interface DiscussionTurn { who: PegId | "you"; text: string; phase: "open" | "discuss" | "summary" }
/** A scripted discussion: the moderator, Aarav, Meera, Kabir and you. */
export const DISCUSSION_SCRIPT: DiscussionTurn[] = [
  { who: "moderator", phase: "open", text: "Good morning everyone. Your topic is: Will AI take away entry-level IT jobs. You have about 8 minutes. Anyone may begin. Please keep it to one person at a time." },
  { who: "aarav", phase: "discuss", text: "I'll start. I think the fear is real. The first tasks a fresher gets are test cases, small bug fixes and documentation, and those are exactly what the tools already do well." },
  { who: "meera", phase: "discuss", text: "I see it differently. Companies still need people who understand the system. If nobody is hired at the bottom, who becomes the senior engineer in five years?" },
  { who: "you", phase: "discuss", text: "Basically, I'd add to Meera's point. The work changes more than it disappears. In my internship I used an assistant for boilerplate, and someone still had to decide what the service should do when two bookings clash." },
  { who: "kabir", phase: "discuss", text: "But fewer people can now do that same work. A team of ten freshers may become a team of four. That is still jobs lost, even if the role survives." },
  { who: "aarav", phase: "discuss", text: "Exactly, and the service companies hire in bulk. If each project needs fewer hands, campus numbers will fall first." },
  { who: "you", phase: "discuss", text: "That's fair for bulk hiring. Lower cost per project also means more projects get approved. Smaller firms that could not afford software at all may start building." },
  { who: "meera", phase: "discuss", text: "And the entry bar moves. Reading code, testing what the tool wrote and explaining it to a client become the fresher's job." },
  { who: "kabir", phase: "discuss", text: "Then colleges have a problem. Most of us were trained to write the code, and nobody taught us to review it." },
  { who: "you", phase: "discuss", text: "Basically, the question for us is preparation. If the first year is spent checking and explaining, we should practise that now: code reviews, test plans, speaking about trade-offs." },
  { who: "moderator", phase: "summary", text: "We are almost out of time. Nikhil, would you like to summarise the discussion?" },
  { who: "you", phase: "summary", text: "Sure. We agreed that routine entry-level tasks are being automated and that bulk hiring may shrink. We differed on whether new projects will make up for it. Where we met is that the fresher's job shifts towards reviewing, testing and explaining, and that we should prepare for that." },
  { who: "moderator", phase: "summary", text: "Thank you everyone. That is the end of the discussion." },
];
/** The same script, with the name, the topic and the length that were chosen. */
export function discussionScript(s: DiscussionSetup) {
  const topic = /[?.!]$/.test(s.topic) ? s.topic : `${s.topic}.`;
  return DISCUSSION_SCRIPT.map((t) => ({ ...t, text: t.text.replace("Will AI take away entry-level IT jobs.", topic).replace("8 minutes", `${s.minutes} minutes`).replace("Nikhil", firstOf(s.name)) }));
}

/* ---------- reports ---------- */
export const INTERVIEW_REPORT_DATE = SESSIONS[1].started_at;
export const INTERVIEW_REPORT: Report = {
  kind: "interview", name: ME.full_name, with: "Priya Sharma, Senior HR partner", minutes: 41, role: INTERVIEW_SETUP.role, company: INTERVIEW_SETUP.company,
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
  transcript: INTERVIEW_SCRIPT.flatMap((t) => [{ who: t.who, text: t.text }, ...(t.coding ? [{ who: "code", text: CODE }] : [])]),
};

const NAMES: Record<string, string> = { moderator: MODERATOR_NAME, aarav: "Aarav", meera: "Meera", kabir: "Kabir", you: "you" };
export const DISCUSSION_REPORT_DATE = SESSIONS[2].started_at;
export const DISCUSSION_REPORT: Report = {
  kind: "gd", name: ME.full_name, with: "Aarav, Meera, Kabir", minutes: 8, topic: DISCUSSION_SETUP.topic,
  overall_score: 66.3, band: "Good",
  headline: "You built on others well and closed the round, but you waited to be third.",
  summary: "Each of your points answered the person before you, and your closing summary was fair to both sides. But two speakers had already framed the topic when you came in, and you never drew in a quieter voice.",
  improvements: [
    { point: "Come in first or second", detail: "As soon as the moderator stops, you could say: \"Let me set out the two sides. Routine tasks are being automated; the question is whether new work replaces them.\"" },
    { point: "Bring someone else in", detail: "After Kabir's point about smaller teams: \"Meera, you said the entry bar moves. Does that answer Kabir?\" That is leading without taking over." },
    { point: "Open with the point, not a filler", detail: "Drop \"basically\" and start on the claim: \"The work changes more than it disappears.\"" },
  ],
  strengths: [
    { point: "Every turn answered the last speaker", detail: "\"That's fair for bulk hiring\" told the room you had listened before you disagreed." },
    { point: "A balanced summary", detail: "You named what the group agreed on, where it differed and where it met, in under thirty seconds." },
  ],
  next_steps: [
    "Practise a fifteen-second opening that frames both sides of a topic.",
    "In your next discussion, address one other candidate by name.",
    "Record yourself for one minute and count the times you say \"basically\".",
  ],
  missed_points: [
    "Indian IT services bill by the hour. If clients start paying per outcome, hiring changes with or without AI.",
    "Support and manual testing roles are likely to be affected before developer roles.",
    "New entry-level work appears as well: someone has to check, tune and maintain the tools.",
  ],
  dimensions: [
    { id: "content", label: "Content", score: 75, note: "The internship example about clashing bookings made your first point concrete." },
    { id: "listening", label: "Building on others", score: 75, note: "You picked up Meera's point by name and conceded part of Aarav's before answering it." },
    { id: "leadership", label: "Leadership", score: 50, note: "You summarised well when asked, and did not steer the group or invite anyone in before that." },
    { id: "initiation", label: "Initiative", score: 50, note: "You were the third person to speak, after the frame was already set." },
    { id: "clarity", label: "Clarity", score: 75, note: "Short, complete sentences. Two openings were blurred by filler words." },
  ],
  stats: { times_spoken: 4, share: 29, entered: 3, cut_ins: 1, invited: 0, summarised: true },
  speaking: { wpm: 162, fillers_per_100: 6.8, avg_words: 41, notes: ["Filler words show up often. A silent pause sounds more confident than 'basically' or 'matlab'."] },
  attention: [{ label: "Left the camera frame", count: 1 }],
  transcript: DISCUSSION_SCRIPT.map((t) => ({ who: NAMES[t.who], text: t.text })),
};

/** The report on the interview that was set up: the same marks and notes, under the names and rounds that were chosen. */
export function interviewReport(s: InterviewSetup): Report {
  const rounds = roundsOf(s), r = INTERVIEW_REPORT, had = (label: string) => rounds.some((x) => x.label === label), dsa = had("DSA");
  return {
    ...r, name: s.name, role: s.role, company: s.company, minutes: s.quick ? 6 : r.minutes,
    with: `${PEOPLE[s.persona].name}, ${PERSONAS.find((p) => p.id === s.persona)?.title}`,
    strengths: dsa ? r.strengths : r.strengths.slice(0, 1),
    next_steps: dsa ? r.next_steps : r.next_steps.slice(0, 2),
    rounds: r.rounds?.filter((x) => had(x.label)), questions: r.questions?.filter((q) => had(q.label)),
    transcript: interviewScript(s, rounds).flatMap((t) => [{ who: t.who, text: t.text }, ...(t.coding ? [{ who: "code", text: CODE }] : [])]),
  };
}
export const discussionReport = (s: DiscussionSetup): Report => ({
  ...DISCUSSION_REPORT, name: s.name, topic: s.topic, minutes: s.minutes,
  transcript: discussionScript(s).map((t) => ({ who: NAMES[t.who], text: t.text })),
});

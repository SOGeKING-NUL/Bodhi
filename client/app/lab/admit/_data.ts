/** Fake data for every lab screen, in the shapes the real server sends. Nothing here is fetched. */
import type { Language, Me, PastSession, Report } from "@/lib/api";

export const ME: Me = {
  full_name: "Nikhil Rao",
  experience: "fresher",
  resume: { file_name: "Nikhil_Rao_Resume.pdf", suggested_role: "Backend Engineer", skills: ["Node.js", "PostgreSQL", "Python", "REST APIs", "Git", "Docker"] },
};

/** What the candidate chose on the two setup forms. */
export const SETUP = {
  interview: { company: "Infosys", role: "Backend Engineer", persona: "rajesh", language: "en" as Language, quick: false, minutes: 45 },
  gd: { topic: "Will AI take away entry-level IT jobs?", language: "en" as Language, minutes: 8 },
};

/** Newest first, as the home page gets them. One is still live and one was left unfinished. */
export const SESSIONS: PastSession[] = [
  { id: "s-live", kind: "interview", status: "live", score: null, started_at: "2026-12-24T10:12:00+05:30", title: "Backend Engineer at Infosys" },
  { id: "s-07", kind: "interview", status: "report", score: 72.2, started_at: "2026-12-22T19:40:00+05:30", title: "Backend Engineer at Infosys" },
  { id: "s-06", kind: "gd", status: "report", score: 67.5, started_at: "2026-12-21T18:05:00+05:30", title: "Will AI take away entry-level IT jobs?" },
  { id: "s-05", kind: "interview", status: "ended", score: null, started_at: "2026-12-19T22:15:00+05:30", title: "Software Engineer at TCS" },
  { id: "s-04", kind: "gd", status: "report", score: 51.3, started_at: "2026-12-17T17:30:00+05:30", title: "Startup or MNC: where should a fresher begin?" },
  { id: "s-03", kind: "interview", status: "report", score: 64.6, started_at: "2026-12-15T20:10:00+05:30", title: "Backend Engineer at Zoho" },
  { id: "s-02", kind: "interview", status: "report", score: 58.3, started_at: "2026-12-12T21:00:00+05:30", title: "Software Engineer at Wipro" },
  { id: "s-01", kind: "interview", status: "report", score: 47.2, started_at: "2026-12-09T19:25:00+05:30", title: "Software Engineer at TCS" },
];
export const LIVE_SESSION = SESSIONS[0];

/** The rounds of a full interview for a coding role, as the room receives them. */
export const ROUNDS = [
  { id: "intro", label: "Intro" }, { id: "technical", label: "Technical" }, { id: "behavioral", label: "Behavioural" },
  { id: "dsa", label: "DSA" }, { id: "project", label: "Project" }, { id: "wrapup", label: "Wrap-up" },
];

/** The coding problem, word for word from the server's bank. */
export const PROBLEM = {
  title: "Second highest marks",
  statement: "You are given the marks of a class. Return the second highest distinct mark, or -1 if there isn't one. Do it in one pass, without sorting.",
  example: "Input: marks = [72, 91, 91, 85]\nOutput: 85",
};

export const CODE = `def second_highest(marks):
    highest = second = -1
    for m in marks:
        if m > highest:
            second, highest = highest, m
        elif highest > m > second:
            second = m
    return second`;

export interface InterviewTurn {
  who: "interviewer" | "you";
  text: string;
  /** id of the round this turn belongs to */
  round: string;
  /** the interviewer puts the coding problem on the table with this turn */
  problem?: boolean;
  /** what the candidate types while giving this answer */
  code?: string;
}

/** A scripted exchange with Rajesh Krishnan for the simulated room. It reaches the coding round and closes. */
export const INTERVIEW_SCRIPT: InterviewTurn[] = [
  { who: "interviewer", round: "intro", text: "Good evening, Nikhil. I'm Rajesh. Before anything technical, tell me about yourself in about a minute." },
  { who: "you", round: "intro", text: "Good evening, sir. I'm in the final year of B.Tech in computer science. Last summer I interned at a logistics startup, where I built the orders API in Node and Postgres. In college I made a mess feedback app that about four hundred hostel students use." },
  { who: "interviewer", round: "technical", text: "You chose Postgres for the orders API. Why that database, and not MongoDB?" },
  { who: "you", round: "technical", text: "Basically, orders have relations. An order has items and a customer, and we needed transactions when the stock changes. So a relational database was a better fit." },
  { who: "interviewer", round: "technical", text: "Why did the transaction matter? What breaks without it?" },
  { who: "you", round: "technical", text: "If two people order the last item at the same moment, both orders can succeed and the stock goes negative. With a transaction and a row lock, only one goes through and the other gets an error." },
  { who: "interviewer", round: "dsa", problem: true, text: "Good. Let's write some code. The problem is on your screen: second highest marks. Tell me your approach before you type." },
  { who: "you", round: "dsa", code: CODE, text: "I will keep two variables, highest and second, and go through the list once. If a mark is greater than highest, the old highest becomes second. If it is in between the two, it becomes second." },
  { who: "interviewer", round: "dsa", text: "What does your code return for 91 and 91? Why?" },
  { who: "you", round: "dsa", text: "It returns minus one. The second 91 is equal to highest, not greater, so second never changes. The problem asks for distinct marks, so that is correct." },
  { who: "interviewer", round: "wrapup", text: "That is correct. We will stop there. Do you have any questions for me?" },
];

export const INTERVIEW_REPORT: Report = {
  kind: "interview",
  name: "Nikhil Rao",
  with: "Rajesh Krishnan, Engineering manager",
  minutes: 44,
  role: "Backend Engineer",
  company: "Infosys",
  overall_score: 72.2,
  band: "Good",
  headline: "You know your own project well; your answers take too long to reach the point.",
  summary: "You explained why you chose Postgres with a real failure in mind, and your coding answer was correct on the first attempt. Most answers began with background, so the result came last or not at all. When Rajesh asked where you would look for a slow endpoint, you named tools but not an order to check them in. Fix the opening sentence of each answer and this moves up a band.",
  strengths: [
    { point: "You give reasons from your own work", detail: "On the database question you described two people ordering the last item, which showed you understand what a transaction is for." },
    { point: "Clean code, explained before typing", detail: "You said the approach in two sentences, wrote it in one pass, and handled the repeated 91 without being prompted twice." },
  ],
  improvements: [
    { point: "Start with the result, then the story", detail: "In the introduction, the four hundred students came in your last sentence. Say that first: what you built, who uses it, then how." },
    { point: "Give an order when you debug out loud", detail: "For the slow endpoint, say what you check first and why: the logs for the slow query, then the query plan, then the index." },
    { point: "Say what you did, not what the team did", detail: "In the disagreement answer you said \"we decided\" four times. Rajesh could not tell which part was yours." },
  ],
  next_steps: [
    "Record a 60-second introduction that opens with your strongest number, and listen to it once.",
    "Take one endpoint from your internship and write down the five checks you would make if it were slow, in order.",
    "Practise two behavioural stories using only \"I\" for your own actions.",
  ],
  rounds: [
    { id: "intro", label: "Intro", score: 69.4, count: 1 },
    { id: "technical", label: "Technical", score: 69.5, count: 2 },
    { id: "behavioral", label: "Behavioural", score: 66.7, count: 1 },
    { id: "dsa", label: "DSA", score: 83.3, count: 1 },
    { id: "project", label: "Project", score: 75, count: 1 },
    { id: "wrapup", label: "Wrap-up", score: 72.2, count: 1 },
  ],
  dimensions: [
    { id: "accuracy", label: "Accuracy", score: 80, note: "What you said about transactions, locks and the one-pass solution was right." },
    { id: "depth", label: "Depth", score: 65, note: "Good on your own project; thin when the question moved to diagnosing a slow endpoint." },
    { id: "communication", label: "Communication", score: 60, note: "Clear sentences, but the main point usually arrived last." },
    { id: "confidence", label: "Confidence", score: 75, note: "Steady voice. You asked for a moment to think instead of guessing." },
  ],
  questions: [
    {
      label: "Intro", topic: "Introduction", question: "Tell me about yourself in about a minute.", score: 69.4,
      answer: "Good evening, sir. I'm in the final year of B.Tech in computer science. Last summer I interned at a logistics startup, where I built the orders API in Node and Postgres. In college I made a mess feedback app that about four hundred hostel students use.",
      feedback: "All the right material, in the wrong order. Your best fact, four hundred real users, is the last thing you said.",
      stronger_answer: "I build backends that people actually use. My mess feedback app has about four hundred hostel students on it, and last summer I built the orders API for a logistics startup in Node and Postgres. I'm in my final year of B.Tech in computer science, and I want to do this kind of work at a larger scale.",
    },
    {
      label: "Technical", topic: "Choice of database", question: "You chose Postgres for the orders API. Why that database, and not MongoDB?", score: 77.8,
      answer: "Basically, orders have relations. An order has items and a customer, and we needed transactions when the stock changes. So a relational database was a better fit. If two people order the last item at the same moment, both orders can succeed and the stock goes negative.",
      feedback: "A real reason and a real failure. You only reached the failure after a follow-up; lead with it next time.",
      stronger_answer: "Because two customers could order the last item at the same moment. I needed the stock check and the order to succeed or fail together, and Postgres gives me that with a transaction and a row lock. The data was also relational: orders, items and customers. MongoDB would have worked for reads, but I would have had to build that safety myself.",
    },
    {
      label: "Technical", topic: "Diagnosing a slow endpoint", question: "Your orders endpoint is slow at peak time. Where do you look first?", score: 61.1,
      answer: "I would check the logs, and also the database, maybe some index is missing. We can also add caching, like Redis, and see the CPU usage of the server.",
      feedback: "Four ideas and no order. An interviewer wants to hear what you check first and what would make you move on.",
      stronger_answer: "First the request logs, to see whether the time goes in the database or in my code. If it is the database, I run EXPLAIN on the slowest query and look for a full table scan, which usually means a missing index. Only if the query is already fast do I look at the server's CPU or think about caching.",
    },
    {
      label: "Behavioural", topic: "Disagreement with a teammate", question: "Tell me about a time you disagreed with someone on your team.", score: 66.7,
      answer: "In our final-year project we had a disagreement about the framework. Some of us wanted React and some wanted plain HTML. We discussed and we decided to go with React because we had more time. In the end we finished it.",
      feedback: "It is not clear what you argued for or what you did. \"We decided\" hides your part.",
      stronger_answer: "In our final-year project I wanted plain HTML because two of the four of us had never used React, and we had six weeks. My teammate wanted React. I proposed a test: each of us builds the login page our way in one evening. His was done faster and looked better, so I agreed, and I took the job of teaching the other two the basics in the first week.",
    },
    {
      label: "DSA", topic: "Second highest marks", question: "Return the second highest distinct mark in one pass, without sorting.", score: 83.3,
      answer: "I will keep two variables, highest and second, and go through the list once. If a mark is greater than highest, the old highest becomes second. If it is in between the two, it becomes second. For 91 and 91 it returns minus one, because the second 91 is equal to highest, not greater.",
      feedback: "Correct, in one pass, and you explained the repeated mark. You did not say the cost; add it without being asked.",
      stronger_answer: "I keep two variables, highest and second, and read the list once, so it is O(n) time and O(1) space. A mark above highest pushes the old highest down to second; a mark strictly between the two replaces second. Equal marks change nothing, which is how duplicates like 91 and 91 are handled, and an empty or single-mark list returns minus one.",
    },
    {
      label: "Project", topic: "Your own contribution", question: "Which part of the mess feedback app did you build yourself?", score: 75,
      answer: "I built the backend fully, the APIs for submitting feedback and the daily summary for the mess committee. My friend did the frontend. The summary was the hard part because the committee wanted it on WhatsApp every night.",
      feedback: "Clear about what was yours. One number would have made it stronger: how many responses a day, or how long the summary takes.",
      stronger_answer: "The whole backend. I wrote the API that takes feedback and a nightly job that sends the mess committee a summary on WhatsApp. The summary was the hard part: about three hundred responses come in after dinner, and the job has to group them by dish and send by ten. My friend built the frontend.",
    },
    {
      label: "Wrap-up", topic: "Questions for the interviewer", question: "Do you have any questions for me?", score: 72.2,
      answer: "Yes sir. What does a new backend engineer work on in the first three months in your team?",
      feedback: "A good, specific question. A second one about how work is reviewed would show you care about getting better.",
      stronger_answer: "Two, if there is time. What does a new backend engineer work on in the first three months in your team? And how is their code reviewed: who reads it, and how quickly?",
    },
  ],
  speaking: {
    wpm: 148, fillers_per_100: 6.8, avg_words: 54,
    notes: ["Filler words show up often. A silent pause sounds more confident than 'basically' or 'matlab'."],
  },
  attention: [
    { label: "Switched away from the interview tab", count: 1 },
    { label: "Looked away from the screen for a while", count: 3 },
  ],
  transcript: [
    ...INTERVIEW_SCRIPT.slice(0, 6).map((t) => ({ who: t.who, text: t.text })),
    { who: "interviewer", text: "Your orders endpoint is slow at peak time. Where do you look first?" },
    { who: "you", text: "I would check the logs, and also the database, maybe some index is missing. We can also add caching, like Redis, and see the CPU usage of the server." },
    { who: "interviewer", text: "Tell me about a time you disagreed with someone on your team." },
    { who: "you", text: "In our final-year project we had a disagreement about the framework. Some of us wanted React and some wanted plain HTML. We discussed and we decided to go with React because we had more time. In the end we finished it." },
    ...INTERVIEW_SCRIPT.slice(6, 8).map((t) => ({ who: t.who, text: t.text })),
    { who: "code", text: CODE },
    ...INTERVIEW_SCRIPT.slice(8, 10).map((t) => ({ who: t.who, text: t.text })),
    { who: "interviewer", text: "Which part of the mess feedback app did you build yourself?" },
    { who: "you", text: "I built the backend fully, the APIs for submitting feedback and the daily summary for the mess committee. My friend did the frontend. The summary was the hard part because the committee wanted it on WhatsApp every night." },
    { who: "interviewer", text: INTERVIEW_SCRIPT[10].text },
    { who: "you", text: "Yes sir. What does a new backend engineer work on in the first three months in your team?" },
  ],
};
export const INTERVIEW_REPORT_DATE = SESSIONS[1].started_at;

/** The room for the group discussion: the moderator, three AI candidates in seat order, and you. */
export const GD_ROOM = {
  topic: SETUP.gd.topic,
  minutes: SETUP.gd.minutes,
  moderator: "Prof. Kulkarni",
  seats: [{ id: "kabir", name: "Kabir" }, { id: "meera", name: "Meera" }, { id: "aarav", name: "Aarav" }],
};

export interface DiscussionTurn {
  who: "moderator" | "kabir" | "meera" | "aarav" | "you";
  text: string;
  phase: "open" | "discuss" | "summary";
  /** the candidate held space while someone else was talking */
  cutIn?: boolean;
}

/** A scripted discussion for the simulated room. The candidate comes in third, cuts in once and gives the summary. */
export const GD_SCRIPT: DiscussionTurn[] = [
  { who: "moderator", phase: "open", text: "Good evening. The topic is: will AI take away entry-level IT jobs? You have eight minutes. The floor is open. Anyone can start." },
  { who: "kabir", phase: "discuss", text: "I'll start. Yes, it will. What a fresher does in the first year, writing test cases and fixing small bugs, is exactly what these tools already do well." },
  { who: "aarav", phase: "discuss", text: "That is an opinion until we see numbers. Campus hiring has been slow, but companies also hired too many people before that. How do we know which one is the cause?" },
  { who: "you", phase: "discuss", text: "I think both of you are partly right. The tasks will go, but not the job. Someone still has to check what the tool wrote and understand the client's system." },
  { who: "meera", phase: "discuss", text: "Nikhil and Aarav are close to each other here. The role moves from writing to reviewing. Kabir, would you agree that a reviewer still needs to be trained?" },
  { who: "kabir", phase: "discuss", text: "Agreed, but a company needs fewer reviewers than writers. Ten freshers become four." },
  { who: "aarav", phase: "discuss", text: "Then the question is what the other six do. Has anyone seen new kinds of work appear, or are we only hoping" },
  { who: "you", phase: "discuss", cutIn: true, text: "I have seen one case. In my internship the team started using an AI tool for code. Nobody was removed, but reviews took longer, and that review work came to me." },
  { who: "meera", phase: "discuss", text: "That is useful, a real case. So the fresher who can review and explain code is safer than the one who can only type it." },
  { who: "moderator", phase: "summary", text: "We have about a minute left. Time to sum up." },
  { who: "you", phase: "summary", text: "To sum up: Kabir said routine work will be automated, and Aarav asked for evidence. We agreed that tasks will go before jobs do, that teams may hire fewer freshers, and that people who can review, test and explain code will still be needed." },
  { who: "moderator", phase: "summary", text: "Thank you, everyone. That is time." },
];

const SPEAKER: Record<DiscussionTurn["who"], string> = { moderator: "Moderator", kabir: "Kabir", meera: "Meera", aarav: "Aarav", you: "you" };

export const GD_REPORT: Report = {
  kind: "gd",
  name: "Nikhil Rao",
  with: "Kabir, Meera, Aarav",
  minutes: 8,
  topic: SETUP.gd.topic,
  overall_score: 67.5,
  band: "Good",
  headline: "You listened well and closed the discussion; you waited too long to enter it.",
  summary: "You spoke three times and each time you built on what someone else had said, which is what a panel looks for. Your internship example was the only real case anyone gave. You came in third, after Kabir and Aarav had set the two sides, so the discussion was framed without you. The summary was fair to both sides and named who said what.",
  strengths: [
    { point: "You connected two speakers instead of adding a third view", detail: "\"Both of you are partly right. The tasks will go, but not the job\" moved the group forward, and Meera picked it up at once." },
    { point: "You brought evidence from your own experience", detail: "The internship case answered Aarav's question directly, when everyone else was guessing." },
    { point: "A fair closing summary", detail: "You named Kabir's and Aarav's positions before giving the group's conclusion." },
  ],
  improvements: [
    { point: "Enter in the first thirty seconds", detail: "When the moderator said the floor was open, you could have said: \"Let me suggest we look at two things: which tasks go, and what happens to hiring.\" That frames the discussion as yours." },
    { point: "Cut in only once the other person has made their point", detail: "You came in while Aarav was mid-sentence. Waiting two more seconds and saying \"To answer Aarav's question\" would have looked stronger." },
    { point: "Bring the quiet side in", detail: "Nobody argued that entry-level jobs might grow. Asking \"Is there a case that hiring goes up?\" shows leadership even if you disagree." },
  ],
  missed_points: [
    "Smaller companies that could not afford a team may now hire one or two freshers with AI tools, so some jobs are created.",
    "Service companies bill clients by headcount, which slows down how quickly they cut freshers.",
    "The first year of a job is also training; if juniors are not hired, there are no seniors in five years.",
  ],
  next_steps: [
    "In your next discussion, be the first or second person to speak, even with one sentence that sets a structure.",
    "Prepare two openers you can use on any topic: one that splits it into parts and one that defines a term.",
    "Practise coming in after someone finishes, using their name: \"Building on what Meera said\".",
  ],
  dimensions: [
    { id: "content", label: "Content", score: 75, note: "Your internship case was the only evidence anyone offered." },
    { id: "listening", label: "Building on others", score: 75, note: "Every turn of yours answered a named speaker." },
    { id: "leadership", label: "Leadership", score: 75, note: "You gave the closing summary and it was fair to both sides." },
    { id: "initiation", label: "Initiative", score: 50, note: "You were the third speaker and did not shape how the topic was split." },
    { id: "clarity", label: "Clarity", score: 50, note: "Clear points, though the first one took three sentences to arrive." },
  ],
  stats: { times_spoken: 3, share: 31, entered: 3, cut_ins: 1, invited: 0, summarised: true },
  speaking: { wpm: 156, fillers_per_100: 3.1, avg_words: 36, notes: [] },
  attention: [],
  transcript: GD_SCRIPT.map((t) => ({ who: SPEAKER[t.who], text: t.text })),
};
export const GD_REPORT_DATE = SESSIONS[2].started_at;

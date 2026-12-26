import type { Experience, Language } from "./api";

/** Keys and names match backend/src/personas.py. */
export const PERSONAS = [
  { id: "priya", name: "Priya Sharma", title: "Senior HR partner", place: "IT services, Gurugram", style: "Warm and structured. A good first round." },
  { id: "rajesh", name: "Rajesh Krishnan", title: "Engineering manager", place: "Product company, Bengaluru", style: "Calm, few words, keeps asking why." },
  { id: "arjun", name: "Arjun Mehta", title: "Startup CTO", place: "40 people, Bengaluru", style: "Fast and direct. Cares about what you shipped." },
  { id: "meenakshi", name: "Meenakshi Iyer", title: "Principal engineer", place: "Enterprise software, Chennai", style: "Patient and exact. Likes DSA and design." },
] as const;

export const personaOf = (id?: string) => PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: "en", label: "English" }, { value: "hinglish", label: "Hinglish" }, { value: "hi", label: "हिन्दी" },
];

/** For a sentence: "about 6 minutes, in Hinglish". */
export const SPOKEN: Record<Language, string> = { en: "in English", hinglish: "in Hinglish", hi: "in हिन्दी" };

/** The rounds of an interview, in order. Ids and labels match backend/src/state.py. */
export const ROUNDS = [
  { id: "intro", label: "Intro", quick: true }, { id: "technical", label: "Technical", quick: true }, { id: "behavioral", label: "Behavioural", quick: true },
  { id: "dsa", label: "DSA", quick: false }, { id: "project", label: "Project", quick: false }, { id: "wrapup", label: "Wrap-up", quick: true },
] as const;

export const EXPERIENCE: { value: Experience; label: string }[] = [
  { value: "fresher", label: "Fresher" }, { value: "1-3", label: "1 to 3 years" }, { value: "3-6", label: "3 to 6 years" }, { value: "6+", label: "6+ years" },
];

export const COMPANIES = ["TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Capgemini", "HCLTech", "Deloitte", "Flipkart", "Amazon", "Google", "Microsoft", "Razorpay", "PhonePe", "Zomato", "Swiggy", "Zoho", "Freshworks", "Paytm", "Juspay"];
export const ROLES = ["Software Engineer", "Backend Engineer", "Frontend Engineer", "Full Stack Developer", "Data Analyst", "Data Scientist", "Machine Learning Engineer", "DevOps Engineer", "QA Engineer", "Product Manager", "Business Analyst", "Android Developer", "HR Executive", "Sales Executive"];

export const TOPICS = [
  "Should coaching classes be regulated more strictly?",
  "Is work from home hurting freshers?",
  "UPI should stay free for everyone",
  "Will AI take away entry-level IT jobs?",
  "Startup or MNC: where should a fresher begin?",
  "Ten-minute delivery: convenience or problem?",
  "Should college attendance be compulsory?",
  "Electric vehicles are not ready for small-town India",
  "Is a 70-hour work week good for the country?",
  "Do marks still matter?",
  "English should not decide who gets hired",
  "Cricket gets too much of India's sports money",
  "Is social media making us less social?",
  "Zero is the most powerful number",
  "The glass is neither half full nor half empty",
];

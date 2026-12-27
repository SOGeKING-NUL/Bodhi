/** Everything the browser asks of the server over HTTP. Live sessions use lib/live.ts. */

// The fallback is for `next dev` alone: next.config.ts refuses a production build without the address.
const BASE = process.env.NEXT_PUBLIC_API_URL || "https://karush2807-bodhi-backend.hf.space";
export const WS_BASE = BASE.replace(/^http/, "ws");

/** False only in local development without Clerk keys, where the server runs in anonymous mode. */
export const AUTH_ON = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

type Clerk = { loaded?: boolean; session?: { getToken: (o?: { skipCache?: boolean }) => Promise<string | null> } };

export async function getToken(fresh = false): Promise<string | null> {
  if (!AUTH_ON) return null;
  const clerk = () => (window as unknown as { Clerk?: Clerk }).Clerk;
  for (let i = 0; i < 100 && !clerk()?.loaded; i++) await new Promise((r) => setTimeout(r, 50));
  return (await clerk()?.session?.getToken({ skipCache: fresh })) ?? null;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError("We can't reach Bodhi. Check your internet connection and try again.", 0);
  }
  if (!res.ok) {
    const detail = await res.json().then((b) => b?.detail, () => null);
    throw new ApiError(typeof detail === "string" ? detail : "Something went wrong on our side. Please try again.", res.status);
  }
  return res;
}

const json = <T>(path: string, method = "GET", body?: unknown): Promise<T> =>
  call(path, body === undefined ? { method } : { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => r.json());

export type Experience = "fresher" | "1-3" | "3-6" | "6+";
export type Language = "en" | "hinglish" | "hi";

export interface PastSession {
  id: string;
  kind: "interview" | "gd";
  status: "live" | "report" | "ended";
  score: number | null;
  started_at: string;
  title: string;
}

export interface Me {
  full_name: string;
  experience: Experience | null;
  resume: { file_name: string; suggested_role: string; skills: string[] } | null;
  sessions?: PastSession[];
}

export interface SessionInfo {
  id: string;
  kind: "interview" | "gd";
  title: string;
  status: "live" | "ended" | "expired";
  started: boolean;
  setup: { name?: string; company?: string; role?: string; persona?: string; quick?: boolean; language?: Language; topic?: string; minutes?: number };
}

type Point = { point: string; detail: string };

export interface Report {
  kind: "interview" | "gd";
  name: string;
  with: string;
  minutes: number | null;
  role?: string;
  company?: string;
  topic?: string;
  overall_score: number | null;
  band: string;
  headline: string;
  summary: string;
  strengths: Point[];
  improvements: Point[];
  next_steps: string[];
  missed_points?: string[];
  rounds?: { id: string; label: string; score: number | null; count: number }[];
  dimensions?: { id: string; label: string; score: number; note: string }[];
  questions?: { label: string; topic: string; question: string; answer: string; score: number; feedback: string; stronger_answer: string }[];
  stats?: { times_spoken: number; share: number; entered: number | null; cut_ins: number; invited: number; summarised: boolean };
  speaking: { wpm: number | null; fillers_per_100: number; avg_words: number | null; notes: string[] } | null;
  attention: { label: string; count: number }[];
  transcript: { who: string; text: string }[];
}

export type ReportResult = { status: "pending" | "failed" } | { status: "ready"; started_at: string; report: Report };

export const getMe = () => json<Me & { sessions: PastSession[] }>("/api/me");
export const updateMe = (body: { full_name?: string; experience?: Experience }) => json<Me>("/api/me", "PATCH", body);
export const deleteResume = () => json<Me>("/api/me/resume", "DELETE");
export const uploadResume = (file: File): Promise<Me> => {
  const body = new FormData();
  body.append("file", file);
  return call("/api/me/resume", { method: "POST", body }).then((r) => r.json());
};

export const createInterview = (body: {
  name: string; company: string; role: string; experience: Experience; language: Language;
  persona: string; jd: string; quick: boolean; use_resume: boolean;
}) => json<{ id: string }>("/api/interviews", "POST", body);
export const createDiscussion = (body: { name: string; topic: string; minutes: number; language: Language }) =>
  json<{ id: string }>("/api/discussions", "POST", body);

export const getSession = (id: string) => json<SessionInfo>(`/api/sessions/${id}`);
export const endSession = (id: string) => json<{ status: string }>(`/api/sessions/${id}/end`, "POST");
export const getReport = (id: string, retry = false) => json<ReportResult>(`/api/sessions/${id}/report${retry ? "?retry=true" : ""}`);

export async function downloadReport(id: string): Promise<void> {
  const blob = await call(`/api/sessions/${id}/report.pdf`).then((r) => r.blob());
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bodhi-report-${id.slice(0, 8)}.pdf`;
  a.click();
  URL.revokeObjectURL(a.href);
}

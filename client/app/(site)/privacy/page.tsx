import type { Metadata } from "next";
import { Wordmark } from "@/components/cabin/ui/Wordmark";

export const metadata: Metadata = { title: "Privacy" };

const SAID = [
  ["What we keep", "Your name, experience level and resume if you add one, and for each session what was said, as text, with its report. You can remove your resume at any time."],
  ["Your voice", "It is sent to Sarvam AI, which turns it into text and makes the interviewers' voices. We don't keep the recording."],
  ["Your answers", "The text of your session and your resume are sent through OpenRouter to the AI that asks the questions and writes the report."],
  ["Your camera", "It is optional. The picture stays on your device and is never uploaded. Only notes such as “looked away” reach your report."],
  ["Signing in", "Clerk looks after accounts and uses cookies to keep you signed in."],
  ["Counting visits", "PostHog counts which pages are opened, on what kind of device, from which site people came, and how many sessions are started and finished. It sets no cookies, and it never receives your name, resume, voice or answers."],
];

export default function Privacy() {
  return (
    <div className="c-shell">
      <header className="c-shell-bar c-stage"><Wordmark href="/" /></header>
      <main className="c-shell-main c-stage">
        <div className="c-col grid gap-8 pt-8 pb-16">
          <h1 className="c-title">Privacy</h1>
          <dl className="c-panel grid gap-6 p-6 sm:p-8">
            {SAID.map(([what, how]) => <div key={what} className="grid gap-1"><dt className="c-heading">{what}</dt><dd className="c-muted">{how}</dd></div>)}
          </dl>
        </div>
      </main>
    </div>
  );
}

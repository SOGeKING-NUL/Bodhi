import Link from "next/link";
import type { PastSession } from "@/lib/api";

const KIND = { interview: "Interview", gd: "Group discussion" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** One past session. Put the rows in `<ul className="c-rows c-panel">`. */
export function SessionRow({ session, href }: { session: PastSession; href: string }) {
  const { status, score } = session;
  return (
    <li>
      <Link href={href} className="c-row">
        <span className="c-row-main">
          <span className="c-row-title">{session.title}</span>
          <span className="c-small c-faint">{KIND[session.kind]}, {day(session.started_at)}</span>
        </span>
        {status === "live" ? <span className="c-row-live">Resume</span>
          : score == null ? <span className="c-small c-faint">Not finished</span>
          : <span className="c-row-score"><span aria-hidden>{Math.round(score)}<small>/100</small></span><span className="c-sr">{Math.round(score)} out of 100</span></span>}
      </Link>
    </li>
  );
}

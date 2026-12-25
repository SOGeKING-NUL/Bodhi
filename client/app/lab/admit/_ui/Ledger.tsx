import Link from "next/link";
import type { ReactNode } from "react";
import type { PastSession } from "@/lib/api";
import { Highlight } from "./Highlight";
import { Leaders } from "./Leaders";

/** The register: a ruled table of attempts. Put LedgerRows inside. */
export function Ledger({ children, label = "Register of attempts" }: { children: ReactNode; label?: string }) {
  return (
    <div className="ledger" role="table" aria-label={label}>
      <div className="ledger__head" role="row">
        <span className="label" role="columnheader">No.</span>
        <span className="label ledger__wide" role="columnheader">Date</span>
        <span className="label ledger__wide" role="columnheader">Paper</span>
        <span className="label" role="columnheader">Title</span>
        <span className="label" role="columnheader">Marks</span>
      </div>
      {children}
    </div>
  );
}

export interface LedgerRowProps {
  serial: number;
  /** already formatted: "14 Dec" */
  date?: string;
  /** A for an interview, B for a group discussion */
  paper?: string;
  title?: string;
  marks?: number | null;
  status?: PastSession["status"];
  /** where the row leads: the report, or the live session */
  href?: string;
  /** dotted leaders in every cell. Keep the row mounted when the data arrives and it is typed over them. */
  loading?: boolean;
}

/** One typed line of the register. Marks are in the examiner's hand; a row with a report is a link under a highlighter swipe. */
export function LedgerRow({ serial, date, paper, title, marks, status = "report", href, loading = false }: LedgerRowProps) {
  const text = href && !loading ? <Link href={href}><Highlight when="hover">{title}</Highlight></Link> : title;
  return (
    <div className="ledger__row hl-host" role="row">
      <span className="typed" role="cell">{String(serial).padStart(2, "0")}</span>
      <span className="typed ledger__wide" role="cell"><Leaders block loading={loading}>{date}</Leaders></span>
      <span className="typed ledger__wide" role="cell"><Leaders block loading={loading}>{paper}</Leaders></span>
      <span className="typed ledger__title" role="cell">
        <Leaders block loading={loading}>{text}<span className="ledger__meta">{date} · Paper {paper}</span></Leaders>
      </span>
      <span className="ledger__marks" role="cell">
        <Leaders block loading={loading} width="4ch">
          {status === "live" ? <span className="label">In progress</span>
            : marks == null ? <span className="small muted">Not finished</span>
            : <><span className="hand hand--marker">{Math.round(marks)}</span> <small>/ 100</small></>}
        </Leaders>
      </span>
    </div>
  );
}

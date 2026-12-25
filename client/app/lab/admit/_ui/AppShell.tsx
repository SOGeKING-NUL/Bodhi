"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeSwitch } from "../../_theme/ThemeSwitch";
import { ME } from "../_data";
import { cx } from "./cx";
import { useLabName } from "./labName";

export interface AppShellProps {
  children: ReactNode;
  /** replaces the candidate's name at the right of the strip (the landing puts "Sign in" and a button there) */
  right?: ReactNode;
  /** on the element that holds the sheets, for example a gap utility */
  className?: string;
}

/** The desk, with the slim strip on top: BODHI · बोधि at the left, the candidate's name typed at the right. */
export function AppShell({ children, right, className }: AppShellProps) {
  const name = useLabName() || ME.full_name;
  return (
    <div className="desk">
      <header className="strip">
        <Link href="/lab/admit" className="strip__brand" aria-label="Bodhi, back to the admit card">Bodhi&nbsp;·&nbsp;<span lang="hi">बोधि</span></Link>
        <div className="strip__right">{right ?? <><ThemeSwitch className="rounded-none" /><span className="typed typed--pen strip__name" aria-label={`Signed in as ${name}`}>{name}</span></>}</div>
      </header>
      <main className={cx("desk__main", className)}>{children}</main>
    </div>
  );
}

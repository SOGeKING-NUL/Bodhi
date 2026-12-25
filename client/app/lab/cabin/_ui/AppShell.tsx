import type { ReactNode } from "react";
import { ThemeSwitch } from "../../_theme/ThemeSwitch";
import { ME } from "../_data";
import { Menu } from "./Menu";
import { Toaster } from "./Toast";
import { Wordmark } from "./Wordmark";

const initials = ME.full_name.split(" ").map((w) => w[0]).join("").slice(0, 2);
const ACCOUNT = [
  { label: "Home", href: "/lab/cabin/home" },
  { label: "The pack", href: "/lab/cabin/kit" },
  { label: "Sign out", href: "/lab/cabin" },
];

export interface AppShellProps {
  children: ReactNode;
  /** Sits after the wordmark: the timer and the round, in a room. */
  left?: ReactNode;
  /** Replaces the theme switch and the account chip: mute, self-view and End, in a room. */
  right?: ReactNode;
}

/** The signed-in frame: the wordmark, the account chip, and the stage under them. */
export function AppShell({ children, left, right }: AppShellProps) {
  return (
    <div className="c-shell">
      <header className="c-shell-bar c-stage">
        <Wordmark href="/lab/cabin/home" />
        <div className="c-shell-left">{left}</div>
        <div className="c-shell-right">
          {right ?? <><ThemeSwitch /><Menu label={`Account: ${ME.full_name}`} trigger={initials} triggerClassName="c-chip" items={ACCOUNT} /></>}
        </div>
      </header>
      <main className="c-shell-main">{children}</main>
      <Toaster />
    </div>
  );
}

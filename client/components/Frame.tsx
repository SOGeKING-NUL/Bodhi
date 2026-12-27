"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Menu, Toaster, Wordmark } from "@/components/cabin/ui";
import { ThemeSwitch } from "@/components/cabin/theme/ThemeSwitch";
import { AUTH_ON } from "@/lib/api";

function Account() {
  const { user } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const name = user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? "";
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Menu label={name ? `Account: ${name}` : "Account"} trigger={initials || <UserRound size={18} aria-hidden />} triggerClassName="c-chip" items={[
      { label: "Home", href: "/home" },
      { label: "Manage account", onSelect: () => openUserProfile() },
      { label: "Sign out", onSelect: () => void signOut({ redirectUrl: "/" }) },
    ]} />
  );
}

export interface FrameProps {
  children: ReactNode;
  /** Sits after the wordmark: the timer and the round, in a room. */
  left?: ReactNode;
  /** Replaces the time-of-day switch and the account: the microphone, the self-view and End, in a room. */
  right?: ReactNode;
}

/** The frame of every signed-in page. */
export function Frame({ children, left, right }: FrameProps) {
  return (
    <div className="c-shell">
      <header className="c-shell-bar c-stage">
        <Wordmark href="/home" />
        <div className="c-shell-left">{left}</div>
        <div className="c-shell-right">{right ?? <><ThemeSwitch />{AUTH_ON && <Account />}</>}</div>
      </header>
      <main className="c-shell-main">{children}</main>
      <Toaster />
    </div>
  );
}

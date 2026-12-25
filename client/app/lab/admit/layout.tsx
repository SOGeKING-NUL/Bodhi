import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { admitFonts } from "./fonts";
import "./theme.css";

export const metadata: Metadata = { title: "Bodhi lab: Admit" };

export default function AdmitLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`t-admit ${admitFonts}`}>
      {/* LabStates reads the query string, which needs a boundary when a page is prerendered. */}
      <Suspense>{children}</Suspense>
    </div>
  );
}

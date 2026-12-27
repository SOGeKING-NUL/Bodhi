import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import SiteLayout from "../(site)/layout";

export const metadata: Metadata = { title: "Studio" };

/* Where the site's own pictures are taken, by the scripts in scripts/: the phones' film of the opening scene (film), the people (people) and the
   rooms behind the flat scenes (room). Nobody visits these pages, so a production build leaves them out unless NEXT_PUBLIC_STUDIO=1. */
export default function StudioLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_STUDIO !== "1") notFound();
  return <SiteLayout>{children}</SiteLayout>;
}

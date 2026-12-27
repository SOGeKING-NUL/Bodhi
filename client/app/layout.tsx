import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { AUTH_ON } from "@/lib/api";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Bodhi: practise interviews and group discussions out loud", template: "%s | Bodhi" },
  description: "Spoken mock interviews and placement-style group discussions for students and professionals in India, in English, Hinglish or Hindi.",
};
// The page's colour by day and at night (--b-canvas in components/cabin/theme/palette.css). The browser's own bar cannot read a variable.
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F5F2EC" }, { media: "(prefers-color-scheme: dark)", color: "#2F2E2D" }] };

/** Fonts, colours and the frame come with the pages: app/(site)/layout.tsx. */
export default function RootLayout({ children }: { children: ReactNode }) {
  const page = <html lang="en-IN" className="antialiased"><body>{children}</body></html>;
  return AUTH_ON ? (
    <ClerkProvider signInFallbackRedirectUrl="/home" signUpFallbackRedirectUrl="/home" appearance={{ variables: { colorPrimary: "#292622" } }}>
      {page}
    </ClerkProvider>
  ) : page;
}

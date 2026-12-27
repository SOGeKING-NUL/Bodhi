import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "A specimen report" };

export default function ExampleLayout({ children }: { children: ReactNode }) {
  return children;
}

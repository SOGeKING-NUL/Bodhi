import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cabinFonts } from "./fonts";
import { SET_CSS } from "./_ui/paint";
import "./theme.css";

export const metadata: Metadata = { title: "Bodhi lab: Cabin" };

export default function CabinLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`t-cabin ${cabinFonts}`}>
      <style dangerouslySetInnerHTML={{ __html: SET_CSS }} />
      {children}
    </div>
  );
}

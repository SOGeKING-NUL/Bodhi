"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cx, Label, SectionBar, Sheet, type SheetProps } from "../_ui";
import { SHEETS, type SheetId } from "./sheets";

interface KitSheetProps extends Omit<SheetProps, "id"> { id: SheetId; intro?: ReactNode; /** the specimens lie on the desk itself, with no sheet under them */ desk?: boolean }

/** One sheet of the kit: its bar carries the title and its place in the set. */
export function KitSheet({ id, intro, desk, children, className, ...sheet }: KitSheetProps) {
  const at = SHEETS.findIndex((s) => s.id === id);
  const { hi, title } = SHEETS[at];
  const body = (
    <>
      <SectionBar aside={`Sheet ${at + 1} of ${SHEETS.length}`}><span id={`${id}-bar`}><span lang="hi">{hi}</span> / {title}</span></SectionBar>
      {intro && <p className="kit-intro">{intro}</p>}
      {children}
    </>
  );
  if (desk) return <section id={id} data-kit={id} aria-labelledby={`${id}-bar`} className={cx("kit-loose", className)}>{body}</section>;
  return <Sheet id={id} data-kit={id} aria-labelledby={`${id}-bar`} className={className} {...sheet}>{body}</Sheet>;
}

/** The way around: tabs in the margin on a wide screen, a strip that stays at the top on a narrow one. */
export function Index() {
  const [now, setNow] = useState<string>();
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) setNow((e.target as HTMLElement).dataset.kit); }), { rootMargin: "-25% 0px -70% 0px" });
    document.querySelectorAll("[data-kit]").forEach((s) => seen.observe(s));
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    // Scrolls only the strip, never the page.
    const strip = document.querySelector<HTMLElement>(".kit-index ol"), link = strip?.querySelector<HTMLElement>("[aria-current]");
    if (strip && link) strip.scrollTo({ left: link.offsetLeft - strip.offsetWidth / 2 + link.offsetWidth / 2, behavior: "smooth" });
  }, [now]);
  return (
    <nav className="kit-index" aria-label="Sheets of the UI pack">
      <ol>{SHEETS.map((s, i) => <li key={s.id}><a href={`#${s.id}`} aria-current={now === s.id ? "true" : undefined}><span className="kit-index__no">{i + 1}</span>{s.title}</a></li>)}</ol>
    </nav>
  );
}

/** A named row of specimens: the name in the margin, the specimens beside it. */
export function Row({ title, note, children, stack }: { title: string; note?: ReactNode; children: ReactNode; stack?: boolean }) {
  return (
    <div className="kit-row">
      <div><h3 className="kit-row__name">{title}</h3>{note && <p className="small muted mt-1">{note}</p>}</div>
      <div className={cx("kit-row__body", stack && "kit-row__body--stack")}>{children}</div>
    </div>
  );
}

/** Lays specimens out in equal columns. `min` is the narrowest a specimen may be, in px. */
export function Specs({ min = 118, children }: { min?: number; children: ReactNode }) {
  return <div className="kit-specs" style={{ "--min": `${min}px` } as CSSProperties}>{children}</div>;
}

/** A specimen held in one state, with the state printed under it. It is inert: a live one is always near it. */
export function Spec({ state, force, wide, children }: { state: string; force?: "hover" | "focus" | "press" | "half" | "done" | "open"; wide?: boolean; children: ReactNode }) {
  return (
    <figure className="kit-spec" data-wide={wide || undefined}>
      <div inert data-force={force}>{children}</div>
      <figcaption><Label>{state}</Label></figcaption>
    </figure>
  );
}

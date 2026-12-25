import type { ReactNode } from "react";

/** The head of sheets 2 to 5: the printed title, its Hindi under it, and whatever the form prints at the right. */
export function DocHead({ id, title, hi, children }: { id: string; title: string; hi: string; children?: ReactNode }) {
  return (
    <header className="lp-dochead">
      <div>
        <h2 id={id} className="lp-doctitle">{title}</h2>
        <p className="sheet-title-hi" lang="hi">{hi}</p>
      </div>
      {children && <div className="lp-dochead__aside">{children}</div>}
    </header>
  );
}

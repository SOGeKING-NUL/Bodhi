import type { ReactNode } from "react";

/** For a list with nothing in it yet: say what will appear here, and offer the way to make it appear. */
export function EmptyState({ title, children, action, art }: { title: string; children?: ReactNode; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="c-empty">
      {art}
      <p className="c-heading">{title}</p>
      {children && <p className="c-muted">{children}</p>}
      {action}
    </div>
  );
}

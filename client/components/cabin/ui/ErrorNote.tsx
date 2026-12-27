import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

/** What went wrong and what to do about it. Put the way out ("Try again") in `action`. */
export function ErrorNote({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="c-error" role="alert">
      <CircleAlert aria-hidden />
      <p>{children}</p>
      {action}
    </div>
  );
}

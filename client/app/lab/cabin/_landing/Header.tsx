"use client";

import { useEffect, useState } from "react";
import { ThemeSwitch } from "../../_theme/ThemeSwitch";
import { ButtonLink, Wordmark } from "../_ui";
import { useAhead } from "./ahead";

/** Clear over the room, then the page colour with a hairline from where the camera comes close (.cl-near) to the end of the page.
    `home` is where signing in and starting lead; `top` is this page, for the wordmark: "/" as soon as `home` is not the lab's. */
export function Header({ home = "/lab/cabin/home", top = home.startsWith("/lab/") ? "/lab/cabin" : "/" }: { home?: string; top?: string }) {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const near = document.querySelector(".cl-near");
    if (!near) return;
    // The window, and everything below it: the mark is only out of that once it has gone past the top, however fast.
    const watch = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: "0px 0px 1000000px" });
    watch.observe(near);
    return () => watch.disconnect();
  }, []);

  useAhead(home);

  return (
    <header className="cl-header" data-solid={solid ? "" : undefined}>
      <div className="c-stage cl-header-row">
        <Wordmark href={top} />
        <nav className="cl-header-nav" aria-label="Account">
          <ThemeSwitch />
          <ButtonLink href={home} prefetch={false} kind="quiet" size="sm" className="cl-signin">Sign in</ButtonLink>
          <ButtonLink href={home} prefetch={false} size="sm">Start practising</ButtonLink>
        </nav>
      </div>
    </header>
  );
}

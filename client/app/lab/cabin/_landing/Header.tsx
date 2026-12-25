"use client";

import { useEffect, useState } from "react";
import { ThemeSwitch } from "../../_theme/ThemeSwitch";
import { ButtonLink, Wordmark } from "../_ui";

/** Clear over the scene, then the page colour with a hairline from the moment the scene lets go and starts to scroll. */
export function Header() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const scene = document.getElementById("scene");
    if (!scene) return;
    // A thin line at the foot of the window: the scene crosses it for as long as its stage is pinned.
    const watch = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: "-99% 0px 0px 0px" });
    watch.observe(scene);
    return () => watch.disconnect();
  }, []);

  return (
    <header className="cl-header" data-solid={solid ? "" : undefined}>
      <div className="c-stage cl-header-row">
        <Wordmark />
        <nav className="cl-header-nav" aria-label="Account">
          <ThemeSwitch />
          <ButtonLink href="/lab/cabin/home" kind="quiet" size="sm" className="cl-signin">Sign in</ButtonLink>
          <ButtonLink href="/lab/cabin/home" size="sm">Start practising</ButtonLink>
        </nav>
      </div>
    </header>
  );
}

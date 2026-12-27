"use client";

import dynamic from "next/dynamic";

/* Where the phones' film of the opening scene is shot: ?theme=light|dusk|dark&palette=kajal. See Camera.tsx; scripts/film/shoot.mjs does the shooting. */
const Camera = dynamic(() => import("./Camera"), { ssr: false });

export default function Page() {
  return <Camera />;
}

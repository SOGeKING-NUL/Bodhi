"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

/* The backdrop pictures behind DeskScene and TableScene are made here: ?view=desk|table  &layer=room|theirs|yours (the desk only)
   &theme=light|dusk|dark  &palette=kajal. See _scene/Shot.tsx; scripts/room-pictures.mjs saves them into public/room. */
const Shot = dynamic(() => import("../_scene/Shot"), { ssr: false });

function Room() {
  const q = useSearchParams(), layer = q.get("layer");
  return <Shot table={q.get("view") === "table"} layer={layer === "theirs" || layer === "yours" ? layer : "room"} />;
}

export default function Page() {
  return <Suspense><Room /></Suspense>;
}

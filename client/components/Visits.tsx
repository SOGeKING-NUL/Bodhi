"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { count } from "@/lib/visits";

/** One page view for every page opened, without the ids of sessions and reports. */
export function Visits() {
  const path = usePathname();
  useEffect(() => count("$pageview", { path }), [path]);
  return null;
}

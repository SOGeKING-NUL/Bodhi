import type { PostHog } from "posthog-js";

/** Counts visits with PostHog: no cookies, nothing typed, said or uploaded, and no account. Off without the key, so never on in development. */
const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

let ready: Promise<PostHog> | undefined;
// Loaded after the page, so it never slows the first view. An ad blocker may stop it; the site works the same.
const load = () => (ready ??= import("posthog-js/dist/module.slim.no-external").then(({ default: posthog }) => {
  posthog.init(KEY!, {
    api_host: "https://us.i.posthog.com",
    cookieless_mode: "always",          // needs "cookieless tracking" switched on in the PostHog project, or the events are thrown away
    person_profiles: "never",
    capture_pageview: false,            // sent by hand below, with the ids taken out
    capture_pageleave: false,
    autocapture: false,
    capture_dead_clicks: false,
    capture_performance: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_flags: true,
    before_send: (event) => {
      // Only the page and where they came from: an address can carry a session's id.
      if (event) for (const [k, v] of Object.entries(event.properties)) if (typeof v === "string") {
        if (/(url|referrer)$/.test(k)) event.properties[k] = clean(v);
        else if (/pathname$/.test(k)) event.properties[k] = page(v);
      }
      return event;
    },
  });
  return posthog as unknown as PostHog;
}));

/** /report/3f9a... becomes /report/:id. Campaign tags are read by PostHog on their own. */
export const page = (path: string) => path.replace(/^\/(session|report)\/[^/]+/, "/$1/:id");
const clean = (url: string) => { try { const u = new URL(url); return u.origin + page(u.pathname); } catch { return url; } };

export function count(event: "$pageview" | "session_joined" | "session_finished", about: { path?: string; kind?: "interview" | "gd" } = {}): void {
  if (!KEY) return;
  const { path = location.pathname, ...rest } = about;
  load().then((p) => p.capture(event, { ...rest, $pathname: page(path) }), () => {});
}

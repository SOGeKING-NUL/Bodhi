"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import posthog from "posthog-js";
import { useEffect, useRef } from "react";

import { upsertCurrentUser } from "../lib/api";

export default function ClerkUserSync() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const { user } = useUser();
  const syncedRef = useRef<string | null>(null);
  const identifiedRef = useRef<string | null>(null);

  // Keep PostHog identity in step with the Clerk session: identify with the stable
  // Clerk user id (PII only as person properties), reset when the user signs out.
  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn && userId) {
      // Wait for the Clerk user so person properties are available on the one identify call.
      if (!user || identifiedRef.current === userId) return;
      identifiedRef.current = userId;
      posthog.identify(userId, {
        email: user.primaryEmailAddress?.emailAddress,
        name: user.fullName ?? undefined,
      });
    } else if (identifiedRef.current) {
      identifiedRef.current = null;
      posthog.reset();
    }
  }, [isLoaded, isSignedIn, userId, user]);

  useEffect(() => {
    if (!isSignedIn || !userId) return;
    if (syncedRef.current === userId) return;

    syncedRef.current = userId;
    void (async () => {
      try {
        const token = await getToken();
        await upsertCurrentUser(token ?? undefined);
      } catch (error) {
        console.error("Failed to sync Clerk user", error);
        syncedRef.current = null;
      }
    })();
  }, [isSignedIn, userId, getToken]);

  return null;
}

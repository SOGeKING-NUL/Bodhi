"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Discussion } from "@/components/Discussion";
import { Interview } from "@/components/Interview";
import { PreFlight } from "@/components/PreFlight";
import { buttonClass, Page, Problem } from "@/components/ui";
import { getSession, type SessionInfo } from "@/lib/api";
import { useRoom } from "@/lib/live";

/** Checks first, then the room. Nothing is recorded or sent until they press join. */
export default function Session({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [info, setInfo] = useState<SessionInfo | null>(null);
  const [error, setError] = useState("");
  const [inside, setInside] = useState(false);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const live = useRoom(id, { holdToTalk: info?.kind === "gd" });

  useEffect(() => {
    getSession(id).then((s) => {
      if (s.status === "ended") router.replace(`/report/${id}`);
      else if (s.status === "expired") setError("This session was left more than two hours ago, so it can't be resumed.");
      else setInfo(s);
    }, (e) => setError(e.status === 404 ? "We can't find this session." : e.message));
  }, [id, router]);
  useEffect(() => () => camera?.getTracks().forEach((t) => t.stop()), [camera]);

  if (error) return <Page><div className="mt-16 space-y-5"><Problem>{error}</Problem><Link href="/home" className={buttonClass("quiet")}>Back to home</Link></div></Page>;
  if (!info) return <Page><div className="mt-16 h-64 animate-pulse rounded-2xl bg-bodhi-sunk" aria-label="Loading" /></Page>;
  // Joining happens inside the click, or the browser keeps the sound off.
  if (!inside) return <PreFlight info={info} onReady={(r) => { setCamera(r.camera); setInside(true); void live.join(r.mic); }} />;
  const Live = info.kind === "gd" ? Discussion : Interview;
  return <Live info={info} live={live} camera={camera} />;
}

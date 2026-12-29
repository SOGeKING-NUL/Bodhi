"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Button, ButtonLink, HoldKey, Skeleton, SkeletonBar } from "@/components/cabin/ui";
import { Frame } from "@/components/Frame";
import { AtDesk, Words } from "@/components/report/AtDesk";
import { morph } from "@/components/screen";
import { Check } from "@/components/session/Check";
import { Discussion } from "@/components/session/Discussion";
import { Interview } from "@/components/session/Interview";
import { useCall } from "@/components/session/useCall";
import type { Ready } from "@/components/session/useDevices";
import { getSession, type SessionInfo } from "@/lib/api";
import { personaOf, SPOKEN } from "@/lib/data";
import { count } from "@/lib/visits";

/** The one control of a discussion, to try before it counts. */
function TryKey() {
  const [holding, setHolding] = useState(false);
  return (
    <div className="k-hold">
      <div className="grid gap-1">
        <h2 className="k-name"><span className="c-fine">Hold the space bar to speak</span><span className="c-coarse">Hold the button to speak</span></h2>
        <p className="c-muted">Let go when you are done. If someone else is talking you cut them off, so choose your moment. When the moderator opens the floor, you have a few seconds to go first. Try it here.</p>
      </div>
      <HoldKey holding={holding} onHold={setHolding} />
    </div>
  );
}

/** What they are about to join, in one line. */
function about({ kind, title, started, setup: s }: SessionInfo) {
  const spoken = s.language ? `, ${SPOKEN[s.language]}` : "";
  if (kind === "gd") return `“${title}” ${s.minutes ? `${s.minutes} minutes` : "A discussion"}${spoken}, with three other candidates and a moderator.`;
  return `${title}, with ${personaOf(s.persona).name}${spoken}.${started ? " You carry on where you stopped." : s.quick == null ? "" : ` About ${s.quick ? 6 : 45} minutes.`}`;
}

/** The check first, then the room. */
function Session({ info }: { info: SessionInfo }) {
  const call = useCall(info);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [inside, setInside] = useState(false);
  useEffect(() => () => camera?.getTracks().forEach((t) => t.stop()), [camera]);

  const gd = info.kind === "gd";
  if (inside) return gd ? <Discussion info={info} call={call} camera={camera} /> : <Interview info={info} call={call} camera={camera} />;
  const enter = ({ mic, camera: stream }: Ready) => {
    call.join(mic); // inside the click, or the browser keeps the sound off
    if (!info.started) count("session_joined", { kind: info.kind });
    morph(() => { setCamera(stream); setInside(true); scrollTo(0, 0); });
  };
  return (
    <Frame>
      <Check title={info.started ? "Ready to carry on?" : "Quick check before you join"} about={about(info)} join={info.started ? "Rejoin" : gd ? "Join the discussion" : "Start the interview"} onJoin={enter}>
        {gd && <TryKey />}
      </Check>
    </Frame>
  );
}

const Waiting = () => (
  <div className="c-stage" role="status" aria-label="Loading">
    <div className="mx-auto grid max-w-[560px] gap-8 pt-8 sm:pt-12">
      <Skeleton loading skeleton={
        <div className="grid gap-8">
          <div className="grid gap-4"><SkeletonBar w="80%" h={40} /><SkeletonBar w="60%" h={16} /></div>
          <div className="c-panel grid gap-6 p-6"><SkeletonBar h={116} /><SkeletonBar w="70%" h={16} /><SkeletonBar h={56} /></div>
        </div>
      } />
    </div>
  </div>
);

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [info, setInfo] = useState<SessionInfo | null>(null);
  const [error, setError] = useState<{ text: string; /** It may work in a moment. */ passing?: boolean } | null>(null);
  const [round, setRound] = useState(0); // bumped to ask again

  useEffect(() => {
    getSession(id).then((s) => {
      if (s.status === "ended") router.replace(`/report/${id}`);
      else if (s.status === "expired") setError({ text: "It was left more than two hours ago, so it can't be resumed." });
      else setInfo(s);
    }, (e) => setError(e.status === 404 ? { text: "We can't find this session." } : { text: e.message, passing: true }));
  }, [id, router, round]);

  if (error) {
    return (
      <Frame>
        <AtDesk>
          <Words role="alert" title={error.passing ? "We couldn't open this session" : "You can't join this one"} text={error.text}>
            {error.passing && <Button onClick={() => { setError(null); setRound((n) => n + 1); }}>Try again</Button>}
            <ButtonLink href="/home" kind="secondary">Back to home</ButtonLink>
          </Words>
        </AtDesk>
      </Frame>
    );
  }
  return info ? <Session key={info.id} info={info} /> : <Frame><Waiting /></Frame>;
}

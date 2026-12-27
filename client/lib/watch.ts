/** Camera signals, judged entirely in the browser: no video ever leaves the machine.
 *  Only a short label is sent, and the candidate sees the counts in their report. */

import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const EVERY_MS = 1000;
// Seconds a condition must hold before it counts, so a glance at your notes does not.
const HOLD: Record<string, number> = { no_face: 4, multiple_faces: 3, looking_away: 6 };

/** Where the nose sits between two edges of the face: 0.5 is straight on. */
const ratio = (a: number, b: number, nose: number) => (Math.abs(b - a) < 1e-4 ? 0.5 : (nose - a) / (b - a));

function turnedAway(lm: NormalizedLandmark[]): boolean {
  const yaw = ratio(lm[234].x, lm[454].x, lm[1].x);
  const pitch = ratio(lm[10].y, lm[152].y, lm[1].y);
  return yaw < 0.3 || yaw > 0.7 || pitch < 0.28 || pitch > 0.76;
}

/** Starts watching and returns a function that stops it. */
export function watch(video: HTMLVideoElement | null, report: (kind: string) => void): () => void {
  let face: FaceLandmarker | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  let stopped = false;
  const held: Record<string, number> = {};

  const sustain = (kind: string, on: boolean) => {
    held[kind] = on ? (held[kind] ?? 0) + 1 : 0;
    if (held[kind] === HOLD[kind]) report(kind);
  };

  // A page that is being reloaded is hidden for a moment too, and is gone before this runs out.
  let away: ReturnType<typeof setTimeout> | undefined;
  const onVisibility = () => { clearTimeout(away); if (document.hidden) away = setTimeout(() => report("tab_hidden"), 1000); };
  document.addEventListener("visibilitychange", onVisibility);

  const look = () => {
    if (!face || !video || video.readyState < 2 || document.hidden) return;
    const faces = face.detectForVideo(video, performance.now()).faceLandmarks;
    sustain("no_face", faces.length === 0);
    sustain("multiple_faces", faces.length > 1);
    sustain("looking_away", faces.length === 1 && turnedAway(faces[0]));
  };

  if (video) {
    void (async () => {
      try {
        const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
        const made = await FaceLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(WASM), {
          baseOptions: { modelAssetPath: MODEL, delegate: "GPU" }, runningMode: "VIDEO", numFaces: 2,
        });
        if (stopped) return made.close();
        face = made;
        timer = setInterval(look, EVERY_MS);
      } catch (e) {
        console.warn("Camera checks are off:", e); // the interview does not depend on them
      }
    })();
  }

  return () => {
    stopped = true;
    clearInterval(timer);
    clearTimeout(away);
    document.removeEventListener("visibilitychange", onVisibility);
    face?.close();
  };
}

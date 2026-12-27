import { reel, type Ask } from "./filmReel";

const here = self as unknown as { postMessage: (message: unknown, move?: Transferable[]) => void; onmessage: ((e: MessageEvent<Ask>) => void) | null };
const ask = reel((answer, move) => here.postMessage(answer, move));
here.onmessage = (e) => ask(e.data);

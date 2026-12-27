/* Gets the pictures of the film: reads its files and opens the pictures in them, as they are asked for. It runs in a worker (filmWorker.ts), away from the page's
   own thread; where a worker cannot do it, on the page. */

export type Ask =
  /** `sizes`: how long each picture is, in order. `from`: the first picture in each of the files. */
  | { files: string[]; type: string; sizes: number[]; from: number[] }
  /** The pictures to open, soonest needed first. Takes the place of the last list. */
  | { want: number[] }
  /** Another film is wanted: no more of this one. */
  | { stop: true };
/** `arrived`: how many pictures are here, counted from the first. */
export type Answer = { picture: number; bitmap: ImageBitmap } | { arrived: number } | { failed: true };

export function reel(send: (answer: Answer, move?: Transferable[]) => void) {
  const parts: Uint8Array<ArrayBuffer>[] = [], starts: number[] = [], opening = new Set<number>(), over = new AbortController();
  // a phone with four cores has to scroll the page with them as well
  const atOnce = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) >> 1));
  let film: Extract<Ask, { files: unknown }> | undefined, queue: number[] = [];

  const open = () => {
    while (film && opening.size < atOnce && queue.length) {
      const n = queue.shift()!, part = parts[film.from.findLastIndex((first) => first <= n)];
      if (!part || opening.has(n)) continue;
      opening.add(n);
      createImageBitmap(new Blob([part.subarray(starts[n], starts[n] + film.sizes[n])], { type: film.type })).then((bitmap) => send({ picture: n, bitmap }, [bitmap]), () => send({ failed: true })).finally(() => { opening.delete(n); open(); });
    }
  };
  const load = async ({ files, sizes, from }: NonNullable<typeof film>) => {
    sizes.reduce((at, size, n) => { starts[n] = from.includes(n) ? 0 : at; return starts[n] + size; }, 0);
    for (const [i, file] of files.entries()) {
      const end = from[i + 1] ?? sizes.length;
      try {
        // (a file never changes under its name: the first picture is in the browser's cache already, and need not be asked about again)
        const answer = await fetch(file, { cache: "force-cache", priority: "low", signal: over.signal });
        if (!answer.ok || !answer.body) throw new Error(String(answer.status));
        const part = new Uint8Array(starts[end - 1] + sizes[end - 1]), body = answer.body.getReader();
        parts.push(part);
        // the pictures are in the order in which they are needed, so the film can play while its file is still coming
        for (let at = 0, n = from[i], told = 0; n < end; ) {
          const { done, value } = await body.read();
          if (done) throw new Error("cut short");
          part.set(value, at);
          at += value.length;
          const before = n;
          while (n < end && starts[n] + sizes[n] <= at) n++;
          if (n === end || (n > before && performance.now() - told > 100)) { told = performance.now(); send({ arrived: n }); }
        }
      } catch {
        if (i < 2) send({ failed: true }); // without the last file the film plays on, with one frame in four
        return;
      }
    }
  };
  return (ask: Ask) => {
    if ("stop" in ask) { queue = []; over.abort(); }
    else if ("want" in ask) { queue = ask.want; open(); }
    else void load((film = ask));
  };
}

/* Fetches the film's two files and opens the pictures in them. It runs in a worker (filmWorker.ts), away from the page's own thread;
   where a worker cannot do it, Film.tsx runs the same code on the page. */

export type Ask =
  /** Which files, how long each picture in them is, in order, and how many of the pictures are in the first file. No second file: a still. */
  | { files: [string, string?]; type: string; sizes: number[]; first: number }
  /** The pictures to open, soonest needed first. Takes the place of the last list. */
  | { want: number[] };
export type Answer = { picture: number; bitmap: ImageBitmap } | { arrived: number } | { failed: true };

const AT_ONCE = 3;

export function reel(send: (answer: Answer, move?: Transferable[]) => void) {
  const parts: Blob[] = [], starts: number[] = [], opening = new Set<number>();
  let film: Extract<Ask, { files: unknown }> | undefined, queue: number[] = [];

  const open = () => {
    while (film && opening.size < AT_ONCE && queue.length) {
      const n = queue.shift()!, part = parts[n < film.first ? 0 : 1];
      if (!part || opening.has(n)) continue;
      opening.add(n);
      createImageBitmap(part.slice(starts[n], starts[n] + film.sizes[n], film.type)).then((bitmap) => send({ picture: n, bitmap }, [bitmap]), () => send({ failed: true })).finally(() => { opening.delete(n); open(); });
    }
  };
  const load = async ({ files, sizes, first }: NonNullable<typeof film>) => {
    sizes.reduce((at, size, n) => { starts[n] = n === first ? 0 : at; return starts[n] + size; }, 0);
    for (const [i, file] of files.entries()) {
      if (!file) continue;
      try {
        const answer = await fetch(file);
        if (!answer.ok) throw new Error(String(answer.status));
        parts[i] = await answer.blob();
      } catch {
        if (!i) send({ failed: true }); // without the second file the film plays on, with one frame in four
        return;
      }
      send({ arrived: i ? sizes.length : first });
    }
  };
  return (ask: Ask) => {
    if ("want" in ask) { queue = ask.want; open(); }
    else void load((film = ask));
  };
}

/** The four views by name, as turns of the figure. Three-quarter shows the pallu's side. */
export const VIEWS = [["Front", 0], ["Three-quarter", -0.62], ["Side", -Math.PI / 2], ["Back", Math.PI]] as const;

/** What the page and the stage share about the turntable: where it is, how fast it is going, where it has been asked to stop,
    whether a hand is on it, and whether motion is to be kept still (reduced motion). */
export interface Spin { angle: number; speed: number; to: number | null; held: boolean; still: boolean; wake: () => void }
export const newSpin = (): Spin => ({ angle: -0.35, speed: 0, to: null, held: false, still: false, wake: () => {} });

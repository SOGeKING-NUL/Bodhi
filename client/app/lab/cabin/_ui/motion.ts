/** The house spring: a little overshoot, the weight of a wooden toy. Pass it as a motion `transition`. */
export const SETTLE = { type: "spring", stiffness: 260, damping: 20 } as const;
/** The same weight with no overshoot, for catching up with a hand or a key. */
export const CATCH = { type: "spring", visualDuration: 0.16, bounce: 0 } as const;

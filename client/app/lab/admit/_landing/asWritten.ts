/** The name as it is written by hand and greeted by: "NIKHIL RAO" and "nikhil rao" both sign as Nikhil Rao. */
export const asWritten = (typed: string) => typed.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");

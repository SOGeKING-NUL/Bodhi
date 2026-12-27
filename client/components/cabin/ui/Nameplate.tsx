/** The desk plate that goes with every figure. `lit` marks the one who has the attention. */
export function Nameplate({ name, lit, className }: { name: string; lit?: boolean; className?: string }) {
  return <span className={`c-plate ${className ?? ""}`} data-lit={lit ? "" : undefined}>{name}</span>;
}

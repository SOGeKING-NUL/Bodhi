import Link from "next/link";
import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { UserButton } from "@clerk/nextjs";
import { AUTH_ON } from "@/lib/api";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

const BUTTON = {
  primary: "bg-bodhi-clay-strong text-white hover:bg-[#964222] active:bg-[#833a1d]",
  quiet: "border border-bodhi-line bg-bodhi-surface text-bodhi-ink hover:border-bodhi-muted/50 hover:bg-bodhi-sunk/60",
  plain: "text-bodhi-muted hover:text-bodhi-ink hover:bg-bodhi-sunk",
};
export const buttonClass = (kind: keyof typeof BUTTON = "primary", extra = "") =>
  cx("inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 pt-1 text-base font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50", BUTTON[kind], extra);

export function Button({ kind = "primary", busy, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof BUTTON; busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={busy || rest.disabled} aria-busy={busy} className={buttonClass(kind, className)}>
      {children}
    </button>
  );
}

export function Logo({ href = "/home" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-full font-serif text-2xl leading-none">
      <span className="orb size-5" style={{ "--a": "#D97757", "--b": "#F2C4A8" } as React.CSSProperties} aria-hidden />
      Bodhi
    </Link>
  );
}

/** Every signed-in page except the live room. */
export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx("mx-auto w-full px-5 pb-20 sm:px-8", wide ? "max-w-5xl" : "max-w-3xl")}>
      <header className="flex h-18 items-center justify-between">
        <Logo />
        {AUTH_ON && <UserButton />}
      </header>
      <main>{children}</main>
    </div>
  );
}

export function PersonOrb({ hue, className, speaking }: { hue: readonly [string, string]; className?: string; speaking?: boolean }) {
  return <span aria-hidden className={cx("orb block shrink-0", speaking && "is-speaking", className)} style={{ "--a": hue[0], "--b": hue[1] } as React.CSSProperties} />;
}

export const inputClass =
  "w-full min-h-12 rounded-xl border border-bodhi-line bg-bodhi-surface px-4 pt-1 text-base text-bodhi-ink placeholder:text-bodhi-muted transition-colors hover:border-bodhi-muted/50 focus:border-bodhi-clay-strong focus:outline-none focus:ring-2 focus:ring-bodhi-clay/30";

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label} {hint && <span className="font-normal text-bodhi-muted">{hint}</span>}
      </label>
      {children(id)}
    </div>
  );
}

/** Radio buttons drawn as one control: arrow keys and screen readers work as they should. */
export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input type="radio" name={name} className="peer sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="inline-flex min-h-11 items-center rounded-full border border-bodhi-line bg-bodhi-surface px-4 pt-1 transition-colors peer-checked:border-bodhi-clay-strong peer-checked:bg-bodhi-clay-soft peer-checked:font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-bodhi-clay-strong hover:border-bodhi-muted/50">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl bg-bodhi-clay-soft px-4 py-3 text-[#7a3015]">{children}</p>;
}

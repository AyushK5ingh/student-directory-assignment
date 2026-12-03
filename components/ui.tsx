import type { ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function ResearcherBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span
      title="Completed a Buildemics research programme"
      className={cx(
        "inline-flex items-center gap-1 rounded-full bg-spark font-semibold text-white",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
      )}
    >
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"}>
        <path
          fillRule="evenodd"
          d="M10 1.5l2.2 1.6 2.7-.2.9 2.6 2.3 1.4-.8 2.6.8 2.6-2.3 1.4-.9 2.6-2.7-.2L10 18.5l-2.2-1.6-2.7.2-.9-2.6-2.3-1.4.8-2.6-.8-2.6 2.3-1.4.9-2.6 2.7.2L10 1.5zm3.7 6.2a.75.75 0 00-1.1-1l-3.6 4-1.6-1.6a.75.75 0 10-1.1 1.1l2.2 2.2a.75.75 0 001.1 0l4.1-4.7z"
          clipRule="evenodd"
        />
      </svg>
      Buildemics Researcher
    </span>
  );
}

export function SampleTag() {
  return (
    <span className="inline-flex items-center rounded-full border border-ink/15 px-2 py-0.5 text-[11px] font-medium text-ink/60">
      Sample profile
    </span>
  );
}

const AVATAR_TONES = [
  "from-lilac to-spark",
  "from-spark to-deep",
  "from-lilac to-deep",
  "from-[#7c5cf0] to-deep",
];

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]!.toUpperCase())
      .join("") || "?";
  const tone = AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  return (
    <div
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className={cx("flex shrink-0 items-center justify-center rounded-full bg-linear-to-br font-semibold text-white", tone)}
    >
      {initials}
    </div>
  );
}

export function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "lav" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "lav" ? "bg-lavender text-deep" : "bg-chalk text-ink/80",
      )}
    >
      {children}
    </span>
  );
}

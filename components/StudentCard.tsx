import Link from "next/link";
import type { PublicProfile } from "@/lib/profile/public";
import { Avatar, Chip, ResearcherBadge, SampleTag, cx } from "./ui";

export function StudentCard({ p }: { p: PublicProfile }) {
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school].filter(Boolean).join(" · ");
  const highlight = p.research[0]?.title ?? p.projects[0]?.title;
  return (
    <article
      className={cx(
        "group relative flex h-full flex-col rounded-2xl border p-5 transition duration-200",
        "hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-12px_rgba(92,31,208,0.35)] focus-within:ring-2 focus-within:ring-spark",
        p.isResearcher ? "border-lilac/60 bg-lavender" : "border-ink/10 bg-white",
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={p.name} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-ink">
            <Link href={`/students/${p.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl">
              {p.name}
            </Link>
          </h2>
          {meta && <p className="truncate text-sm text-ink/60">{meta}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {p.isResearcher && <ResearcherBadge />}
        {p.isSample && <SampleTag />}
      </div>
      {p.headline && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink/85">{p.headline}</p>}
      {highlight && (
        <p className="mt-3 line-clamp-1 text-xs text-ink/60">
          <span className="font-semibold text-spark">{p.research[0] ? "Research" : "Project"}:</span> {highlight}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {p.skills.slice(0, 4).map((s) => (
          <Chip key={s} tone={p.isResearcher ? "plain" : "lav"}>
            {s}
          </Chip>
        ))}
        {p.skills.length > 4 && <Chip>+{p.skills.length - 4}</Chip>}
      </div>
    </article>
  );
}

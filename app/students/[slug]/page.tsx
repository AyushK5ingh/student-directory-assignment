import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublicProfile } from "@/lib/profile/public";
import { describe, profileJsonLd } from "@/lib/profile/render";
import { profileUrl, SITE_NAME } from "@/lib/site";
import { Avatar, Chip, ResearcherBadge, SampleTag } from "@/components/ui";
import { ShareButton } from "@/components/ShareButton";

// ISR: pages are cached for crawlers, and revalidated on demand on every edit / consent change.
export const revalidate = 3600;

const load = cache((slug: string) => getPublicProfile(slug));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) return { title: "Profile not found", robots: { index: false, follow: false } };
  const description = describe(p);
  return {
    title: `${p.name}${p.headline ? ` — ${p.headline}` : ""}`,
    description,
    alternates: {
      canonical: profileUrl(p.slug),
      types: { "text/markdown": `/students/${p.slug}.md` },
    },
    openGraph: { type: "profile", title: p.name, description, url: profileUrl(p.slug), siteName: SITE_NAME },
    twitter: { card: "summary_large_image", title: p.name, description },
  };
}

export default async function ProfilePage({ params }: Props) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) notFound();

  const jsonLd = JSON.stringify(profileJsonLd(p)).replace(/</g, "\\u003c");
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school, p.city].filter(Boolean);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-10 pt-6 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <Link href="/" className="font-medium text-spark hover:text-deep">← All students</Link>
      </nav>

      <article className="overflow-hidden rounded-3xl border border-ink/10 bg-white">
        <div className="h-24 bg-linear-to-r from-lilac via-spark to-deep sm:h-32" aria-hidden />
        <div className="px-5 pb-8 sm:px-10">
          <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
            <div className="rounded-full border-4 border-white bg-white">
              <Avatar name={p.name} size={88} />
            </div>
            <ShareButton url={profileUrl(p.slug)} title={`${p.name} — ${SITE_NAME}`} />
          </div>

          <header className="mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{p.name}</h1>
              {p.isResearcher && <ResearcherBadge size="md" />}
              {p.isSample && <SampleTag />}
            </div>
            {p.headline && <p className="mt-2 text-lg text-ink/80">{p.headline}</p>}
            {meta.length > 0 && <p className="mt-2 text-sm text-ink/60">{meta.join(" · ")}</p>}
            {p.email && (
              <p className="mt-1 text-sm">
                <a className="text-spark hover:text-deep" href={`mailto:${p.email}`}>{p.email}</a>
              </p>
            )}
          </header>

          {p.isSample && (
            <p className="mt-4 rounded-xl bg-chalk px-4 py-3 text-sm text-ink/70">
              This is a sample profile created to demonstrate the directory. It does not describe a real student.
            </p>
          )}

          {p.bio && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-spark">About</h2>
              <p className="mt-2 leading-relaxed text-ink/85">{p.bio}</p>
            </section>
          )}

          {p.research.length > 0 && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-spark">Research</h2>
              <ul className="mt-3 space-y-3">
                {p.research.map((r, i) => (
                  <li key={i} className="rounded-2xl bg-lavender p-4 sm:p-5">
                    <h3 className="font-semibold text-ink">
                      {r.url ? <a href={r.url} rel="nofollow noopener" target="_blank" className="hover:text-spark">{r.title} ↗</a> : r.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/80">{r.summary}</p>
                    {(r.mentor || r.year) && (
                      <p className="mt-2 text-xs text-ink/60">{[r.mentor && `Mentor: ${r.mentor}`, r.year].filter(Boolean).join(" · ")}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.projects.length > 0 && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-spark">Projects</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {p.projects.map((r, i) => (
                  <li key={i} className="rounded-2xl border border-ink/10 p-4">
                    <h3 className="font-semibold text-ink">
                      {r.url ? <a href={r.url} rel="nofollow noopener" target="_blank" className="hover:text-spark">{r.title} ↗</a> : r.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/80">{r.summary}</p>
                    {r.tech.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {r.tech.map((t) => <Chip key={t}>{t}</Chip>)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(p.skills.length > 0 || p.subjects.length > 0) && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-spark">Skills & subjects</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.subjects.map((s) => (
                  <Link key={`s-${s}`} href={`/?subject=${encodeURIComponent(s.toLowerCase())}`}><Chip tone="lav">{s}</Chip></Link>
                ))}
                {p.skills.map((s) => (
                  <Link key={`k-${s}`} href={`/?skill=${encodeURIComponent(s.toLowerCase())}`}><Chip>{s}</Chip></Link>
                ))}
              </div>
            </section>
          )}

          {p.links.length > 0 && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-spark">Links</h2>
              <ul className="mt-2 space-y-1">
                {p.links.map((l, i) => (
                  <li key={i}>
                    <a href={l.url} rel="nofollow noopener me" target="_blank" className="text-sm font-medium text-spark hover:text-deep">
                      {l.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <footer className="mt-10 border-t border-ink/5 pt-4 text-xs text-ink/50">
            Profile on the {SITE_NAME} · Last updated{" "}
            <time dateTime={p.updatedAt.toISOString()}>{p.updatedAt.toISOString().slice(0, 10)}</time> ·{" "}
            <a href={`/students/${p.slug}.md`} className="hover:text-spark">Markdown version</a>
          </footer>
        </div>
      </article>
    </main>
  );
}

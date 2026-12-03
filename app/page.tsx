import Link from "next/link";
import { Suspense } from "react";
import { getFacetOptions, searchDirectory, type DirectoryFilters } from "@/lib/profile/public";
import { directoryJsonLd } from "@/lib/profile/render";
import { StudentCard } from "@/components/StudentCard";
import { Filters } from "@/components/Filters";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 200) || undefined;

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const grade = Number(one(sp.grade));
  const filters: DirectoryFilters = {
    q: one(sp.q),
    skill: one(sp.skill),
    subject: one(sp.subject),
    grade: Number.isInteger(grade) && grade >= 1 && grade <= 12 ? grade : undefined,
    project: one(sp.project),
    researchers: one(sp.researchers) === "1",
  };
  const [{ profiles, mode }, facets] = await Promise.all([searchDirectory(filters), getFacetOptions()]);
  const filtered = Object.values(filters).some(Boolean);
  const researcherCount = profiles.filter((p) => p.isResearcher).length;

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(directoryJsonLd(profiles)).replace(/</g, "\\u003c") }}
      />
      <section className="border-b border-ink/5 bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
          <p className="text-sm font-semibold uppercase tracking-wider text-spark">Buildemics Student Directory</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
            School students doing{" "}
            <span className="bg-linear-to-r from-lilac to-deep bg-clip-text text-transparent">real research</span>.
          </h1>
          <p className="mt-3 max-w-2xl text-base text-ink/70 sm:text-lg">
            Browse the research, projects and skills of students mentored by PhD researchers. Search by topic, skill,
            subject or grade.
          </p>
          <div className="mt-6">
            <Suspense>
              <Filters skills={facets.skills} subjects={facets.subjects} grades={facets.grades} />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6" aria-label="Students">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 text-sm text-ink/60">
          <p>
            <span className="font-semibold text-ink">{profiles.length}</span> student{profiles.length === 1 ? "" : "s"}
            {filtered ? " match" : ""}
            {researcherCount > 0 && !filters.q && <> · Buildemics Researchers shown first</>}
          </p>
          {filters.q && (
            <p>{mode === "semantic" ? "Ranked by meaning (semantic search)" : "Ranked by keyword match"}</p>
          )}
        </div>
        {profiles.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink/15 bg-white p-10 text-center">
            <p className="font-semibold text-ink">No students match those filters yet.</p>
            <p className="mt-1 text-sm text-ink/60">Try a broader search, or clear the filters.</p>
            <Link href="/" className="mt-4 inline-block text-sm font-semibold text-spark">Clear filters</Link>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((p) => (
              <li key={p.slug}>
                <StudentCard p={p} />
              </li>
            ))}
          </ul>
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-3xl bg-linear-to-r from-spark to-deep p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-lg font-semibold">Are you a Buildemics student?</p>
            <p className="text-sm text-white/80">Upload your resume and our AI builds your profile card in seconds. You stay in control of what&apos;s public.</p>
          </div>
          <Link href="/signup" className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-spark hover:bg-lavender">
            Create your profile
          </Link>
        </div>
      </section>
    </main>
  );
}

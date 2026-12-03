import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminUnpublish, setResearcher } from "@/lib/actions/admin";
import { ResearcherBadge, SampleTag } from "@/components/ui";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const profiles = await db.profile.findMany({
    orderBy: [{ isResearcher: "desc" }, { updatedAt: "desc" }],
    include: { user: { select: { email: true } } },
  });
  return (
    <main className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">Admin: featured students</h1>
      <p className="mt-1 text-sm text-ink/60">
        Mark students who completed a Buildemics research programme. They get the “Buildemics Researcher” badge and are listed first.
      </p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink/10 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-chalk text-xs uppercase tracking-wider text-ink/60">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Researcher</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => {
              const isPublic = p.status === "PUBLISHED" && p.consentPublic;
              return (
                <tr key={p.id} className="border-t border-ink/5">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2 font-medium text-ink">
                      {isPublic ? <Link href={`/students/${p.slug}`} className="hover:text-spark">{p.name || "(no name)"}</Link> : p.name || "(no name)"}
                      {p.isResearcher && <ResearcherBadge />}
                      {p.isSample && <SampleTag />}
                    </div>
                    <div className="text-xs text-ink/50">{p.user?.email ?? "seed data"}</div>
                  </td>
                  <td className="px-4 py-3 text-ink/70">
                    {isPublic ? "Public" : p.status === "PUBLISHED" ? "Hidden (no consent)" : "Draft"}
                  </td>
                  <td className="px-4 py-3">
                    <form action={setResearcher.bind(null, p.id, !p.isResearcher)}>
                      <button className={p.isResearcher ? "rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-semibold" : "rounded-lg bg-spark px-3 py-1.5 text-xs font-semibold text-white"}>
                        {p.isResearcher ? "Remove badge" : "Mark as Researcher"}
                      </button>
                    </form>
                  </td>
                  <td className="px-4 py-3">
                    {p.status === "PUBLISHED" && (
                      <form action={adminUnpublish.bind(null, p.id)}>
                        <button className="text-xs text-red-600 hover:underline">Unpublish</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}

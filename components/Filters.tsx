"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cx } from "./ui";

type Opt = { value: string; label: string };

export function Filters({ skills, subjects, grades }: { skills: Opt[]; subjects: Opt[]; grades: number[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [project, setProject] = useState(params.get("project") ?? "");

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  // debounce text inputs into the URL (URL = source of truth → shareable, server-rendered results)
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) update({ q: q.trim() || null });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("project") ?? "") !== project) update({ project: project.trim() || null });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  const sel =
    "h-10 w-full rounded-xl border border-ink/10 bg-white px-3 text-sm text-ink focus:border-spark focus:outline-none focus:ring-2 focus:ring-spark/20";
  const active = ["skill", "subject", "grade", "project", "researchers", "q"].some((k) => params.get(k));

  return (
    <div className="space-y-3">
      <div className="relative">
        <svg className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/40" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.45 4.39l3.08 3.08a.75.75 0 11-1.06 1.06l-3.08-3.08A7 7 0 012 9z" clipRule="evenodd" />
        </svg>
        <input
          aria-label="Search students"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder='Try "students who did climate research" or "robotics"'
          className="h-14 w-full rounded-2xl border border-ink/10 bg-white pl-12 pr-24 text-base text-ink shadow-sm placeholder:text-ink/40 focus:border-spark focus:outline-none focus:ring-4 focus:ring-spark/15"
        />
        <span className={cx("absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ink/40 transition", pending ? "opacity-100" : "opacity-0")}>
          Searching…
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_1fr_0.7fr_1.2fr_auto]">
        <select aria-label="Filter by skill" className={sel} value={params.get("skill") ?? ""} onChange={(e) => update({ skill: e.target.value || null })}>
          <option value="">All skills</option>
          {skills.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <select aria-label="Filter by subject" className={sel} value={params.get("subject") ?? ""} onChange={(e) => update({ subject: e.target.value || null })}>
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <select aria-label="Filter by grade" className={sel} value={params.get("grade") ?? ""} onChange={(e) => update({ grade: e.target.value || null })}>
          <option value="">Any grade</option>
          {grades.map((g) => (
            <option key={g} value={g}>Grade {g}</option>
          ))}
        </select>
        <input aria-label="Filter by project" className={sel} placeholder="Project keyword" value={project} onChange={(e) => setProject(e.target.value)} />
        <label className="col-span-2 flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-ink/10 bg-white px-3 text-sm text-ink md:col-span-1">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[#5C1FD0]"
            checked={params.get("researchers") === "1"}
            onChange={(e) => update({ researchers: e.target.checked ? "1" : null })}
          />
          Researchers only
        </label>
      </div>
      {active && (
        <button
          onClick={() => {
            setQ("");
            setProject("");
            start(() => router.replace(pathname, { scroll: false }));
          }}
          className="text-sm font-medium text-spark hover:text-deep"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}

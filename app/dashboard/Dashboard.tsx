"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { upload } from "@vercel/blob/client";
import {
  deleteMyProfile,
  generateWithAI,
  publishProfile,
  saveInputs,
  saveProfile,
  setConsent,
  unpublishProfile,
  type ActionResult,
} from "@/lib/actions/profile";
import type { EditableProfile, Privacy, ProjectFileT, ProjectInputT } from "@/lib/profile/schema";
import { Avatar, Chip, ResearcherBadge, cx } from "@/components/ui";

export type DashboardData = {
  formKey: string;
  userId: string;
  version: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  consentPublic: boolean;
  isResearcher: boolean;
  resumeBlobUrl: string | null;
  resumeFileName: string | null;
  projectInputs: ProjectInputT[];
  projectFiles: ProjectFileT[];
  missingFields: string[];
  hasAiDraft: boolean;
  privacy: Privacy;
  profile: EditableProfile;
};

const input =
  "mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:border-spark focus:outline-none focus:ring-2 focus:ring-spark/20";
const btnPrimary = "rounded-xl bg-spark px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-50";
const btnGhost = "rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-spark hover:text-spark disabled:opacity-50";

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-7">
      <h2 className="flex items-center gap-3 text-lg font-semibold text-ink">
        <span className={cx("flex h-7 w-7 items-center justify-center rounded-full text-sm", done ? "bg-spark text-white" : "bg-lavender text-spark")}>
          {done ? "✓" : n}
        </span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Toast({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return (
    <p
      role="status"
      className={cx("rounded-xl px-4 py-3 text-sm", result.ok ? "bg-lavender text-deep" : "bg-red-50 text-red-700")}
    >
      {result.ok ? result.message : result.error}
    </p>
  );
}

export function Dashboard({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);

  const run = (label: string, fn: () => Promise<ActionResult>) => {
    setBusy(label);
    setResult(null);
    start(async () => {
      const r = await fn();
      setResult(r);
      setBusy(null);
      router.refresh();
    });
  };

  /* ---------- step 1: consent ---------- */
  const [consent, setConsentState] = useState(data.consentPublic);

  /* ---------- step 2: inputs ---------- */
  const [resume, setResume] = useState<{ url: string; name: string } | null>(
    data.resumeBlobUrl ? { url: data.resumeBlobUrl, name: data.resumeFileName ?? "resume.pdf" } : null,
  );
  const [projectInputs, setProjectInputs] = useState<ProjectInputT[]>(
    data.projectInputs.length ? data.projectInputs : [{ title: "", url: "", description: "" }],
  );
  const [files, setFiles] = useState<ProjectFileT[]>(data.projectFiles);
  const [uploading, setUploading] = useState<string | null>(null);
  const resumeRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);

  async function uploadFile(file: File) {
    if (file.size > 10 * 1024 * 1024) throw new Error("Files must be under 10 MB.");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const blob = await upload(`uploads/${data.userId}/${safeName}`, file, {
      access: "public",
      handleUploadUrl: "/api/blob/upload",
      contentType: file.type,
    });
    return blob.url;
  }

  const inputsPayload = () => ({
    resumeBlobUrl: resume?.url ?? null,
    resumeFileName: resume?.name ?? null,
    projectInputs: projectInputs.filter((p) => p.title || p.url || p.description),
    projectFiles: files,
  });
  const hasInputs = !!resume || files.length > 0 || projectInputs.some((p) => p.title || p.url || p.description);

  /* ---------- step 3: editable profile ---------- */
  const [form, setForm] = useState<EditableProfile>(data.profile);
  const [privacy, setPrivacy] = useState<Privacy>(data.privacy);
  // When the saved profile changes on the server (e.g. AI generation), reset the form to it.
  // Consent toggles / upload saves don't change formKey, so unsaved edits survive those.
  const [seenKey, setSeenKey] = useState(data.formKey);
  if (seenKey !== data.formKey) {
    setSeenKey(data.formKey);
    setForm(data.profile);
    setPrivacy(data.privacy);
  }
  const set = <K extends keyof EditableProfile>(k: K, v: EditableProfile[K]) => setForm((f) => ({ ...f, [k]: v }));
  const hasProfile = !!(form.name || form.headline || form.skills.length || form.projects.length);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-xl shadow-lg sm:inset-x-auto sm:left-1/2 sm:w-[36rem] sm:-translate-x-1/2">
          <Toast result={result} />
        </div>

        {/* STEP 1 — CONSENT */}
        <Step n={1} title="Consent" done={consent}>
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-lavender p-4">
            <span>
              <span className="block font-semibold text-ink">Show my profile in the Buildemics public directory.</span>
              <span className="mt-1 block text-sm text-ink/70">
                When on and published, anyone can see your name, headline, skills, research and projects. School, grade, city
                and email follow your privacy settings below. You can turn this off at any time and your profile disappears
                from the directory, search engines&apos; sitemap and AI indexes immediately.
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={consent}
              aria-label="Show my profile in the Buildemics public directory"
              disabled={pending}
              onClick={() => {
                const next = !consent;
                setConsentState(next);
                run("consent", () => setConsent(next));
              }}
              className={cx("relative mt-1 h-7 w-12 shrink-0 rounded-full transition", consent ? "bg-spark" : "bg-ink/20")}
            >
              <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", consent ? "left-6" : "left-1")} />
            </button>
          </label>
          <p className="mt-3 text-sm text-ink/60">
            Status:{" "}
            {data.status === "PUBLISHED" && data.consentPublic ? (
              <>
                <span className="font-semibold text-spark">Public</span> ·{" "}
                <Link className="font-medium text-spark underline" href={`/students/${data.slug}`}>
                  view your public page
                </Link>
              </>
            ) : data.status === "PUBLISHED" ? (
              <span className="font-semibold text-ink">Hidden (consent is off)</span>
            ) : (
              <span className="font-semibold text-ink">Draft, not public</span>
            )}
          </p>
        </Step>

        {/* STEP 2 — UPLOAD */}
        <Step n={2} title="Upload your resume and projects" done={hasInputs && data.hasAiDraft}>
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-ink">Resume (PDF)</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  ref={resumeRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploading("resume");
                    try {
                      setResume({ url: await uploadFile(f), name: f.name });
                    } catch (err) {
                      setResult({ ok: false, error: (err as Error).message || "Upload failed" });
                    } finally {
                      setUploading(null);
                      e.target.value = "";
                    }
                  }}
                />
                <button type="button" className={btnGhost} disabled={!!uploading} onClick={() => resumeRef.current?.click()}>
                  {uploading === "resume" ? "Uploading…" : resume ? "Replace PDF" : "Upload PDF"}
                </button>
                {resume && (
                  <span className="flex items-center gap-2 text-sm text-ink/70">
                    📄 {resume.name}
                    <button type="button" className="text-xs text-red-600" onClick={() => setResume(null)}>Remove</button>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-ink/50">Your resume file is never shown publicly. Only the profile you approve is.</p>
            </div>

            <div>
              <p className="text-sm font-semibold text-ink">Projects (links or short descriptions)</p>
              <div className="mt-2 space-y-3">
                {projectInputs.map((p, i) => (
                  <div key={i} className="grid gap-2 rounded-2xl border border-ink/10 p-3 sm:grid-cols-2">
                    <input className={input} placeholder="Project title" value={p.title} onChange={(e) => setProjectInputs((a) => a.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                    <input className={input} placeholder="Link (GitHub, paper, demo…)" value={p.url} onChange={(e) => setProjectInputs((a) => a.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
                    <textarea className={cx(input, "sm:col-span-2")} rows={2} placeholder="What did you do and what came out of it?" value={p.description} onChange={(e) => setProjectInputs((a) => a.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                    {projectInputs.length > 1 && (
                      <button type="button" className="justify-self-start text-xs text-red-600" onClick={() => setProjectInputs((a) => a.filter((_, j) => j !== i))}>Remove project</button>
                    )}
                  </div>
                ))}
                {projectInputs.length < 10 && (
                  <button type="button" className="text-sm font-semibold text-spark" onClick={() => setProjectInputs((a) => [...a, { title: "", url: "", description: "" }])}>
                    + Add another project
                  </button>
                )}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-ink">Project files (optional: PDF, PNG, JPG, up to 5)</p>
              <input
                ref={filesRef}
                type="file"
                multiple
                accept="application/pdf,image/png,image/jpeg"
                className="hidden"
                onChange={async (e) => {
                  const list = [...(e.target.files ?? [])].slice(0, 5 - files.length);
                  setUploading("files");
                  try {
                    const added: ProjectFileT[] = [];
                    for (const f of list) added.push({ url: await uploadFile(f), name: f.name, contentType: f.type });
                    setFiles((cur) => [...cur, ...added]);
                  } catch (err) {
                    setResult({ ok: false, error: (err as Error).message || "Upload failed" });
                  } finally {
                    setUploading(null);
                    e.target.value = "";
                  }
                }}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {files.map((f) => (
                  <span key={f.url} className="flex items-center gap-2 rounded-full bg-chalk px-3 py-1 text-xs text-ink/80">
                    {f.name}
                    <button type="button" className="text-red-600" onClick={() => setFiles((a) => a.filter((x) => x.url !== f.url))} aria-label={`Remove ${f.name}`}>×</button>
                  </span>
                ))}
                {files.length < 5 && (
                  <button type="button" className={btnGhost} disabled={!!uploading} onClick={() => filesRef.current?.click()}>
                    {uploading === "files" ? "Uploading…" : "Add files"}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-ink/5 pt-4">
              <button
                type="button"
                className={btnPrimary}
                disabled={pending || !!uploading || !hasInputs}
                onClick={() =>
                  run("generate", async () => {
                    const s = await saveInputs(inputsPayload());
                    if (!s.ok) return s;
                    return generateWithAI(data.hasAiDraft ? "fill" : "replace");
                  })
                }
              >
                {busy === "generate" ? "✨ Reading your files… (up to ~30 s)" : data.hasAiDraft ? "✨ Update with AI (fills empty fields)" : "✨ Generate my profile with AI"}
              </button>
              {data.hasAiDraft && (
                <button
                  type="button"
                  className={btnGhost}
                  disabled={pending || !!uploading}
                  onClick={() => {
                    if (!confirm("Replace everything in your profile with a fresh AI version? Your manual edits will be lost.")) return;
                    run("generate", async () => {
                      const s = await saveInputs(inputsPayload());
                      if (!s.ok) return s;
                      return generateWithAI("replace");
                    });
                  }}
                >
                  Regenerate all
                </button>
              )}
              <button type="button" className="text-sm font-medium text-ink/60 hover:text-spark" disabled={pending} onClick={() => run("inputs", () => saveInputs(inputsPayload()))}>
                Save uploads only
              </button>
            </div>
          </div>
        </Step>

        {/* STEP 3 — REVIEW & PUBLISH */}
        <Step n={3} title="Review, edit and publish" done={data.status === "PUBLISHED" && data.consentPublic}>
          {data.missingFields.length > 0 && (
            <div className="mb-5 rounded-2xl border border-lilac/60 bg-lavender p-4 text-sm text-ink">
              <p className="font-semibold">The AI couldn&apos;t find everything. Please check or fill in:</p>
              <ul className="mt-1 list-inside list-disc text-ink/80">
                {data.missingFields.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </div>
          )}
          {!hasProfile && !data.hasAiDraft && (
            <p className="mb-5 rounded-2xl bg-chalk p-4 text-sm text-ink/70">
              Generate your profile with AI in step 2, or fill it in by hand below.
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-ink">Full name
              <input className={input} value={form.name} onChange={(e) => set("name", e.target.value)} />
            </label>
            <label className="text-sm font-medium text-ink">Grade
              <select className={input} value={form.grade ?? ""} onChange={(e) => set("grade", e.target.value ? Number(e.target.value) : null)}>
                <option value="">Not set</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => <option key={g} value={g}>Grade {g}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-ink sm:col-span-2">Headline
              <input className={input} maxLength={140} value={form.headline ?? ""} onChange={(e) => set("headline", e.target.value)} placeholder="e.g. Grade 11 student researching microplastics in urban lakes" />
            </label>
            <label className="text-sm font-medium text-ink sm:col-span-2">About
              <textarea className={input} rows={3} maxLength={1200} value={form.bio ?? ""} onChange={(e) => set("bio", e.target.value)} />
            </label>
            <label className="text-sm font-medium text-ink">School
              <input className={input} value={form.school ?? ""} onChange={(e) => set("school", e.target.value)} />
            </label>
            <label className="text-sm font-medium text-ink">City
              <input className={input} value={form.city ?? ""} onChange={(e) => set("city", e.target.value)} />
            </label>
            <label className="text-sm font-medium text-ink sm:col-span-2">Contact email (optional)
              <input className={input} type="email" value={form.contactEmail ?? ""} onChange={(e) => set("contactEmail", e.target.value)} />
            </label>
            <TagInput label="Subjects" values={form.subjects} onChange={(v) => set("subjects", v)} placeholder="Biology, Economics…" />
            <TagInput label="Skills" values={form.skills} onChange={(v) => set("skills", v)} placeholder="Python, Data analysis…" />
          </div>

          <ListEditor
            title="Research"
            items={form.research}
            onChange={(v) => set("research", v)}
            empty={{ title: "", summary: "", mentor: null, year: null, url: null }}
            render={(r, upd) => (
              <>
                <input className={input} placeholder="Research title" value={r.title} onChange={(e) => upd({ ...r, title: e.target.value })} />
                <textarea className={input} rows={2} placeholder="Summary" value={r.summary} onChange={(e) => upd({ ...r, summary: e.target.value })} />
                <div className="grid gap-2 sm:grid-cols-3">
                  <input className={input} placeholder="Mentor (optional)" value={r.mentor ?? ""} onChange={(e) => upd({ ...r, mentor: e.target.value || null })} />
                  <input className={input} placeholder="Year" inputMode="numeric" value={r.year ?? ""} onChange={(e) => upd({ ...r, year: /^\d{4}$/.test(e.target.value) ? Number(e.target.value) : null })} />
                  <input className={input} placeholder="Link" value={r.url ?? ""} onChange={(e) => upd({ ...r, url: e.target.value || null })} />
                </div>
              </>
            )}
          />
          <ListEditor
            title="Projects"
            items={form.projects}
            onChange={(v) => set("projects", v)}
            empty={{ title: "", summary: "", tech: [], url: null }}
            render={(r, upd) => (
              <>
                <input className={input} placeholder="Project title" value={r.title} onChange={(e) => upd({ ...r, title: e.target.value })} />
                <textarea className={input} rows={2} placeholder="Summary" value={r.summary} onChange={(e) => upd({ ...r, summary: e.target.value })} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className={input} placeholder="Tools (comma separated)" defaultValue={r.tech.join(", ")} onBlur={(e) => upd({ ...r, tech: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                  <input className={input} placeholder="Link" value={r.url ?? ""} onChange={(e) => upd({ ...r, url: e.target.value || null })} />
                </div>
              </>
            )}
          />
          <ListEditor
            title="Links"
            items={form.links}
            onChange={(v) => set("links", v)}
            empty={{ label: "", url: "" }}
            render={(l, upd) => (
              <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
                <input className={input} placeholder="Label (GitHub, LinkedIn…)" value={l.label} onChange={(e) => upd({ ...l, label: e.target.value })} />
                <input className={input} placeholder="https://…" value={l.url} onChange={(e) => upd({ ...l, url: e.target.value })} />
              </div>
            )}
          />

          <fieldset className="mt-6 rounded-2xl bg-chalk p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Privacy: what&apos;s shown publicly</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["showSchool", "Show my school name"],
                  ["showGrade", "Show my grade"],
                  ["showCity", "Show my city"],
                  ["showEmail", "Show my contact email"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" className="h-4 w-4 accent-[#5C1FD0]" checked={privacy[k]} onChange={(e) => setPrivacy((p) => ({ ...p, [k]: e.target.checked }))} />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink/50">Hidden fields are removed from your page, search results, structured data and AI indexes.</p>
          </fieldset>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-ink/5 pt-5">
            <button type="button" className={btnPrimary} disabled={pending || !consent} onClick={() => run("publish", () => publishProfile(form, privacy))}>
              {busy === "publish" ? "Publishing…" : data.status === "PUBLISHED" ? "Save & update public profile" : "Publish to directory"}
            </button>
            {data.status !== "PUBLISHED" && (
              <button type="button" className={btnGhost} disabled={pending} onClick={() => run("save", () => saveProfile(form, privacy))}>
                {busy === "save" ? "Saving…" : "Save draft"}
              </button>
            )}
            {data.status === "PUBLISHED" && (
              <button type="button" className={btnGhost} disabled={pending} onClick={() => run("unpublish", unpublishProfile)}>
                Unpublish
              </button>
            )}
            {!consent && <p className="text-sm text-ink/60">Turn on consent in step 1 to publish.</p>}
          </div>
        </Step>

        <div className="text-right">
          <button
            type="button"
            className="text-xs text-red-600 hover:underline"
            disabled={pending}
            onClick={() => {
              if (confirm("Delete your profile and all uploaded files? This cannot be undone.")) run("delete", deleteMyProfile);
            }}
          >
            Delete my profile and files
          </button>
        </div>
      </div>

      {/* LIVE PREVIEW */}
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Card preview</p>
        <div className={cx("rounded-2xl border p-5", data.isResearcher ? "border-lilac/60 bg-lavender" : "border-ink/10 bg-white")}>
          <div className="flex items-start gap-3">
            <Avatar name={form.name || "?"} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{form.name || "Your name"}</p>
              <p className="truncate text-sm text-ink/60">
                {[privacy.showGrade && form.grade ? `Grade ${form.grade}` : null, privacy.showSchool ? form.school : null].filter(Boolean).join(" · ") || " "}
              </p>
            </div>
          </div>
          {data.isResearcher && <div className="mt-3"><ResearcherBadge /></div>}
          <p className="mt-3 text-sm text-ink/85">{form.headline || <span className="text-ink/40">Your headline</span>}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {form.skills.slice(0, 4).map((s) => <Chip key={s} tone="lav">{s}</Chip>)}
          </div>
        </div>
        {!data.isResearcher && (
          <p className="mt-3 text-xs text-ink/50">
            Completed a Buildemics research programme? Our team adds the “Buildemics Researcher” badge after verifying it.
          </p>
        )}
      </aside>
    </div>
  );
}

function TagInput({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...values, ...parts.filter((p) => !values.some((v) => v.toLowerCase() === p.toLowerCase()))]);
    setDraft("");
  };
  return (
    <div className="text-sm font-medium text-ink">
      {label}
      <div className="mt-1 flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-ink/15 bg-white px-2 py-1.5 focus-within:border-spark focus-within:ring-2 focus-within:ring-spark/20">
        {values.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded-full bg-lavender px-2.5 py-1 text-xs text-deep">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>×</button>
          </span>
        ))}
        <input
          className="min-w-24 flex-1 border-0 bg-transparent px-1 py-1 text-sm outline-none"
          value={draft}
          placeholder={values.length ? "" : placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !draft && values.length) onChange(values.slice(0, -1));
          }}
        />
      </div>
    </div>
  );
}

function ListEditor<T>({
  title,
  items,
  onChange,
  empty,
  render,
}: {
  title: string;
  items: T[];
  onChange: (v: T[]) => void;
  empty: T;
  render: (item: T, update: (v: T) => void) => ReactNode;
}) {
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <div className="mt-2 space-y-3">
        {items.map((item, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-ink/10 p-3">
            {render(item, (v) => onChange(items.map((x, j) => (j === i ? v : x))))}
            <button type="button" className="text-xs text-red-600" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="text-sm font-semibold text-spark" onClick={() => onChange([...items, empty])}>
          + Add {title.toLowerCase().replace(/s$/, "")}
        </button>
      </div>
    </div>
  );
}

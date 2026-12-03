"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { Prisma, Profile } from "@prisma/client";
import { getOrCreateProfile } from "../profile/owner";
import { del } from "@vercel/blob";
import { db } from "../db";
import { requireUser } from "../auth";
import { extractProfile, ExtractionError } from "../ai/extract";
import {
  buildSearchText,
  buildTags,
  dedupe,
  EditableProfileSchema,
  PrivacySchema,
  ProjectFile,
  ProjectInput,
  safeUrl,
  sanitizeEditable,
  slugify,
  type EditableProfile,
} from "../profile/schema";
import { storeEmbedding } from "../search/query";

const DAILY_GENERATIONS = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function revalidatePublic(slug: string) {
  revalidatePath("/");
  revalidatePath(`/students/${slug}`);
  revalidatePath(`/students/${slug}/opengraph-image`);
}

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

/* ---------------- consent ---------------- */

export async function setConsent(on: boolean): Promise<ActionResult> {
  const user = await requireUser();
  const p = await getOrCreateProfile(user);
  await db.profile.update({
    where: { id: p.id },
    data: { consentPublic: on, consentAt: new Date() },
  });
  revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: on
      ? "Consent saved. Your profile becomes public once you publish it."
      : "Consent withdrawn. Your profile has been removed from the public directory.",
  };
}

/* ---------------- inputs (resume + projects) ---------------- */

/** Only accept files that live in our own Vercel Blob store (prevents server-side request forgery). */
function isOurBlob(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

const InputsSchema = z.object({
  resumeBlobUrl: z.string().nullable(),
  resumeFileName: z.string().max(200).nullable(),
  projectInputs: z.array(ProjectInput).max(10),
  projectFiles: z.array(ProjectFile).max(5),
});

export async function saveInputs(raw: z.infer<typeof InputsSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = InputsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Invalid upload data." };
  const d = parsed.data;
  if (d.resumeBlobUrl && !isOurBlob(d.resumeBlobUrl)) return { ok: false, error: "Invalid resume file." };
  if (d.projectFiles.some((f) => !isOurBlob(f.url))) return { ok: false, error: "Invalid project file." };

  const p = await getOrCreateProfile(user);
  // clean up replaced files so resumes don't linger in storage
  const stale = [
    p.resumeBlobUrl && p.resumeBlobUrl !== d.resumeBlobUrl ? p.resumeBlobUrl : null,
    ...z
      .array(ProjectFile)
      .catch([])
      .parse(p.projectFiles)
      .map((f) => f.url)
      .filter((u) => !d.projectFiles.some((f) => f.url === u)),
  ].filter((u): u is string => !!u);
  if (stale.length && process.env.BLOB_READ_WRITE_TOKEN) await del(stale).catch(() => {});

  await db.profile.update({
    where: { id: p.id },
    data: {
      resumeBlobUrl: d.resumeBlobUrl,
      resumeFileName: d.resumeFileName,
      projectInputs: d.projectInputs.map((x) => ({ ...x, url: x.url ? safeUrl(x.url) ?? "" : "" })),
      projectFiles: d.projectFiles,
    },
  });
  revalidatePath("/dashboard");
  return { ok: true };
}

async function download(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new ExtractionError("Couldn't read an uploaded file. Please upload it again.");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength > MAX_FILE_BYTES) throw new ExtractionError("A file is larger than 10 MB.");
  return buf;
}

/* ---------------- AI generation ---------------- */

export async function generateWithAI(mode: "fill" | "replace"): Promise<ActionResult> {
  const user = await requireUser();
  const p = await getOrCreateProfile(user);
  const projects = z.array(ProjectInput).catch([]).parse(p.projectInputs);
  const files = z.array(ProjectFile).catch([]).parse(p.projectFiles);
  if (!p.resumeBlobUrl && files.length === 0 && !projects.some((x) => x.title || x.description || x.url)) {
    return { ok: false, error: "Upload a resume or add at least one project first." };
  }

  const today = new Date().toISOString().slice(0, 10);
  const used = p.generationDay === today ? p.generationCount : 0;
  if (used >= DAILY_GENERATIONS) {
    return { ok: false, error: `You've used today's ${DAILY_GENERATIONS} AI generations. You can still edit by hand.` };
  }

  try {
    const [resume, fileData] = await Promise.all([
      p.resumeBlobUrl && isOurBlob(p.resumeBlobUrl) ? download(p.resumeBlobUrl).then((data) => ({ data })) : null,
      Promise.all(files.filter((f) => isOurBlob(f.url)).map(async (f) => ({ ...f, data: await download(f.url) }))),
    ]);
    await db.profile.update({
      where: { id: p.id },
      data: { generationDay: today, generationCount: used + 1 },
    });
    const ai = await extractProfile({ resume, files: fileData, projects, accountName: user.name });

    const fromAi: EditableProfile = sanitizeEditable({
      name: ai.name ?? user.name ?? "",
      headline: ai.headline,
      bio: ai.bio,
      school: ai.school,
      grade: ai.grade && ai.grade >= 1 && ai.grade <= 12 ? ai.grade : null,
      city: ai.city,
      contactEmail: ai.email,
      subjects: ai.subjects.slice(0, 12),
      skills: ai.skills.slice(0, 30),
      research: ai.research.slice(0, 10),
      projects: ai.projects.slice(0, 15),
      links: ai.links.slice(0, 10),
    });

    // "fill" never overwrites anything the student already wrote
    const keep = <T,>(cur: T, next: T) =>
      mode === "replace" ? next : cur == null || cur === "" || (Array.isArray(cur) && cur.length === 0) ? next : cur;

    await db.profile.update({
      where: { id: p.id },
      data: {
        aiDraft: ai,
        missingFields: ai.missingFields.slice(0, 12),
        name: keep(p.name, fromAi.name),
        headline: keep(p.headline, fromAi.headline),
        bio: keep(p.bio, fromAi.bio),
        school: keep(p.school, fromAi.school),
        grade: keep(p.grade, fromAi.grade),
        city: keep(p.city, fromAi.city),
        contactEmail: keep(p.contactEmail, fromAi.contactEmail),
        subjects: keep(p.subjects, fromAi.subjects),
        skills: keep(p.skills, fromAi.skills),
        research: keep(p.research as unknown[], fromAi.research) as Prisma.InputJsonValue,
        projects: keep(p.projects as unknown[], fromAi.projects) as Prisma.InputJsonValue,
        links: keep(p.links as unknown[], fromAi.links) as Prisma.InputJsonValue,
      },
    });
    revalidatePath("/dashboard");
    return { ok: true, message: "Your profile draft is ready. Review and edit it below." };
  } catch (e) {
    console.error("generateWithAI", e);
    if (e instanceof ExtractionError) return { ok: false, error: e.message };
    return { ok: false, error: "AI generation failed. Please try again in a moment." };
  }
}

/* ---------------- save / publish ---------------- */

async function writeProfile(p: Profile, data: EditableProfile, privacy: z.infer<typeof PrivacySchema>) {
  const clean = sanitizeEditable(data);
  return db.profile.update({
    where: { id: p.id },
    data: {
      ...clean,
      subjects: dedupe(clean.subjects),
      tags: buildTags(clean.subjects, clean.skills),
      searchText: buildSearchText(clean),
      privacy,
    },
  });
}

export async function saveProfile(data: EditableProfile, privacy: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = EditableProfileSchema.safeParse(data);
  const priv = PrivacySchema.safeParse(privacy);
  if (!parsed.success || !priv.success) {
    return { ok: false, error: parsed.error?.issues[0]?.message ?? "Invalid profile data." };
  }
  const p = await getOrCreateProfile(user);
  const updated = await writeProfile(p, parsed.data, priv.data);
  if (updated.status === "PUBLISHED") {
    await storeEmbedding(updated.id, updated.searchText ?? "");
    revalidatePublic(updated.slug);
  }
  revalidatePath("/dashboard");
  return { ok: true, message: updated.status === "PUBLISHED" ? "Saved. Your public profile is updated." : "Draft saved." };
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  for (let i = 0; i < 5; i++) {
    const candidate = i === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    const taken = await db.profile.findUnique({ where: { slug: candidate } });
    if (!taken) return candidate;
  }
  return `${base}-${randomBytes(4).toString("hex")}`;
}

export async function publishProfile(data: EditableProfile, privacy: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = EditableProfileSchema.safeParse(data);
  const priv = PrivacySchema.safeParse(privacy);
  if (!parsed.success || !priv.success) return { ok: false, error: "Invalid profile data." };
  const p = await getOrCreateProfile(user);
  if (!p.consentPublic) {
    return { ok: false, error: "Turn on “Show my profile in the Buildemics public directory” first." };
  }
  const clean = sanitizeEditable(parsed.data);
  if (!clean.name) return { ok: false, error: "Add your name before publishing." };
  if (!clean.headline && clean.skills.length === 0 && clean.projects.length === 0 && clean.research.length === 0) {
    return { ok: false, error: "Add a headline, skills or at least one project before publishing." };
  }

  const updated = await writeProfile(p, clean, priv.data);
  const slug = p.slug.startsWith("draft-") ? await uniqueSlug(clean.name) : p.slug;
  await db.profile.update({
    where: { id: p.id },
    data: { status: "PUBLISHED", slug, publishedAt: p.publishedAt ?? new Date() },
  });
  await storeEmbedding(updated.id, updated.searchText ?? "");
  revalidatePublic(slug);
  revalidatePath("/dashboard");
  return { ok: true, message: `Published! Your profile is live at /students/${slug}` };
}

export async function unpublishProfile(): Promise<ActionResult> {
  const user = await requireUser();
  const p = await getOrCreateProfile(user);
  await db.profile.update({ where: { id: p.id }, data: { status: "DRAFT" } });
  revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return { ok: true, message: "Unpublished. Your profile is no longer public." };
}

export async function deleteMyProfile(): Promise<ActionResult> {
  const user = await requireUser();
  const p = await db.profile.findUnique({ where: { userId: user.id } });
  if (!p) return { ok: true };
  const files = [p.resumeBlobUrl, ...z.array(ProjectFile).catch([]).parse(p.projectFiles).map((f) => f.url)].filter(
    (u): u is string => !!u,
  );
  if (files.length && process.env.BLOB_READ_WRITE_TOKEN) await del(files).catch(() => {});
  await db.profile.delete({ where: { id: p.id } });
  revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return { ok: true, message: "Your profile and uploaded files were deleted." };
}

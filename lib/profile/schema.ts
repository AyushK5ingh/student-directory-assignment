import { z } from "zod";

/**
 * ONE schema shared by: the LLM's structured output, the edit form, and DB writes.
 */

export const ResearchItem = z.object({
  title: z.string(),
  summary: z.string(),
  mentor: z.string().nullable(),
  year: z.number().int().nullable(),
  url: z.string().nullable(),
});

export const ProjectItem = z.object({
  title: z.string(),
  summary: z.string(),
  tech: z.array(z.string()),
  url: z.string().nullable(),
});

export const LinkItem = z.object({
  label: z.string(),
  url: z.string(),
});

/** What the LLM returns. Every field nullable/array so "unknown" is expressible without inventing. */
export const AiProfileSchema = z.object({
  name: z.string().nullable(),
  headline: z.string().nullable(),
  bio: z.string().nullable(),
  school: z.string().nullable(),
  grade: z.number().int().nullable(),
  city: z.string().nullable(),
  email: z.string().nullable(),
  subjects: z.array(z.string()),
  skills: z.array(z.string()),
  research: z.array(ResearchItem),
  projects: z.array(ProjectItem),
  links: z.array(LinkItem),
  missingFields: z.array(z.string()),
});
export type AiProfile = z.infer<typeof AiProfileSchema>;

/** What the student edits and saves. */
export const EditableProfileSchema = z.object({
  name: z.string().trim().max(80),
  headline: z.string().trim().max(140).nullable(),
  bio: z.string().trim().max(1200).nullable(),
  school: z.string().trim().max(120).nullable(),
  grade: z.number().int().min(1).max(12).nullable(),
  city: z.string().trim().max(80).nullable(),
  contactEmail: z.string().trim().max(120).nullable(),
  subjects: z.array(z.string().trim().min(1).max(40)).max(12),
  skills: z.array(z.string().trim().min(1).max(40)).max(30),
  research: z.array(ResearchItem).max(10),
  projects: z.array(ProjectItem).max(15),
  links: z.array(LinkItem).max(10),
});
export type EditableProfile = z.infer<typeof EditableProfileSchema>;

export const PrivacySchema = z.object({
  showSchool: z.boolean(),
  showGrade: z.boolean(),
  showCity: z.boolean(),
  showEmail: z.boolean(),
});
export type Privacy = z.infer<typeof PrivacySchema>;
export const DEFAULT_PRIVACY: Privacy = {
  showSchool: true,
  showGrade: true,
  showCity: false,
  showEmail: false,
};

export const ProjectInput = z.object({
  title: z.string().trim().max(120),
  url: z.string().trim().max(300),
  description: z.string().trim().max(1500),
});
export type ProjectInputT = z.infer<typeof ProjectInput>;

export const ProjectFile = z.object({
  url: z.string(),
  name: z.string(),
  contentType: z.string(),
});
export type ProjectFileT = z.infer<typeof ProjectFile>;

/** Only http(s) URLs survive — blocks javascript:, data: etc. from AI output or user input. */
export function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  let s = u.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) {
    // "github.com/foo" → "https://github.com/foo"; reject anything with another scheme
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return null;
    s = `https://${s}`;
  }
  try {
    const url = new URL(s);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function dedupe(list: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const v = raw.trim();
    const k = v.toLowerCase();
    if (v && !seen.has(k)) {
      seen.add(k);
      out.push(v);
    }
  }
  return out;
}

export function sanitizeEditable(p: EditableProfile): EditableProfile {
  const blank = (s: string | null) => (s && s.trim() ? s.trim() : null);
  return {
    ...p,
    headline: blank(p.headline),
    bio: blank(p.bio),
    school: blank(p.school),
    city: blank(p.city),
    contactEmail: blank(p.contactEmail),
    subjects: dedupe(p.subjects),
    skills: dedupe(p.skills),
    research: p.research
      .filter((r) => r.title.trim())
      .map((r) => ({ ...r, url: safeUrl(r.url) })),
    projects: p.projects
      .filter((r) => r.title.trim())
      .map((r) => ({ ...r, tech: dedupe(r.tech), url: safeUrl(r.url) })),
    links: p.links
      .map((l) => ({ label: l.label.trim() || "Link", url: safeUrl(l.url) }))
      .filter((l): l is { label: string; url: string } => !!l.url),
  };
}

export function buildTags(subjects: string[], skills: string[]) {
  return dedupe([...subjects, ...skills]).map((t) => t.toLowerCase());
}

export function buildSearchText(p: EditableProfile) {
  return [
    p.name,
    p.headline,
    p.bio,
    `Subjects: ${p.subjects.join(", ")}`,
    `Skills: ${p.skills.join(", ")}`,
    ...p.research.map((r) => `Research: ${r.title}. ${r.summary}`),
    ...p.projects.map((r) => `Project: ${r.title}. ${r.summary} ${r.tech.join(", ")}`),
  ]
    .filter(Boolean)
    .join("\n");
}

export function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "student";
}

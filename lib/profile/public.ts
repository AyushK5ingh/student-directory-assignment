import "server-only";
import type { Prisma, Profile } from "@prisma/client";
import { db } from "../db";
import {
  DEFAULT_PRIVACY,
  LinkItem,
  PrivacySchema,
  ProjectItem,
  ResearchItem,
} from "./schema";
import { z } from "zod";
import { rankByQuery } from "../search/query";

/**
 * THE ONLY PATH from the database to anything public (pages, JSON-LD, markdown,
 * llms.txt, sitemap, OG images, directory cards, search).
 *
 *   1. Returns nothing unless consentPublic AND status = PUBLISHED.
 *   2. Strips every field the student has hidden.
 */
export const PUBLIC_WHERE = {
  consentPublic: true,
  status: "PUBLISHED",
} satisfies Prisma.ProfileWhereInput;

export type PublicProfile = {
  slug: string;
  name: string;
  headline: string | null;
  bio: string | null;
  school: string | null;
  grade: number | null;
  city: string | null;
  email: string | null;
  subjects: string[];
  skills: string[];
  research: z.infer<typeof ResearchItem>[];
  projects: z.infer<typeof ProjectItem>[];
  links: z.infer<typeof LinkItem>[];
  isResearcher: boolean;
  isSample: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
};

const arr = <T extends z.ZodTypeAny>(schema: T, v: unknown): z.infer<T>[] => {
  const r = z.array(schema).safeParse(v);
  return r.success ? r.data : [];
};

export function toPublicProfile(p: Profile): PublicProfile | null {
  if (!p.consentPublic || p.status !== "PUBLISHED") return null;
  const privacy = PrivacySchema.safeParse(p.privacy).data ?? DEFAULT_PRIVACY;
  return {
    slug: p.slug,
    name: p.name,
    headline: p.headline,
    bio: p.bio,
    school: privacy.showSchool ? p.school : null,
    grade: privacy.showGrade ? p.grade : null,
    city: privacy.showCity ? p.city : null,
    email: privacy.showEmail ? p.contactEmail : null,
    subjects: p.subjects,
    skills: p.skills,
    research: arr(ResearchItem, p.research),
    projects: arr(ProjectItem, p.projects),
    links: arr(LinkItem, p.links),
    isResearcher: p.isResearcher,
    isSample: p.isSample,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
  };
}

const ORDER: Prisma.ProfileOrderByWithRelationInput[] = [
  { isResearcher: "desc" },
  { isSample: "asc" },
  { publishedAt: "desc" },
];

export async function getPublicProfile(slug: string) {
  const p = await db.profile.findFirst({ where: { slug, ...PUBLIC_WHERE } });
  return p ? toPublicProfile(p) : null;
}

export async function listAllPublicProfiles() {
  const rows = await db.profile.findMany({ where: PUBLIC_WHERE, orderBy: ORDER });
  return rows.map(toPublicProfile).filter((p): p is PublicProfile => !!p);
}

export type DirectoryFilters = {
  q?: string;
  skill?: string;
  subject?: string;
  grade?: number;
  project?: string;
  researchers?: boolean;
};

export async function searchDirectory(f: DirectoryFilters) {
  const and: Prisma.ProfileWhereInput[] = [PUBLIC_WHERE];
  if (f.skill) and.push({ tags: { has: f.skill.toLowerCase() } });
  if (f.subject) and.push({ tags: { has: f.subject.toLowerCase() } });
  if (f.grade) {
    // grade is only filterable when the student shows it
    and.push({ grade: f.grade, privacy: { path: ["showGrade"], equals: true } });
  }
  if (f.researchers) and.push({ isResearcher: true });
  if (f.project) {
    // projects/research are JSON; search the flattened text built from them
    and.push({ searchText: { contains: f.project, mode: "insensitive" } });
  }

  const rows = await db.profile.findMany({ where: { AND: and }, orderBy: ORDER });
  let profiles = rows.map(toPublicProfile).filter((p): p is PublicProfile => !!p);

  let mode: "browse" | "semantic" | "keyword" = "browse";
  if (f.q?.trim()) {
    const ranking = await rankByQuery(
      f.q.trim(),
      rows.map((r) => r.id),
    );
    mode = ranking.mode;
    const idBySlug = new Map(rows.map((r) => [r.slug, r.id]));
    profiles = profiles
      .filter((p) => ranking.scores.has(idBySlug.get(p.slug)!))
      .sort((a, b) => {
        const sa = ranking.scores.get(idBySlug.get(a.slug)!)!;
        const sb = ranking.scores.get(idBySlug.get(b.slug)!)!;
        // relevance first; researchers win near-ties
        const diff = sb - sa;
        if (Math.abs(diff) > 0.02) return diff;
        return Number(b.isResearcher) - Number(a.isResearcher);
      });
  }
  return { profiles, mode };
}

export async function getFacetOptions() {
  const rows = await db.profile.findMany({
    where: PUBLIC_WHERE,
    select: { skills: true, subjects: true, grade: true, privacy: true },
  });
  const count = (lists: string[][]) => {
    const m = new Map<string, { label: string; n: number }>();
    for (const l of lists)
      for (const s of l) {
        const k = s.toLowerCase();
        const cur = m.get(k);
        m.set(k, { label: cur?.label ?? s, n: (cur?.n ?? 0) + 1 });
      }
    return [...m.entries()]
      .sort((a, b) => b[1].n - a[1].n || a[1].label.localeCompare(b[1].label))
      .map(([value, { label }]) => ({ value, label }));
  };
  const grades = [
    ...new Set(
      rows
        .filter((r) => (PrivacySchema.safeParse(r.privacy).data ?? DEFAULT_PRIVACY).showGrade)
        .map((r) => r.grade)
        .filter((g): g is number => g != null),
    ),
  ].sort((a, b) => a - b);
  return {
    skills: count(rows.map((r) => r.skills)).slice(0, 40),
    subjects: count(rows.map((r) => r.subjects)),
    grades,
  };
}

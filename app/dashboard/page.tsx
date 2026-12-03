import type { Metadata } from "next";
import { createHash } from "node:crypto";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getOrCreateProfile } from "@/lib/profile/owner";
import {
  DEFAULT_PRIVACY,
  LinkItem,
  PrivacySchema,
  ProjectFile,
  ProjectInput,
  ProjectItem,
  ResearchItem,
} from "@/lib/profile/schema";
import { Dashboard, type DashboardData } from "./Dashboard";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };
// AI generation runs as a server action from this page; allow up to 60 s.
export const maxDuration = 60;

export default async function DashboardPage() {
  const user = await requireUser();
  const p = await getOrCreateProfile(user);
  const profile = {
    name: p.name,
    headline: p.headline,
    bio: p.bio,
    school: p.school,
    grade: p.grade,
    city: p.city,
    contactEmail: p.contactEmail,
    subjects: p.subjects,
    skills: p.skills,
    research: z.array(ResearchItem).catch([]).parse(p.research),
    projects: z.array(ProjectItem).catch([]).parse(p.projects),
    links: z.array(LinkItem).catch([]).parse(p.links),
  };
  const privacy = PrivacySchema.catch(DEFAULT_PRIVACY).parse(p.privacy);
  const data: DashboardData = {
    // changes only when the saved profile content changes (e.g. after AI generation), which resets the edit form
    formKey: createHash("sha1").update(JSON.stringify([profile, privacy])).digest("hex"),
    userId: user.id,
    version: p.updatedAt.toISOString(),
    slug: p.slug,
    status: p.status,
    consentPublic: p.consentPublic,
    isResearcher: p.isResearcher,
    resumeBlobUrl: p.resumeBlobUrl,
    resumeFileName: p.resumeFileName,
    projectInputs: z.array(ProjectInput).catch([]).parse(p.projectInputs),
    projectFiles: z.array(ProjectFile).catch([]).parse(p.projectFiles),
    missingFields: p.missingFields,
    hasAiDraft: p.aiDraft != null,
    privacy,
    profile,
  };
  return (
    <main className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My directory profile</h1>
      <p className="mt-1 text-ink/60">Three steps: give consent, upload your work, then review the AI-generated card and publish.</p>
      <Dashboard data={data} />
    </main>
  );
}

import { listAllPublicProfiles } from "@/lib/profile/public";
import { profileUrl, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const profiles = await listAllPublicProfiles();
  const line = (p: (typeof profiles)[number]) =>
    `- [${p.name}](${profileUrl(p.slug)}): ${[p.headline, p.isSample ? "(sample profile)" : null].filter(Boolean).join(" ")} — Markdown: ${SITE_URL}/students/${p.slug}.md`;
  const researchers = profiles.filter((p) => p.isResearcher);
  const others = profiles.filter((p) => !p.isResearcher);

  const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

Buildemics (https://www.buildemics.com) pairs school students with PhD mentors for real research projects. This directory lists students who have chosen to make their profile public. Every profile is published with the student's explicit, revocable consent; fields a student has hidden are never shown.

"Buildemics Researcher" means the student completed a Buildemics research programme (verified by Buildemics staff).

## How to use and cite
- Each profile has an HTML page with schema.org Person/ProfilePage JSON-LD, and a clean Markdown version at the same URL plus ".md".
- Cite as: "<Student name>, ${SITE_NAME}, <profile URL>".
- Full text of all profiles in one file: ${SITE_URL}/llms-full.txt
- Sitemap: ${SITE_URL}/sitemap.xml
- Search the directory: ${SITE_URL}/?q=<query> (filters: skill, subject, grade, project, researchers=1)

## Buildemics Researchers
${researchers.map(line).join("\n") || "- (none yet)"}

## Students
${others.map(line).join("\n") || "- (none yet)"}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

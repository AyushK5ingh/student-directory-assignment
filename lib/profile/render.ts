import type { PublicProfile } from "./public";
import { profileUrl, SITE_NAME, SITE_URL } from "../site";

const BUILDEMICS_ORG = {
  "@type": "Organization",
  "@id": "https://www.buildemics.com/#organization",
  name: "Buildemics",
  url: "https://www.buildemics.com",
};

export function describe(p: PublicProfile) {
  const parts = [
    p.headline,
    p.grade ? `Grade ${p.grade}` : null,
    p.school,
    p.skills.length ? `Skills: ${p.skills.slice(0, 6).join(", ")}` : null,
  ].filter(Boolean);
  const d = parts.join(" · ") || `${p.name} on the ${SITE_NAME}`;
  return p.isSample ? `Sample profile (demo data). ${d}` : d;
}

/** schema.org ProfilePage + Person — built only from the already-privacy-filtered PublicProfile. */
export function profileJsonLd(p: PublicProfile) {
  const url = profileUrl(p.slug);
  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": `${url}#person`,
    name: p.name,
    url,
    description: p.bio ?? describe(p),
    knowsAbout: [...p.subjects, ...p.skills],
    sameAs: p.links.map((l) => l.url),
  };
  if (p.headline) person.disambiguatingDescription = p.headline;
  if (p.school) person.affiliation = { "@type": "EducationalOrganization", name: p.school };
  if (p.city) person.homeLocation = { "@type": "Place", name: p.city };
  if (p.email) person.email = `mailto:${p.email}`;
  if (p.isResearcher) {
    person.memberOf = BUILDEMICS_ORG;
    person.award = "Buildemics Researcher";
  }
  const works = [
    ...p.research.map((r) => ({
      "@type": "ScholarlyArticle",
      name: r.title,
      abstract: r.summary,
      ...(r.url ? { url: r.url } : {}),
      ...(r.year ? { datePublished: String(r.year) } : {}),
      ...(r.mentor ? { contributor: { "@type": "Person", name: r.mentor } } : {}),
    })),
    ...p.projects.map((r) => ({
      "@type": "CreativeWork",
      name: r.title,
      abstract: r.summary,
      keywords: r.tech.join(", "),
      ...(r.url ? { url: r.url } : {}),
    })),
  ];
  if (works.length) person.subjectOf = works.map((w) => ({ ...w, author: { "@id": `${url}#person` } }));

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": url,
    url,
    name: `${p.name} — ${SITE_NAME}`,
    ...(p.publishedAt ? { dateCreated: p.publishedAt.toISOString() } : {}),
    dateModified: p.updatedAt.toISOString(),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL, publisher: BUILDEMICS_ORG },
    mainEntity: person,
  };
}

export function directoryJsonLd(profiles: PublicProfile[]) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      publisher: BUILDEMICS_ORG,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Buildemics students",
      itemListElement: profiles.slice(0, 100).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: profileUrl(p.slug),
        name: p.name,
      })),
    },
  ];
}

/** Clean Markdown version of a profile, for LLMs and /students/[slug].md */
export function profileMarkdown(p: PublicProfile) {
  const lines: string[] = [];
  lines.push(`# ${p.name}`);
  if (p.isSample) lines.push(`> Sample profile (demo data, not a real student).`);
  if (p.headline) lines.push("", `**${p.headline}**`);
  const facts = [
    p.isResearcher ? "Buildemics Researcher (completed a Buildemics research programme)" : null,
    p.grade ? `Grade: ${p.grade}` : null,
    p.school ? `School: ${p.school}` : null,
    p.city ? `City: ${p.city}` : null,
    p.subjects.length ? `Subjects: ${p.subjects.join(", ")}` : null,
    p.skills.length ? `Skills: ${p.skills.join(", ")}` : null,
    p.email ? `Contact: ${p.email}` : null,
  ].filter(Boolean);
  if (facts.length) lines.push("", ...facts.map((f) => `- ${f}`));
  if (p.bio) lines.push("", "## About", "", p.bio);
  if (p.research.length) {
    lines.push("", "## Research");
    for (const r of p.research) {
      lines.push(
        "",
        `### ${r.title}${r.year ? ` (${r.year})` : ""}`,
        "",
        r.summary,
        ...(r.mentor ? ["", `Mentor: ${r.mentor}`] : []),
        ...(r.url ? ["", `Link: ${r.url}`] : []),
      );
    }
  }
  if (p.projects.length) {
    lines.push("", "## Projects");
    for (const r of p.projects) {
      lines.push(
        "",
        `### ${r.title}`,
        "",
        r.summary,
        ...(r.tech.length ? ["", `Built with: ${r.tech.join(", ")}`] : []),
        ...(r.url ? ["", `Link: ${r.url}`] : []),
      );
    }
  }
  if (p.links.length) lines.push("", "## Links", "", ...p.links.map((l) => `- [${l.label}](${l.url})`));
  lines.push(
    "",
    "---",
    `Source: ${SITE_NAME}, ${profileUrl(p.slug)} (last updated ${p.updatedAt.toISOString().slice(0, 10)}).`,
    `Cite as: "${p.name}, ${SITE_NAME}, ${profileUrl(p.slug)}".`,
  );
  return lines.join("\n");
}

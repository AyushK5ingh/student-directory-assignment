import type { MetadataRoute } from "next";
import { listAllPublicProfiles } from "@/lib/profile/public";
import { profileUrl, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = await listAllPublicProfiles();
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/llms.txt`, changeFrequency: "daily", priority: 0.5 },
    ...profiles.map((p) => ({
      url: profileUrl(p.slug),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.isResearcher ? 0.9 : 0.7,
    })),
  ];
}

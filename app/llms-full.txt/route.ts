import { listAllPublicProfiles } from "@/lib/profile/public";
import { profileMarkdown } from "@/lib/profile/render";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const profiles = await listAllPublicProfiles();
  const body = [
    `# ${SITE_NAME} — full text`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `${profiles.length} public profiles. Each section below is one student profile.`,
    "",
    ...profiles.map((p) => `\n================================================================\n\n${profileMarkdown(p)}`),
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

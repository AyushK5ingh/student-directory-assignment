import { getPublicProfile } from "@/lib/profile/public";
import { profileMarkdown } from "@/lib/profile/render";

// Served at /students/<slug>.md via a rewrite in next.config.ts
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) return new Response("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });
  return new Response(profileMarkdown(p), {
    headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=300" },
  });
}

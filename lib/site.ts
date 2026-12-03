export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_NAME = "Buildemics Student Directory";
export const SITE_DESCRIPTION =
  "A public, searchable directory of school students who do real research and build real projects with Buildemics and its PhD mentors.";

export const profileUrl = (slug: string) => `${SITE_URL}/students/${slug}`;

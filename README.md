# Buildemics Student Directory

A public, searchable directory of Buildemics students. A student signs up, gives consent, uploads a resume (PDF) and/or projects, and an AI model (Gemini or Claude) turns them into a structured, editable profile card that appears in the directory. Anyone can browse and search without logging in, and the directory is built to be read and cited by AI search engines.

**Live:** https://student-directory-assignment-omega.vercel.app · **Demo login:** [/login?demo](https://student-directory-assignment-omega.vercel.app/login?demo) (pre-filled) · open signup at `/signup`

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router, server components, server actions), TypeScript, Tailwind CSS 4, Inter |
| Data | Postgres (Neon via Vercel Marketplace) + Prisma 6 + pgvector |
| Files | Vercel Blob, direct browser upload (bypasses the 4.5 MB function body limit) |
| AI | Gemini (`gemini-flash-lite-latest`, free tier, with automatic fallback to other Gemini models when one is busy) or Claude (`claude-opus-5-5`). Either one reads the PDF natively and returns schema-constrained JSON, validated with Zod |
| Search | Postgres full-text search + Voyage AI embeddings in pgvector (semantic search) |
| Auth | Email + password (bcrypt), server-side sessions (random token in an httpOnly cookie, only its SHA-256 stored) |

## How it works

1. **Log in** at `/signup` or `/login`.
2. **Consent** (`/dashboard`, step 1): the switch "Show my profile in the Buildemics public directory". It is stored with a timestamp and can be turned off at any time.
3. **Upload** (step 2): a resume PDF, project links and descriptions, and optional project files (PDF/PNG/JPG). Files go straight from the browser to Blob using a short-lived token issued only to logged-in users.
4. **AI builds the card** (`lib/ai/extract.ts`):
   - The resume and project files are sent to the model as native PDF/image inputs, so scanned, multi-column and Canva-style resumes all work.
   - Output is constrained to a schema with `output_config.format` and then validated with Zod.
   - The prompt forbids inventing facts. Unknown fields come back `null` and are listed in `missingFields`, which the UI shows as "please check or fill in".
   - The prompt also excludes phone numbers, addresses and dates of birth (most users are minors), and treats document text as data, not instructions.
   - A server-side refusal fallback handles false-positive declines. Generations are rate-limited to 10 per user per day.
   - "Update with AI" only fills empty fields; "Regenerate all" replaces everything.
5. **Review & edit**: every field is editable, with per-field privacy toggles and a live card preview.
6. **Publish**: requires consent. Assigns a clean slug, stores an embedding and revalidates the public pages.
7. **Browse** at `/`: search plus filters for skill, subject, grade, project keyword and "Researchers only". Filter state lives in the URL, so every view is shareable and server-rendered.

### Privacy model

Every public surface (directory cards, profile page, JSON-LD, Markdown, `llms.txt`, `llms-full.txt`, sitemap, OG image, search) reads through **one function**, `toPublicProfile()` in `lib/profile/public.ts`. It returns nothing unless `consentPublic && status = PUBLISHED`, and it strips hidden fields. Withdrawing consent therefore removes the profile from everything immediately. Other privacy rules:
- Email and city are hidden by default.
- Resume files are never linked publicly, and stale files are deleted from Blob.
- Students can delete their profile and all uploaded files.

### Featured students

`Profile.isResearcher` is an admin-only flag, toggled at `/admin` (visible to emails in `ADMIN_EMAILS`). Researchers get a "Buildemics Researcher" badge, are listed first in the directory and in `llms.txt`, and get `memberOf: Buildemics` in their JSON-LD.

## LLM indexability

Required:
- Server-rendered profile pages at clean URLs (`/students/<name>`) with canonical links.
- schema.org **ProfilePage + Person** JSON-LD (`knowsAbout`, `affiliation`, `memberOf`, `sameAs`, and research/projects as `ScholarlyArticle`/`CreativeWork`).
- **WebSite + SearchAction** and **ItemList** JSON-LD on the directory.
- `sitemap.xml` and `llms.txt`.

Also added:
- `llms-full.txt`: the full text of all profiles in one file.
- A **Markdown version of every profile** at `/students/<slug>.md`, linked with `<link rel="alternate" type="text/markdown">`.
- `robots.txt` that explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Google-Extended and others, and blocks private routes.
- A per-profile **Open Graph image** (`next/og`), Twitter cards and a share button.
- A visible citation line and `<time datetime>` "last updated" on each page.
- Withdrawn or unpublished profiles return a real **404**, so AI engines don't keep citing stale data.
- Sample profiles are labelled as samples in the page, the JSON-LD and the Markdown, so fictional students aren't presented as real people.

## Run locally

```bash
cp .env.example .env.local   # fill DATABASE_URL etc. (Prisma CLI also reads .env)
npm install
npx prisma migrate deploy
npx prisma db seed           # 10 sample profiles + demo user
npm run dev
```

## Deploy on Vercel

1. Push this repo to GitHub, then go to vercel.com → **Add New Project** and import it.
2. Go to **Storage → Neon Postgres** and connect it. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Go to **Storage → Blob** and connect it. This adds `BLOB_READ_WRITE_TOKEN`.
4. Add the remaining env vars from `.env.example`: `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`), `VOYAGE_API_KEY` (optional), `ADMIN_EMAILS`, `DEMO_EMAIL` and `DEMO_PASSWORD`.
5. Deploy. The build runs `prisma generate && prisma migrate deploy && next build`.
6. Seed production once: `vercel env pull .env` then `npx prisma db seed`.

## Project structure

```
app/                 pages + routes (directory, students/[slug], dashboard, admin, llms*.txt, sitemap, robots)
components/          UI (StudentCard, Filters, Header, AuthForm, ShareButton)
lib/auth.ts          sessions + password hashing
lib/actions/         server actions (auth, profile, admin)
lib/ai/extract.ts    AI extraction: Gemini or Claude (shared prompt + structured output)
lib/profile/         schema (shared Zod), public (privacy gate), render (JSON-LD + Markdown), owner
lib/search/          embeddings + hybrid search
prisma/              schema, migration (pgvector + HNSW), seed
```

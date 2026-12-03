import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "../db";
import { embed, toPgVector } from "./embed";

/** Cosine-similarity floor for a semantic hit. Tuned on the seed data. */
const MIN_SIMILARITY = 0.3;

/**
 * Hybrid search over a candidate set of profile ids (already filtered for consent/publish).
 * Returns id -> score. Keyword matches are always kept; semantic matches are added when
 * embeddings are available, so "students who did climate research" finds profiles that
 * talk about "carbon capture" or "monsoon rainfall" without the word "climate".
 */
export async function rankByQuery(q: string, candidateIds: string[]) {
  const scores = new Map<string, number>();
  if (candidateIds.length === 0) return { scores, mode: "keyword" as const };

  // 1) keyword: Postgres full-text search + substring fallback
  const kw = await db.$queryRaw<{ id: string; rank: number }[]>(Prisma.sql`
    SELECT id,
      ts_rank(to_tsvector('english', coalesce("searchText", '')), websearch_to_tsquery('english', ${q}))::float AS rank
    FROM "Profile"
    WHERE id IN (${Prisma.join(candidateIds)})
      AND (
        to_tsvector('english', coalesce("searchText", '')) @@ websearch_to_tsquery('english', ${q})
        OR "searchText" ILIKE ${"%" + q + "%"}
      )
  `);
  for (const r of kw) scores.set(r.id, 0.5 + Math.min(r.rank, 0.5));

  // 2) semantic: pgvector cosine distance on Voyage embeddings
  const vec = await embed([q], "query");
  if (vec) {
    const sem = await db.$queryRaw<{ id: string; sim: number }[]>(Prisma.sql`
      SELECT id, (1 - (embedding <=> ${toPgVector(vec[0])}::vector))::float AS sim
      FROM "Profile"
      WHERE id IN (${Prisma.join(candidateIds)}) AND embedding IS NOT NULL
      ORDER BY embedding <=> ${toPgVector(vec[0])}::vector
      LIMIT 50
    `);
    for (const r of sem) {
      if (r.sim < MIN_SIMILARITY && !scores.has(r.id)) continue;
      scores.set(r.id, Math.max(scores.get(r.id) ?? 0, r.sim) + (scores.has(r.id) ? 0.1 : 0));
    }
    return { scores, mode: "semantic" as const };
  }
  return { scores, mode: "keyword" as const };
}

export async function storeEmbedding(profileId: string, text: string) {
  const vec = await embed([text], "document");
  if (!vec) return false;
  await db.$executeRaw`UPDATE "Profile" SET embedding = ${toPgVector(vec[0])}::vector WHERE id = ${profileId}`;
  return true;
}

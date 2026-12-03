import "server-only";

/**
 * Voyage AI embeddings (Anthropic's recommended embeddings provider).
 * Optional: without VOYAGE_API_KEY the app falls back to Postgres full-text search.
 */
export const EMBED_DIM = 1024;
const MODEL = process.env.VOYAGE_MODEL ?? "voyage-3.5-lite";

export function embeddingsEnabled() {
  return !!process.env.VOYAGE_API_KEY;
}

export async function embed(
  texts: string[],
  inputType: "document" | "query",
): Promise<number[][] | null> {
  if (!embeddingsEnabled() || texts.length === 0) return null;
  try {
    const res = await fetch("https://api.voyageai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
      },
      body: JSON.stringify({
        input: texts,
        model: MODEL,
        input_type: inputType,
        output_dimension: EMBED_DIM,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("voyage embed failed", res.status, await res.text());
      return null;
    }
    const json = (await res.json()) as { data: { embedding: number[]; index: number }[] };
    return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  } catch (e) {
    console.error("voyage embed error", e);
    return null;
  }
}

export const toPgVector = (v: number[]) => `[${v.join(",")}]`;

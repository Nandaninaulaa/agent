import type { StructuredLLMClient } from "./types";
import { AnthropicStructuredClient } from "./anthropicClient";
import { MockStructuredClient } from "./mockClient";

let cachedClient: StructuredLLMClient | null = null;

/**
 * LLM_PROVIDER=mock forces the mock client even if a key is present (handy
 * for fast/free local iteration). Otherwise: real Anthropic client if
 * ANTHROPIC_API_KEY is set, mock client if not -- so `npm run dev` works
 * out of the box with zero setup, and flipping to real generation is just
 * adding one env var, not a code change.
 */
export function getLLMClient(): StructuredLLMClient {
  if (cachedClient) return cachedClient;

  const provider = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (provider === "mock" || !apiKey) {
    cachedClient = new MockStructuredClient();
  } else {
    const model = process.env.LLM_MODEL?.trim() || "claude-sonnet-4-5-20250929";
    cachedClient = new AnthropicStructuredClient(apiKey, model);
  }

  return cachedClient;
}

export function isUsingMockProvider(): boolean {
  const provider = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  return provider === "mock" || !apiKey;
}

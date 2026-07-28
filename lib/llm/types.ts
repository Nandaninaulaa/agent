import type { z } from "zod";

/**
 * The one thing every agent needs from an LLM: give it a system prompt and
 * messages, force it to respond with data matching a specific schema, get
 * back validated, typed data. Forcing tool use (rather than asking the model
 * to "please output JSON" in prose) is what makes the Generator's output
 * "deterministic in structure" per the assessment brief -- the shape is
 * enforced by the API, not hoped for via prompting.
 */
export interface StructuredCompletionParams<T> {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  /** Tool name the model is forced to call. Also doubles as a label in mock mode. */
  toolName: string;
  toolDescription: string;
}

export interface StructuredLLMClient {
  complete<T>(params: StructuredCompletionParams<T>): Promise<T>;
}

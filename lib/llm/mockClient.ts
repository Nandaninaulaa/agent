import type { StructuredCompletionParams, StructuredLLMClient } from "./types";
import { generateMockContent, reviewMockContent } from "./mockContent";
import type { GeneratorOutput } from "@/lib/agents/schemas";

/**
 * No API key needed. Agents build their prompts with a few fixed, always-
 * present marker lines (see agents/generatorAgent.ts, agents/reviewerAgent.ts)
 * specifically so this client can parse out the structured values it needs
 * without depending on prose. This keeps the StructuredLLMClient interface
 * itself provider-agnostic (a "prompt string" in, typed data out) while
 * still letting the mock produce grade/topic-aware content.
 */

function extractField(prompt: string, label: string): string | null {
  const match = prompt.match(new RegExp(`^${label}:\\s*(.+)$`, "m"));
  return match ? match[1].trim() : null;
}

function extractFeedbackList(prompt: string): string[] {
  const section = prompt.split("Feedback to address:")[1];
  if (!section) return [];
  return section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-"))
    .map((line) => line.replace(/^-\s*/, ""));
}

export class MockStructuredClient implements StructuredLLMClient {
  async complete<T>(params: StructuredCompletionParams<T>): Promise<T> {
    // Simulate real latency so the UI's "running" step state is visible
    // rather than resolving instantly -- makes the pipeline flow actually
    // observable in a demo instead of flashing past.
    await new Promise((resolve) => setTimeout(resolve, 500));

    const gradeStr = extractField(params.prompt, "Grade");
    const topic = extractField(params.prompt, "Topic");
    const grade = gradeStr ? parseInt(gradeStr, 10) : NaN;

    if (!topic || Number.isNaN(grade)) {
      throw new Error("MockStructuredClient: prompt is missing required Grade/Topic markers");
    }

    if (params.toolName === "generate_educational_content") {
      const feedback = extractFeedbackList(params.prompt);
      return generateMockContent(grade, topic, feedback) as T;
    }

    if (params.toolName === "review_educational_content") {
      const contentJson = extractField(params.prompt, "Content JSON");
      // The reviewer's prompt embeds the full content as JSON on its own
      // line (see reviewerAgent.ts) -- parse it back out rather than
      // re-deriving it, so the mock reviewer judges the *actual* content
      // it was given, not a freshly regenerated copy.
      const content: GeneratorOutput = contentJson
        ? JSON.parse(contentJson)
        : { explanation: "", mcqs: [] };
      return reviewMockContent(grade, content) as T;
    }

    throw new Error(`MockStructuredClient: no mock handler for tool "${params.toolName}"`);
  }
}

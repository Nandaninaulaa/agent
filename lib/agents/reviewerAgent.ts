import { getLLMClient } from "@/lib/llm";
import { ReviewerOutputSchema, type GeneratorOutput, type ReviewerOutput } from "./schemas";

/**
 * Reviewer Agent
 * Responsibility: evaluate the Generator's output against three criteria --
 * age appropriateness, conceptual correctness, and clarity -- and return a
 * pass/fail verdict with specific, actionable feedback.
 *
 * Accepts structured input (grade, topic, and the Generator's output) and
 * always returns structured output (ReviewerOutput) -- a status plus a
 * feedback list, never free text.
 */
export async function runReviewerAgent(
  grade: number,
  topic: string,
  content: GeneratorOutput
): Promise<ReviewerOutput> {
  const system = [
    "You are a strict but fair curriculum reviewer for K-12 educational content.",
    "Evaluate the given draft against exactly three criteria:",
    "1. Age appropriateness -- is the language and sentence complexity right for the stated grade?",
    "2. Conceptual correctness -- is everything stated factually and pedagogically accurate?",
    "   Does every MCQ test a concept actually covered in the explanation?",
    "3. Clarity -- are the explanation and questions unambiguous?",
    "If ANY criterion fails anywhere in the content, the overall status is",
    '"fail" and you must list every specific issue found, one per feedback',
    "item, referencing exactly which sentence or question it's about (e.g.",
    '"Sentence 2 is too complex for Grade 4", "Question 3 tests a concept',
    'not introduced in the explanation"). If everything passes, status is',
    '"pass" and feedback should be an empty list.',
  ].join(" ");

  // Content is embedded as a single-line JSON blob on purpose, on its own
  // labeled line -- both so a model reading the prompt gets it verbatim
  // (no paraphrasing risk) and so the mock client (see
  // lib/llm/mockClient.ts) can parse the exact same object back out rather
  // than re-deriving a copy of it.
  const prompt = [
    `Grade: ${grade}`,
    `Topic: ${topic}`,
    `Content JSON: ${JSON.stringify(content)}`,
    "",
    "Review the content above against the three criteria and return your verdict.",
  ].join("\n");

  const client = getLLMClient();
  return client.complete({
    system,
    prompt,
    schema: ReviewerOutputSchema,
    toolName: "review_educational_content",
    toolDescription: "Return the review verdict (pass/fail) and specific feedback.",
  });
}

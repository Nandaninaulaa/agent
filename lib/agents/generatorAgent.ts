import { getLLMClient } from "@/lib/llm";
import { GeneratorOutputSchema, type GeneratorInput, type GeneratorOutput } from "./schemas";

/**
 * Generator Agent
 * Responsibility: generate draft educational content (an explanation plus
 * 3-5 multiple-choice questions) for a given grade and topic.
 *
 * Accepts structured input (GeneratorInput) and always returns structured,
 * schema-validated output (GeneratorOutput) -- never free text.
 *
 * Called a second time, with `feedback` from the Reviewer Agent, to produce
 * a refined draft -- this is the same agent/function, not a separate
 * Refiner, per the assessment brief ("This can be implemented inline; it
 * does not need a separate Refiner agent").
 */
export async function runGeneratorAgent(
  input: GeneratorInput,
  feedback?: string[]
): Promise<GeneratorOutput> {
  const system = [
    "You are an experienced K-12 curriculum writer.",
    "You write short, accurate explanations and multiple-choice questions",
    "for a specific grade level. Language complexity, sentence length, and",
    "vocabulary must match that grade -- not simplified to the point of",
    "being wrong, and not so advanced a student at that grade would struggle.",
    "Every MCQ must have exactly 4 options and exactly one correct answer.",
    "Concepts must be factually and pedagogically correct for the topic.",
  ].join(" ");

  const feedbackBlock =
    feedback && feedback.length > 0
      ? [
          "",
          "This is a REVISION. The previous draft was reviewed and rejected.",
          "Address every point below in the new draft:",
          "Feedback to address:",
          ...feedback.map((f) => `- ${f}`),
        ].join("\n")
      : "";

  // Grade/Topic are on their own labeled lines on purpose -- both the real
  // prompt (for a human/model reading it) and the mock client (which parses
  // these lines directly, see lib/llm/mockClient.ts) depend on this exact
  // "Label: value" shape.
  const prompt = [
    `Grade: ${input.grade}`,
    `Topic: ${input.topic}`,
    "",
    `Generate a short explanation of "${input.topic}" appropriate for Grade ${input.grade},`,
    "followed by 3 to 5 multiple-choice questions that test understanding of it.",
    feedbackBlock,
  ].join("\n");

  const client = getLLMClient();
  return client.complete({
    system,
    prompt,
    schema: GeneratorOutputSchema,
    toolName: "generate_educational_content",
    toolDescription:
      "Return the generated explanation and multiple-choice questions in the required structure.",
  });
}

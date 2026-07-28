import type { GeneratorOutput, ReviewerOutput } from "@/lib/agents/schemas";

/**
 * Deterministic, no-API-key content so the whole pipeline (including the
 * refinement loop) can be run and demoed without any credentials.
 *
 * Design choice: for grade <= 6 with no feedback yet, the explanation
 * deliberately includes one long, complex sentence -- the mock reviewer's
 * heuristic (see reviewMockContent) flags long sentences as too complex for
 * younger grades, so the *first* pass reliably fails and the UI's
 * refinement path is actually reachable in a demo, not just implemented.
 * Once feedback is present (the refinement call), the complex sentence is
 * dropped, so the second pass reliably passes. For grade > 6, content
 * passes immediately -- so trying both a low and a high grade exercises
 * both the "refinement happened" and "no refinement needed" UI states.
 */

const LONG_SENTENCE_THRESHOLD_WORDS = 22;

function complexSentenceFor(topic: string): string {
  return (
    `Notwithstanding the aforementioned foundational principles, a comprehensive and ` +
    `multifaceted understanding of ${topic} necessitates the synthesis of several ` +
    `interrelated conceptual frameworks simultaneously.`
  );
}

function simpleSentencesFor(topic: string, grade: number): string[] {
  if (grade <= 3) {
    return [
      `${capitalize(topic)} is something we can see all around us.`,
      `Let's learn what makes ${topic} special.`,
      `We will look at some easy examples together.`,
    ];
  }
  if (grade <= 6) {
    return [
      `${capitalize(topic)} is an important idea in this subject.`,
      `Understanding ${topic} helps us solve everyday problems.`,
      `Let's break it down into a few clear examples.`,
    ];
  }
  return [
    `${capitalize(topic)} builds on ideas you've already learned.`,
    `We'll examine how ${topic} applies in a few different situations.`,
    `By the end, you should be able to explain ${topic} in your own words.`,
  ];
}

function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

export function generateMockContent(
  grade: number,
  topic: string,
  feedback?: string[]
): GeneratorOutput {
  const isRefinement = Boolean(feedback && feedback.length > 0);
  const sentences = simpleSentencesFor(topic, grade);

  const shouldIncludeComplexSentence = grade <= 6 && !isRefinement;
  const explanationSentences = shouldIncludeComplexSentence
    ? [sentences[0], complexSentenceFor(topic), ...sentences.slice(1)]
    : sentences;

  const explanation = explanationSentences.join(" ");

  const mcqs = [
    {
      question: `Which statement best describes ${topic}?`,
      options: [
        `${capitalize(topic)} is unrelated to this subject`,
        `${capitalize(topic)} is a key concept covered in this lesson`,
        `${capitalize(topic)} only applies in advanced math`,
        `${capitalize(topic)} has no real examples`,
      ],
      answer: "B" as const,
    },
    {
      question: `A student is asked to identify an example of ${topic}. What should they look for?`,
      options: [
        "Something completely unrelated to the lesson",
        "A random guess with no reasoning",
        "The specific features described in the explanation above",
        "Whatever appears first in the textbook",
      ],
      answer: "C" as const,
    },
    {
      question: `Why is understanding ${topic} useful?`,
      options: [
        "It isn't useful outside of tests",
        "It helps explain real situations we encounter",
        "It only matters for one specific question",
        "It has no connection to anything else",
      ],
      answer: "B" as const,
    },
  ];

  return { explanation, mcqs };
}

export function reviewMockContent(grade: number, content: GeneratorOutput): ReviewerOutput {
  const feedback: string[] = [];

  const sentences = content.explanation.split(/(?<=[.!?])\s+/).filter(Boolean);
  sentences.forEach((sentence, idx) => {
    const wordCount = sentence.trim().split(/\s+/).length;
    if (grade <= 6 && wordCount > LONG_SENTENCE_THRESHOLD_WORDS) {
      feedback.push(
        `Sentence ${idx + 1} is too complex for Grade ${grade} (${wordCount} words, uses advanced vocabulary).`
      );
    }
  });

  content.mcqs.forEach((mcq, idx) => {
    const uniqueOptions = new Set(mcq.options.map((o) => o.trim().toLowerCase()));
    if (uniqueOptions.size !== mcq.options.length) {
      feedback.push(`Question ${idx + 1} has duplicate-looking options.`);
    }
  });

  return {
    status: feedback.length === 0 ? "pass" : "fail",
    feedback,
  };
}

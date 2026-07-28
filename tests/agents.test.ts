import { describe, test, expect, beforeAll } from "vitest";
import { runGeneratorAgent } from "@/lib/agents/generatorAgent";
import { runReviewerAgent } from "@/lib/agents/reviewerAgent";
import { GeneratorOutputSchema, ReviewerOutputSchema } from "@/lib/agents/schemas";

beforeAll(() => {
  process.env.LLM_PROVIDER = "mock";
  delete process.env.ANTHROPIC_API_KEY;
});

describe("Generator Agent", () => {
  test("produces schema-valid structured output", async () => {
    const output = await runGeneratorAgent({ grade: 4, topic: "Types of angles" });
    expect(() => GeneratorOutputSchema.parse(output)).not.toThrow();
  });

  test("always returns between 3 and 5 MCQs, each with exactly 4 options", async () => {
    const output = await runGeneratorAgent({ grade: 6, topic: "Photosynthesis" });
    expect(output.mcqs.length).toBeGreaterThanOrEqual(3);
    expect(output.mcqs.length).toBeLessThanOrEqual(5);
    for (const mcq of output.mcqs) {
      expect(mcq.options).toHaveLength(4);
      expect(["A", "B", "C", "D"]).toContain(mcq.answer);
    }
  });

  test("output mentions the requested topic (isn't generic filler)", async () => {
    const output = await runGeneratorAgent({ grade: 5, topic: "Photosynthesis" });
    expect(output.explanation.toLowerCase()).toContain("photosynthesis");
  });

  test("a refinement call (with feedback) produces different content than the original", async () => {
    const first = await runGeneratorAgent({ grade: 4, topic: "Types of angles" });
    const refined = await runGeneratorAgent({ grade: 4, topic: "Types of angles" }, [
      "Sentence 2 is too complex for Grade 4",
    ]);
    expect(refined.explanation).not.toBe(first.explanation);
  });

  test("structure is deterministic across repeated calls with the same input", async () => {
    const a = await runGeneratorAgent({ grade: 4, topic: "Types of angles" });
    const b = await runGeneratorAgent({ grade: 4, topic: "Types of angles" });
    // Not asserting identical content (a real LLM provider wouldn't be),
    // but the *structure* -- key shape, MCQ count and option count -- must
    // be identical, which is the actual "deterministic in structure"
    // requirement from the brief.
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
    expect(a.mcqs.length).toBe(b.mcqs.length);
    expect(a.mcqs[0].options.length).toBe(b.mcqs[0].options.length);
  });
});

describe("Reviewer Agent", () => {
  test("produces schema-valid structured output", async () => {
    const content = await runGeneratorAgent({ grade: 9, topic: "Photosynthesis" });
    const review = await runReviewerAgent(9, "Photosynthesis", content);
    expect(() => ReviewerOutputSchema.parse(review)).not.toThrow();
  });

  test("fails Grade 4 content containing an overly complex sentence", async () => {
    const content = await runGeneratorAgent({ grade: 4, topic: "Types of angles" });
    const review = await runReviewerAgent(4, "Types of angles", content);
    expect(review.status).toBe("fail");
    expect(review.feedback.length).toBeGreaterThan(0);
  });

  test("passes Grade 9 content with no complexity issues", async () => {
    const content = await runGeneratorAgent({ grade: 9, topic: "Photosynthesis" });
    const review = await runReviewerAgent(9, "Photosynthesis", content);
    expect(review.status).toBe("pass");
    expect(review.feedback).toEqual([]);
  });
});

describe("Full pipeline: generate -> review -> refine -> re-review", () => {
  test("Grade 4 fails first, then passes after exactly one refinement", async () => {
    const grade = 4;
    const topic = "Types of angles";

    const generated = await runGeneratorAgent({ grade, topic });
    const review = await runReviewerAgent(grade, topic, generated);
    expect(review.status).toBe("fail");

    const refined = await runGeneratorAgent({ grade, topic }, review.feedback);
    const refinedReview = await runReviewerAgent(grade, topic, refined);
    expect(refinedReview.status).toBe("pass");
  });

  test("Grade 9 passes immediately -- no refinement needed", async () => {
    const grade = 9;
    const topic = "Photosynthesis";

    const generated = await runGeneratorAgent({ grade, topic });
    const review = await runReviewerAgent(grade, topic, generated);
    expect(review.status).toBe("pass");
  });
});

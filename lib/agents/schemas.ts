import { z } from "zod";

// ---------------------------------------------------------------------------
// Generator Agent
// ---------------------------------------------------------------------------

export const GeneratorInputSchema = z.object({
  grade: z.number().int().min(1).max(12),
  topic: z.string().trim().min(2).max(200),
});
export type GeneratorInput = z.infer<typeof GeneratorInputSchema>;

export const McqSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer: z.enum(["A", "B", "C", "D"]),
});
export type Mcq = z.infer<typeof McqSchema>;

export const GeneratorOutputSchema = z.object({
  explanation: z.string().min(1),
  mcqs: z.array(McqSchema).min(3).max(5),
});
export type GeneratorOutput = z.infer<typeof GeneratorOutputSchema>;

// ---------------------------------------------------------------------------
// Reviewer Agent
// ---------------------------------------------------------------------------

export const ReviewerInputSchema = z.object({
  grade: z.number().int().min(1).max(12),
  topic: z.string().trim().min(2).max(200),
  content: GeneratorOutputSchema,
});
export type ReviewerInput = z.infer<typeof ReviewerInputSchema>;

export const ReviewerOutputSchema = z.object({
  status: z.enum(["pass", "fail"]),
  feedback: z.array(z.string().min(1)),
});
export type ReviewerOutput = z.infer<typeof ReviewerOutputSchema>;

// ---------------------------------------------------------------------------
// Pipeline (Generator -> Reviewer -> optional one refinement pass)
// ---------------------------------------------------------------------------

export const PipelineResultSchema = z.object({
  input: GeneratorInputSchema,
  generated: GeneratorOutputSchema,
  review: ReviewerOutputSchema,
  refined: GeneratorOutputSchema.nullable(),
  refinedReview: ReviewerOutputSchema.nullable(),
});
export type PipelineResult = z.infer<typeof PipelineResultSchema>;

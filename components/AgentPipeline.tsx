"use client";

import { useState } from "react";
import StepIndicator, { type Step, type StepStatus } from "./StepIndicator";
import GeneratorOutputView from "./GeneratorOutputView";
import ReviewerFeedbackView from "./ReviewerFeedbackView";
import type { GeneratorOutput, ReviewerOutput } from "@/lib/agents/schemas";

const STEP_DEFS = [
  { key: "generate", label: "Generator Agent" },
  { key: "review", label: "Reviewer Agent" },
  { key: "refine", label: "Refine" },
  { key: "re-review", label: "Re-review" },
] as const;

type StepKey = (typeof STEP_DEFS)[number]["key"];

async function callAgent<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || `Request to ${url} failed`);
  }
  return json.output as T;
}

export default function AgentPipeline() {
  const [grade, setGrade] = useState(4);
  const [topic, setTopic] = useState("Types of angles");

  const [stepStatus, setStepStatus] = useState<Record<StepKey, StepStatus>>({
    generate: "pending",
    review: "pending",
    refine: "pending",
    "re-review": "pending",
  });
  const [generated, setGenerated] = useState<GeneratorOutput | null>(null);
  const [review, setReview] = useState<ReviewerOutput | null>(null);
  const [refined, setRefined] = useState<GeneratorOutput | null>(null);
  const [refinedReview, setRefinedReview] = useState<ReviewerOutput | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const steps: Step[] = STEP_DEFS.map((s) => ({ key: s.key, label: s.label, status: stepStatus[s.key] }));

  function setStep(key: StepKey, status: StepStatus) {
    setStepStatus((prev) => ({ ...prev, [key]: status }));
  }

  async function runPipeline() {
    setIsRunning(true);
    setErrorMessage(null);
    setGenerated(null);
    setReview(null);
    setRefined(null);
    setRefinedReview(null);
    setStepStatus({ generate: "pending", review: "pending", refine: "pending", "re-review": "pending" });

    try {
      // 1. Generator Agent
      setStep("generate", "running");
      const generatedOutput = await callAgent<GeneratorOutput>("/api/agents/generate", { grade, topic });
      setGenerated(generatedOutput);
      setStep("generate", "done");

      // 2. Reviewer Agent
      setStep("review", "running");
      const reviewOutput = await callAgent<ReviewerOutput>("/api/agents/review", {
        grade,
        topic,
        content: generatedOutput,
      });
      setReview(reviewOutput);
      setStep("review", reviewOutput.status === "pass" ? "done" : "failed");

      if (reviewOutput.status === "fail") {
        // 3. Refine: re-run the Generator with the reviewer's feedback embedded.
        // Per the brief: limit to exactly one refinement pass.
        setStep("refine", "running");
        const refinedOutput = await callAgent<GeneratorOutput>("/api/agents/generate", {
          grade,
          topic,
          feedback: reviewOutput.feedback,
        });
        setRefined(refinedOutput);
        setStep("refine", "done");

        // 4. Re-review the refined draft. This is a read-only check for
        // display purposes ("did the one refinement pass actually fix it?")
        // -- not a second refinement loop, which the brief caps at one.
        setStep("re-review", "running");
        const refinedReviewOutput = await callAgent<ReviewerOutput>("/api/agents/review", {
          grade,
          topic,
          content: refinedOutput,
        });
        setRefinedReview(refinedReviewOutput);
        setStep("re-review", refinedReviewOutput.status === "pass" ? "done" : "failed");
      } else {
        setStep("refine", "skipped");
        setStep("re-review", "skipped");
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Pipeline failed");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runPipeline();
        }}
        className="border border-line bg-surface-raised rounded-lg p-6 flex flex-col sm:flex-row gap-4 sm:items-end"
      >
        <div className="w-full sm:w-32">
          <label htmlFor="grade" className="block text-xs uppercase tracking-widest text-ink-soft mb-2">
            Grade
          </label>
          <select
            id="grade"
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            className="w-full border border-line rounded-md px-3 py-2 text-sm bg-white"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label htmlFor="topic" className="block text-xs uppercase tracking-widest text-ink-soft mb-2">
            Topic
          </label>
          <input
            id="topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Types of angles"
            className="w-full border border-line rounded-md px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isRunning || !topic.trim()}
          className="px-6 py-2.5 bg-indigo text-white rounded-md text-sm font-medium hover:bg-indigo-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
        >
          {isRunning ? "Running…" : "Run Pipeline"}
        </button>
      </form>

      {(isRunning || generated) && (
        <div className="border border-line bg-surface-raised rounded-lg p-6">
          <StepIndicator steps={steps} />
        </div>
      )}

      {errorMessage && (
        <div className="border border-amber/40 bg-amber-soft text-amber rounded-lg p-4 text-sm">
          {errorMessage}
        </div>
      )}

      {generated && (
        <section className="border border-line bg-surface-raised rounded-lg p-6">
          <h2 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-indigo text-white text-xs flex items-center justify-center">
              1
            </span>
            Generator Agent — Draft Output
          </h2>
          <GeneratorOutputView output={generated} />
        </section>
      )}

      {review && (
        <section className="border border-line bg-surface-raised rounded-lg p-6">
          <h2 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-indigo text-white text-xs flex items-center justify-center">
              2
            </span>
            Reviewer Agent — Verdict
          </h2>
          <ReviewerFeedbackView review={review} />
        </section>
      )}

      {refined && (
        <section className="border border-indigo/30 bg-surface-raised rounded-lg p-6">
          <h2 className="text-sm font-semibold text-ink mb-1 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-indigo text-white text-xs flex items-center justify-center">
              3
            </span>
            Generator Agent — Refined Output
          </h2>
          <p className="text-xs text-ink-soft mb-4 ml-7">
            Re-run with the Reviewer&apos;s feedback embedded (one refinement pass, per spec).
          </p>
          <GeneratorOutputView output={refined} />
        </section>
      )}

      {refinedReview && (
        <section className="border border-line bg-surface-raised rounded-lg p-6">
          <h2 className="text-sm font-semibold text-ink mb-1 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-indigo text-white text-xs flex items-center justify-center">
              4
            </span>
            Reviewer Agent — Re-review of Refined Output
          </h2>
          <p className="text-xs text-ink-soft mb-4 ml-7">
            Informational only — the pipeline doesn&apos;t loop again regardless of this result.
          </p>
          <ReviewerFeedbackView review={refinedReview} />
        </section>
      )}
    </div>
  );
}

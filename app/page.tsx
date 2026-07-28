import AgentPipeline from "@/components/AgentPipeline";
import { isUsingMockProvider } from "@/lib/llm";

export default function Home() {
  const usingMock = isUsingMockProvider();

  return (
    <main className="min-h-full">
      <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-widest text-indigo font-medium mb-3">
            Agent-Based · UI-Driven
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-ink mb-3">
            Educational Content Agent Pipeline
          </h1>
          <p className="text-ink-soft leading-relaxed">
            A <strong className="text-ink">Generator Agent</strong> drafts an explanation and
            multiple-choice questions for a grade and topic. A{" "}
            <strong className="text-ink">Reviewer Agent</strong> checks it for age-appropriateness,
            correctness, and clarity. If it fails, the Generator re-runs once with that feedback
            embedded.
          </p>
          {usingMock && (
            <div className="mt-4 text-xs text-indigo bg-indigo/5 border border-indigo/20 rounded-md px-3 py-2 inline-block">
              Running in <strong>mock mode</strong> (no ANTHROPIC_API_KEY set) — content is
              deterministic, not real LLM output. Try Grade 4-6 to see the refinement loop trigger;
              try Grade 9+ to see a first-pass pass. Set ANTHROPIC_API_KEY to use real generation.
            </div>
          )}
        </header>

        <AgentPipeline />
      </div>
    </main>
  );
}

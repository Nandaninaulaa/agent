import type { GeneratorOutput } from "@/lib/agents/schemas";

export default function GeneratorOutputView({ output }: { output: GeneratorOutput }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs uppercase tracking-widest text-ink-soft mb-2">Explanation</p>
        <p className="text-sm leading-relaxed text-ink bg-surface border border-line rounded-md p-4">
          {output.explanation}
        </p>
      </div>

      <div>
        <p className="text-xs uppercase tracking-widest text-ink-soft mb-2">
          Multiple Choice Questions ({output.mcqs.length})
        </p>
        <div className="space-y-3">
          {output.mcqs.map((mcq, i) => (
            <div key={i} className="border border-line rounded-md p-4 bg-surface">
              <p className="text-sm font-medium text-ink mb-2.5">
                {i + 1}. {mcq.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {mcq.options.map((option, optIdx) => {
                  const letter = ["A", "B", "C", "D"][optIdx];
                  const isCorrect = mcq.answer === letter;
                  return (
                    <div
                      key={optIdx}
                      className={`text-xs px-2.5 py-1.5 rounded flex gap-1.5 ${
                        isCorrect
                          ? "bg-green-soft text-green font-medium"
                          : "text-ink-soft"
                      }`}
                    >
                      <span className="font-mono-num">{letter}.</span>
                      <span>{option}</span>
                      {isCorrect && <span className="ml-auto">✓</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

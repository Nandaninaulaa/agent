import type { ReviewerOutput } from "@/lib/agents/schemas";

export default function ReviewerFeedbackView({ review }: { review: ReviewerOutput }) {
  const isPass = review.status === "pass";
  return (
    <div className="space-y-3">
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wide ${
          isPass ? "bg-green-soft text-green" : "bg-amber-soft text-amber"
        }`}
      >
        {isPass ? "✓ Pass" : "! Fail"}
      </div>

      {review.feedback.length > 0 ? (
        <ul className="space-y-2">
          {review.feedback.map((item, i) => (
            <li key={i} className="text-sm text-ink-soft flex gap-2">
              <span className="text-amber shrink-0">—</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">No issues found.</p>
      )}
    </div>
  );
}

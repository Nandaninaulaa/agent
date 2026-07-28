"use client";

export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";

export interface Step {
  key: string;
  label: string;
  status: StepStatus;
}

function StatusIcon({ status }: { status: StepStatus }) {
  if (status === "done") {
    return (
      <div className="w-7 h-7 rounded-full bg-green flex items-center justify-center text-white text-sm shrink-0">
        ✓
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className="w-7 h-7 rounded-full bg-amber flex items-center justify-center text-white text-sm shrink-0">
        !
      </div>
    );
  }
  if (status === "running") {
    return (
      <div className="w-7 h-7 rounded-full border-2 border-indigo border-t-transparent animate-spin shrink-0" />
    );
  }
  if (status === "skipped") {
    return (
      <div className="w-7 h-7 rounded-full border border-line flex items-center justify-center text-ink-soft/40 text-xs shrink-0">
        —
      </div>
    );
  }
  return <div className="w-7 h-7 rounded-full border border-line shrink-0" />;
}

export default function StepIndicator({ steps }: { steps: Step[] }) {
  return (
    <div className="flex items-start">
      {steps.map((step, i) => (
        <div key={step.key} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-2 w-28 text-center">
            <StatusIcon status={step.status} />
            <span
              className={`text-xs leading-tight ${
                step.status === "pending" ? "text-ink-soft/50" : "text-ink-soft"
              }`}
            >
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={`h-px flex-1 -mt-6 ${
                step.status === "done" || step.status === "failed" ? "bg-indigo/40" : "bg-line"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

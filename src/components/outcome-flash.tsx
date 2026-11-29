"use client";

export function OutcomeFlash({
  fromScore,
  toScore,
  savedInr,
  status,
  onDismiss,
}: {
  fromScore: number;
  toScore: number;
  savedInr: number;
  status: string;
  onDismiss: () => void;
}) {
  return (
    <div
      id="recovery-outcome-flash"
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[9999] mx-auto max-w-lg rounded-2xl border border-emerald-400/50 bg-gradient-to-r from-emerald-950 to-emerald-900 p-4 shadow-2xl shadow-emerald-950/80 sm:inset-x-auto sm:right-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
            Recovery outcome
          </p>
          <p className="mt-1 text-lg font-bold text-white">
            Risk {fromScore} → {toScore} ·{" "}
            <span className="capitalize text-emerald-200">{status.replace("_", " ")}</span>
          </p>
          <p className="mt-1 text-sm text-emerald-100">
            ₹{savedInr.toLocaleString("en-IN")} saved on this order · safe to dispatch when prepaid
            / confirmed
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-lg border border-white/20 px-2 py-1 text-xs text-zinc-300 hover:bg-white/10"
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
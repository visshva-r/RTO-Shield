import type { RiskSignal } from "@/lib/types";

export function RiskSignalPanel({
  signals,
  usedAi,
}: {
  signals: RiskSignal[];
  usedAi: boolean;
}) {
  return (
    <div className="rounded-xl border border-violet-500/25 bg-violet-950/20 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-violet-200">
          Hybrid risk signals
        </p>
        <span className="text-[10px] text-zinc-400">
          Rules + {usedAi ? "Gemini" : "rules-only"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {signals.map((s) => (
          <div
            key={s.id}
            className={`rounded-lg border px-2 py-2 text-xs ${
              s.triggered
                ? "border-rose-500/40 bg-rose-950/30 text-rose-100"
                : "border-emerald-500/25 bg-emerald-950/20 text-emerald-100"
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-semibold">{s.label}</span>
              <span className="text-[10px] opacity-80">
                {s.triggered ? `+${s.weight}` : "✓ clear"}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[10px] opacity-90">{s.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
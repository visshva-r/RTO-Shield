const STEPS = [
  "Analyzed",
  "Message sent",
  "Reply read",
  "Recovered",
] as const;

export function RecoveryTimeline({
  analyzed,
  messageSent,
  replyRead,
  recovered,
}: {
  analyzed: boolean;
  messageSent: boolean;
  replyRead: boolean;
  recovered: boolean;
}) {
  const flags = [analyzed, messageSent, replyRead, recovered];

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b0b14]/95 p-3 backdrop-blur-md">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
        Recovery timeline
      </p>
      <div className="flex items-center gap-1 sm:gap-2">
        {STEPS.map((label, i) => {
          const done = flags[i];
          return (
            <div key={label} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${
                  done
                    ? "bg-emerald-500 text-black"
                    : "border border-white/20 bg-white/5 text-zinc-500"
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-center text-[9px] leading-tight sm:text-[10px] ${
                  done ? "text-emerald-200" : "text-zinc-600"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
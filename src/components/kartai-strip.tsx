export function KartAiStrip() {
  return (
    <section className="mt-6 rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-950/50 to-emerald-950/30 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-200">
            Built for Indian D2C
          </p>
          <h3 className="mt-1 text-lg font-semibold text-white">
            RTO agent for chat-first sellers
          </h3>
          <p className="mt-2 max-w-2xl text-sm text-zinc-300">
            Plug into AI-native store builders like{" "}
            <span className="text-violet-200">KartAI</span> — score COD from WhatsApp
            orders, run recovery messages, and sync risk back to your seller dashboard.
            No courier API required for MVP.
          </p>
        </div>
        <div
          className="flex min-w-[220px] items-center gap-3 rounded-xl border border-emerald-500/30 bg-black/30 p-3"
          title="Demo integration — post-hackathon sync API"
        >
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400" />
          </span>
          <div>
            <p className="text-xs font-medium text-white">Demo Boutique</p>
            <p className="text-[10px] text-zinc-400">KartAI store · risk sync on</p>
          </div>
        </div>
      </div>
    </section>
  );
}
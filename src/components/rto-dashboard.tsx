"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DEMO_ORDER } from "@/lib/heuristics";
import { guidanceAfterRecovery } from "@/lib/message";
import { estimateRtoExposure } from "@/lib/risk-signals";
import { SAMPLE_ORDERS, type SampleTier } from "@/lib/samples";
import type {
  AnalyzeResult,
  InterventionType,
  MessageLanguage,
  ReplyResult,
  StoredOrder,
} from "@/lib/types";
import { KartAiStrip } from "./kartai-strip";
import { OutcomeFlash } from "./outcome-flash";
import { RecoveryTimeline } from "./recovery-timeline";
import { RiskSignalPanel } from "./risk-signal-panel";

const STORAGE_KEY = "rto-shield-orders";
const REPLY_DEMO =
  "Haan confirm, flat no 304 hai, near Shiv Mandir. UPI kar deti hoon";

function riskColor(level: string) {
  if (level === "high") return "text-rose-400 bg-rose-500/15 border-rose-500/30";
  if (level === "medium") return "text-amber-300 bg-amber-500/15 border-amber-500/30";
  return "text-emerald-300 bg-emerald-500/15 border-emerald-500/30";
}

function defaultIntervention(level: string): InterventionType {
  if (level === "high") return "prepaid_nudge";
  if (level === "medium") return "confirm_address";
  return "ship_ok";
}

function formatQueueStatus(status: StoredOrder["status"]) {
  if (status === "nudge_sent") return "Nudge sent";
  return status.replace("_", " ");
}

function AnalyzeSkeleton() {
  return (
    <div className="mt-4 animate-pulse space-y-3">
      <div className="h-8 w-40 rounded-full bg-white/10" />
      <div className="h-24 rounded-xl bg-white/10" />
      <div className="h-16 rounded-xl bg-white/10" />
      <div className="h-20 rounded-xl bg-white/10" />
    </div>
  );
}

export function RtoDashboard() {
  const [rawText, setRawText] = useState(DEMO_ORDER);
  const [loading, setLoading] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [baselineExposure, setBaselineExposure] = useState(0);
  const [intervention, setIntervention] = useState<InterventionType>("prepaid_nudge");
  const [language, setLanguage] = useState<MessageLanguage>("hinglish");
  const [replyText, setReplyText] = useState("");
  const [replyResult, setReplyResult] = useState<ReplyResult | null>(null);
  const [messageSent, setMessageSent] = useState(false);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcomeFlash, setOutcomeFlash] = useState<{
    fromScore: number;
    toScore: number;
    savedInr: number;
    status: string;
  } | null>(null);
  const [demoRunning, setDemoRunning] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setOrders(JSON.parse(saved) as StoredOrder[]);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    if (!outcomeFlash) return;
    const t = window.setTimeout(() => setOutcomeFlash(null), 8000);
    return () => window.clearTimeout(t);
  }, [outcomeFlash]);

  const currentExposure = useMemo(() => {
    if (!result) return 0;
    return estimateRtoExposure(result.order.amountInr, result.riskScore);
  }, [result]);

  const orderSavedInr = useMemo(() => {
    if (!result || baselineExposure === 0) return 0;
    return Math.max(0, baselineExposure - currentExposure);
  }, [result, baselineExposure, currentExposure]);

  const queueSavedInr = useMemo(() => {
    return orders.reduce((sum, o) => {
      const base = o.rtoAtRiskInr ?? estimateRtoExposure(o.order.amountInr, o.initialRiskScore);
      const now = estimateRtoExposure(o.order.amountInr, o.riskScore);
      return sum + Math.max(0, base - now);
    }, 0);
  }, [orders]);

  const recovered =
    replyResult?.newStatus === "prepaid" ||
    replyResult?.newStatus === "confirmed" ||
    (replyResult?.newRiskScore ?? 100) < 30;

  async function regenIntervention(order: AnalyzeResult["order"], type: InterventionType, lang: MessageLanguage) {
    setRegenLoading(true);
    try {
      const res = await fetch("/api/intervention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order, intervention: type, language: lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Regenerate failed");
      setResult((r) =>
        r
          ? {
              ...r,
              whatsappMessage: data.whatsappMessage,
              usedAi: r.usedAi || data.usedAi,
            }
          : r,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Regenerate failed");
    } finally {
      setRegenLoading(false);
    }
  }

  function applyIntervention(type: InterventionType) {
    setIntervention(type);
    if (result) void regenIntervention(result.order, type, language);
  }

  function applyLanguage(lang: MessageLanguage) {
    setLanguage(lang);
    if (result) void regenIntervention(result.order, intervention, lang);
  }

  function loadSample(tier: SampleTier) {
    setRawText(SAMPLE_ORDERS[tier].text);
    setResult(null);
    setReplyResult(null);
    setReplyText("");
    setMessageSent(false);
  }

  function loadOrderFromQueue(o: StoredOrder) {
    setRawText(o.order.rawText);
    setResult({
      order: o.order,
      riskScore: o.riskScore,
      riskLevel: o.riskLevel,
      reasons: o.reasons,
      recommendation: o.recommendation,
      whatsappMessage: o.whatsappMessage,
      usedAi: o.usedAi,
      signals: o.signals,
      initialRiskScore: o.initialRiskScore,
      rtoAtRiskInr: o.rtoAtRiskInr,
      pincodeInsight: o.pincodeInsight ?? null,
    });
    setBaselineExposure(o.rtoAtRiskInr);
    setActiveOrderId(o.id);
    setIntervention(defaultIntervention(o.riskLevel));
    const recovered = o.status === "prepaid" || o.status === "confirmed";
    if (recovered) {
      setMessageSent(true);
      setReplyText(REPLY_DEMO);
      setReplyResult({
        intent: o.status === "prepaid" ? "prepaid" : "confirm",
        summary:
          o.replySummary ??
          "Buyer confirmed via WhatsApp (restored from queue)",
        newRiskScore: o.riskScore,
        newRiskLevel: o.riskLevel,
        newStatus: o.status,
        usedAi: o.usedAi,
      });
    } else if (o.status === "nudge_sent") {
      setMessageSent(true);
      setReplyText("");
      setReplyResult(null);
    } else {
      setReplyText("");
      setReplyResult(null);
      setMessageSent(false);
    }
    setOutcomeFlash(null);
  }

  async function analyze(textOverride?: string) {
    const text = textOverride ?? rawText;
    if (textOverride) setRawText(textOverride);
    setLoading(true);
    setError(null);
    setReplyResult(null);
    setReplyText("");
    setMessageSent(false);
    setOutcomeFlash(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analyze failed");
      const analyzed = data as AnalyzeResult;
      const nextIntervention = defaultIntervention(analyzed.riskLevel);
      setIntervention(nextIntervention);
      setResult(analyzed);
      setBaselineExposure(analyzed.rtoAtRiskInr);

      setOrders((prev) => {
        const existing = prev.find((o) => o.order.rawText.trim() === text.trim());
        const id = existing?.id ?? crypto.randomUUID();
        const stored: StoredOrder = {
          ...analyzed,
          id,
          createdAt: existing?.createdAt ?? new Date().toISOString(),
          status: "pending",
          replySummary: undefined,
        };
        setActiveOrderId(id);
        const without = existing ? prev.filter((o) => o.id !== existing.id) : prev;
        return [stored, ...without].slice(0, 20);
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function runJudgeDemo() {
    setDemoRunning(true);
    setError(null);
    try {
      await analyze(SAMPLE_ORDERS.high.text);
      window.setTimeout(() => {
        timelineRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    } finally {
      setDemoRunning(false);
    }
  }

  async function classifyReply() {
    if (!result) return;
    setLoading(true);
    setError(null);
    const scoreBefore = result.riskScore;
    const exposureBefore = baselineExposure;
    try {
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reply: replyText,
          currentScore: result.riskScore,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reply failed");
      setReplyResult(data as ReplyResult);

      const guidance = guidanceAfterRecovery(data.newStatus, data.newRiskLevel);

      setOrders((prev) =>
        prev.map((o) =>
          o.id === activeOrderId
            ? {
                ...o,
                riskScore: data.newRiskScore,
                riskLevel: data.newRiskLevel,
                status: data.newStatus,
                reasons: guidance.reasons,
                recommendation: guidance.recommendation,
                replySummary: data.summary,
              }
            : o,
        ),
      );
      setResult((r) =>
        r
          ? {
              ...r,
              riskScore: data.newRiskScore,
              riskLevel: data.newRiskLevel,
              reasons: guidance.reasons,
              recommendation: guidance.recommendation,
            }
          : r,
      );

      const savedInr = Math.max(
        0,
        exposureBefore -
          estimateRtoExposure(result.order.amountInr, data.newRiskScore as number),
      );
      setOutcomeFlash({
        fromScore: scoreBefore,
        toScore: data.newRiskScore,
        savedInr,
        status: data.newStatus,
      });
      window.setTimeout(() => {
        timelineRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function markMessageSent() {
    setMessageSent(true);
    if (activeOrderId) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === activeOrderId && (o.status === "pending" || o.status === "hold")
            ? { ...o, status: "nudge_sent" as const }
            : o,
        ),
      );
    }
    requestAnimationFrame(() => {
      timelineRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function waLink() {
    if (!result?.order.phone) return null;
    const phone = result.order.phone.replace(/\D/g, "").slice(-10);
    const text = encodeURIComponent(result.whatsappMessage);
    return `https://wa.me/91${phone}?text=${text}`;
  }

  const wa = waLink();

  return (
    <div className="min-h-screen bg-[#0b0b14] text-zinc-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-violet-900/25 to-transparent" />
      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="mb-8">
          <p className="text-sm uppercase tracking-[0.2em] text-violet-300">
            Think Loop · Code to Cart Buildathon
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            RTO<span className="text-emerald-400">Shield</span>
          </h1>
          <p className="mt-3 max-w-2xl text-base text-zinc-300">
            Pre-ship COD recovery for Instagram & WhatsApp sellers — hybrid AI
            scores risk, then drafts WhatsApp interventions before you dispatch.
          </p>
          <p className="mt-2 text-sm text-amber-200/90">
            COD RTO erases <strong className="text-amber-100">25–40% margin</strong> on chat orders
            — score <em className="text-zinc-300 not-italic">before</em> you ship.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void runJudgeDemo()}
              disabled={loading || demoRunning}
              className="rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:bg-violet-400 disabled:opacity-50"
            >
              {demoRunning || (loading && !result) ? "Running demo…" : "▶ Run judge demo"}
            </button>
            <span className="text-[10px] text-zinc-500">High-risk sample → analyze → scroll to results</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
              Queue saved · ₹{queueSavedInr.toLocaleString("en-IN")}
            </span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
              Gemini 3.8 + rule signals + pincode network
            </span>
          </div>
        </header>

        {result && (
          <div
            ref={timelineRef}
            className="sticky top-2 z-30 rounded-xl shadow-lg shadow-black/30"
          >
            <RecoveryTimeline
              analyzed={Boolean(result)}
              messageSent={messageSent}
              replyRead={Boolean(replyResult)}
              recovered={recovered}
            />
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-violet-500/20 bg-white/5 p-5 shadow-lg shadow-black/20 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white">1. Order from chat</h2>
            <p className="mt-1 text-xs text-zinc-500">Load a sample or paste a messy DM</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(SAMPLE_ORDERS) as SampleTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => loadSample(tier)}
                  className="rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-violet-400/40"
                >
                  {SAMPLE_ORDERS[tier].label}
                </button>
              ))}
            </div>
            <textarea
              className="mt-3 h-44 w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-zinc-100 outline-none ring-violet-500 focus:ring-2"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste Instagram / WhatsApp order..."
            />
            <button
              type="button"
              onClick={() => void analyze()}
              disabled={loading}
              className="mt-3 w-full rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {loading ? "Analyzing…" : "Analyze COD risk"}
            </button>
            {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
          </section>

          <section className="rounded-2xl border border-violet-500/20 bg-white/5 p-5 shadow-lg shadow-black/20 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white">2. Risk & action</h2>
            {loading && !result ? (
              <AnalyzeSkeleton />
            ) : !result ? (
              <p className="mt-6 text-sm text-zinc-500">
                Run analysis to see hybrid signals, ₹ exposure, and WhatsApp draft.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
                    <p className="text-[10px] uppercase text-rose-200/80">₹ at risk</p>
                    <p className="text-xl font-bold text-rose-200">
                      ₹{baselineExposure.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                    <p className="text-[10px] uppercase text-emerald-200/80">₹ saved (order)</p>
                    <p className="text-xl font-bold text-emerald-200">
                      ₹{orderSavedInr.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold uppercase ${riskColor(result.riskLevel)}`}
                >
                  Risk {result.riskScore} / {result.riskLevel}
                  {result.initialRiskScore !== result.riskScore && (
                    <span className="text-[10px] normal-case opacity-80">
                      from {result.initialRiskScore}
                    </span>
                  )}
                  {result.usedAi && (
                    <span className="rounded bg-violet-500/30 px-2 py-0.5 text-[10px] normal-case text-violet-100">
                      AI
                    </span>
                  )}
                </div>
                {result.pincodeInsight && (
                  <p className="rounded-lg border border-amber-500/20 bg-amber-950/20 px-3 py-2 text-xs text-amber-100">
                    Pincode {result.pincodeInsight.pincode || "—"} ·{" "}
                    <b>{result.pincodeInsight.rtoPercent}%</b> network RTO ·{" "}
                    {result.pincodeInsight.area}
                  </p>
                )}
                <RiskSignalPanel signals={result.signals} usedAi={result.usedAi} />
                <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">
                  {result.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="text-sm text-zinc-400">{result.recommendation}</p>

                <div>
                  <p className="text-xs font-medium text-zinc-400">Intervention</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(
                      [
                        ["prepaid_nudge", "Prepaid nudge"],
                        ["confirm_address", "Confirm address"],
                        ["ship_ok", "Ship OK"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => applyIntervention(id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                          intervention === id
                            ? "bg-violet-500 text-white"
                            : "border border-white/15 bg-black/30 text-zinc-300"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    {(["hinglish", "english"] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => applyLanguage(lang)}
                        className={`rounded-lg px-3 py-1 text-xs capitalize ${
                          language === lang
                            ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
                            : "text-zinc-500"
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/30 p-3 text-sm text-emerald-50">
                  {regenLoading ? "Regenerating message…" : result.whatsappMessage}
                </div>
                <div className="flex flex-wrap gap-2">
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      onClick={markMessageSent}
                      className="rounded-lg bg-[#25D366] px-4 py-2 text-sm font-semibold text-black"
                    >
                      Open WhatsApp
                    </a>
                  ) : (
                    <span className="text-xs text-amber-300">Add phone in order for wa.me link</span>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(result.whatsappMessage);
                      setCopied(true);
                      markMessageSent();
                      window.setTimeout(() => setCopied(false), 2000);
                    }}
                    className="rounded-lg border border-white/15 px-4 py-2 text-sm"
                  >
                    {copied ? "Copied!" : "Copy message"}
                  </button>
                  <button
                    type="button"
                    onClick={markMessageSent}
                    disabled={messageSent}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      messageSent
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                        : "border-white/25 bg-white/10 text-zinc-100"
                    }`}
                  >
                    {messageSent ? "Sent · step 2 done" : "Mark sent"}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-2xl border border-violet-500/20 bg-white/5 p-5">
          <h2 className="text-lg font-semibold text-white">
            3. Buyer reply (conversational recovery)
          </h2>
          <textarea
            className="mt-3 h-24 w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm outline-none ring-violet-500 focus:ring-2 disabled:opacity-50"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            disabled={!result}
            placeholder="Paste buyer reply after WhatsApp nudge…"
          />
          {result && !replyText && (
            <button
              type="button"
              className="mt-2 text-xs text-violet-300 underline"
              onClick={() => setReplyText(REPLY_DEMO)}
            >
              Load demo reply (mentor)
            </button>
          )}
          <button
            type="button"
            onClick={classifyReply}
            disabled={!result || loading || !replyText.trim()}
            className="mt-3 rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Classify reply & update risk
          </button>
          {replyResult && (
            <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                Reply classified
              </p>
              <p className="mt-1 text-sm font-medium text-white">{replyResult.summary}</p>
              <p className="mt-2 text-sm text-emerald-200">
                New risk <strong>{replyResult.newRiskScore}</strong> ({replyResult.newRiskLevel}) ·{" "}
                status: <span className="capitalize">{formatQueueStatus(replyResult.newStatus)}</span>
                {replyResult.usedAi ? " · AI" : " · rules"}
              </p>
              <p className="mt-2 text-xs text-emerald-300/90">{result?.recommendation}</p>
            </div>
          )}
          {replyResult && result && (
            <div
              id="recovery-outcome-inline"
              className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-900/30 p-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                Recovery outcome
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                Risk {result.initialRiskScore} → {replyResult.newRiskScore} ·{" "}
                {formatQueueStatus(replyResult.newStatus)} · ₹
                {orderSavedInr.toLocaleString("en-IN")} saved on this order
              </p>
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Risk queue</h2>
            <p className="text-sm text-emerald-300">
              Total recovered · <b>₹{queueSavedInr.toLocaleString("en-IN")}</b>
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-500">Click a row to reopen that order</p>
            <button
              type="button"
              className="text-xs text-zinc-500 underline hover:text-zinc-300"
              onClick={() => {
                localStorage.removeItem(STORAGE_KEY);
                setOrders([]);
                setActiveOrderId(null);
              }}
            >
              Clear queue
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-zinc-500">
                <tr>
                  <th className="pb-2">Buyer</th>
                  <th className="pb-2">Risk</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-zinc-600">
                      No orders yet
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => loadOrderFromQueue(o)}
                      className={`cursor-pointer border-t border-white/5 transition hover:bg-white/5 ${
                        activeOrderId === o.id ? "bg-violet-500/10" : ""
                      }`}
                    >
                      <td className="py-2">{o.order.buyerName}</td>
                      <td className="py-2">
                        {o.riskScore} ({o.riskLevel})
                      </td>
                      <td className="py-2">{formatQueueStatus(o.status)}</td>
                      <td className="py-2">₹{o.order.amountInr || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <KartAiStrip />

        {outcomeFlash &&
          typeof document !== "undefined" &&
          createPortal(
            <OutcomeFlash
              fromScore={outcomeFlash.fromScore}
              toScore={outcomeFlash.toScore}
              savedInr={outcomeFlash.savedInr}
              status={outcomeFlash.status}
              onDismiss={() => setOutcomeFlash(null)}
            />,
            document.body,
          )}
      </div>
    </div>
  );
}
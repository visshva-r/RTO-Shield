"use client";

import { useEffect, useMemo, useState } from "react";
import { DEMO_ORDER } from "@/lib/heuristics";
import { guidanceAfterRecovery } from "@/lib/message";
import type { AnalyzeResult, ReplyResult, StoredOrder } from "@/lib/types";

const STORAGE_KEY = "rto-shield-orders";

const REPLY_DEMO =
  "Haan confirm, flat no 304 hai, near Shiv Mandir. UPI kar deti hoon";

function riskColor(level: string) {
  if (level === "high") return "text-rose-400 bg-rose-500/15 border-rose-500/30";
  if (level === "medium") return "text-amber-300 bg-amber-500/15 border-amber-500/30";
  return "text-emerald-300 bg-emerald-500/15 border-emerald-500/30";
}

export function RtoDashboard() {
  const [rawText, setRawText] = useState(DEMO_ORDER);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyResult, setReplyResult] = useState<ReplyResult | null>(null);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const savedInr = useMemo(() => {
    return orders.filter((o) => o.status === "prepaid" || o.riskScore < 30).length * 150;
  }, [orders]);

  async function analyze() {
    setLoading(true);
    setError(null);
    setReplyResult(null);
    setReplyText("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analyze failed");
      setResult(data as AnalyzeResult);

      const stored: StoredOrder = {
        ...(data as AnalyzeResult),
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        status: "pending",
      };
      setOrders((prev) => [stored, ...prev].slice(0, 20));
      setActiveOrderId(stored.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function classifyReply() {
    if (!result) return;
    setLoading(true);
    setError(null);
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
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
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="mb-8">
          <p className="text-sm uppercase tracking-[0.2em] text-violet-300">
            Think Loop · Code to Cart Buildathon
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white">
            RTO<span className="text-emerald-400">Shield</span>
          </h1>
          <p className="mt-2 max-w-2xl text-zinc-400">
            Paste a messy WhatsApp COD order → AI scores RTO risk → send recovery
            message before you ship.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-violet-500/20 bg-white/5 p-5">
            <h2 className="text-lg font-semibold text-white">1. Order from chat</h2>
            <textarea
              className="mt-3 h-44 w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-zinc-100 outline-none ring-violet-500 focus:ring-2"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste Instagram / WhatsApp order..."
            />
            <button
              type="button"
              onClick={analyze}
              disabled={loading}
              className="mt-3 w-full rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {loading ? "Analyzing…" : "Analyze COD risk"}
            </button>
            {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
          </section>

          <section className="rounded-2xl border border-violet-500/20 bg-white/5 p-5">
            <h2 className="text-lg font-semibold text-white">2. Risk & action</h2>
            {!result ? (
              <p className="mt-6 text-sm text-zinc-500">
                Run analysis to see score, reasons, and WhatsApp draft.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold uppercase ${riskColor(result.riskLevel)}`}
                >
                  Risk {result.riskScore} / {result.riskLevel}
                  {result.usedAi && (
                    <span className="rounded bg-violet-500/30 px-2 py-0.5 text-[10px] normal-case text-violet-100">
                      AI
                    </span>
                  )}
                </div>
                <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">
                  {result.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="text-sm text-zinc-400">{result.recommendation}</p>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/30 p-3 text-sm text-emerald-50">
                  {result.whatsappMessage}
                </div>
                <div className="flex flex-wrap gap-2">
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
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
                      window.setTimeout(() => setCopied(false), 2000);
                    }}
                    className="rounded-lg border border-white/15 px-4 py-2 text-sm"
                  >
                    {copied ? "Copied!" : "Copy message"}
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
            disabled={!result || loading}
            className="mt-3 rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Classify reply & update risk
          </button>
          {replyResult && (
            <p className="mt-3 text-sm text-emerald-300">
              {replyResult.summary} → new risk {replyResult.newRiskScore} (
              {replyResult.newRiskLevel}) · status: {replyResult.newStatus}
              {replyResult.usedAi ? " · AI" : " · rules"}
            </p>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Risk queue</h2>
            <p className="text-sm text-emerald-300">
              Est. ₹ saved: <b>₹{savedInr.toLocaleString("en-IN")}</b>
            </p>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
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
                    <tr key={o.id} className="border-t border-white/5">
                      <td className="py-2">{o.order.buyerName}</td>
                      <td className="py-2">
                        {o.riskScore} ({o.riskLevel})
                      </td>
                      <td className="py-2 capitalize">{o.status}</td>
                      <td className="py-2">₹{o.order.amountInr || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
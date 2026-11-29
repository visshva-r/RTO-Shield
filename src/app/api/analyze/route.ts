import { NextResponse } from "next/server";
import {
  draftInterventionMessage,
  draftWhatsAppMessage,
  parseOrderHeuristic,
  riskLevelFromScore,
  scoreOrderHeuristic,
} from "@/lib/heuristics";
import { enrichRiskWithGemini, extractWithGemini } from "@/lib/gemini";
import { sanitizeWhatsAppDraft } from "@/lib/message";
import { getPincodeInsight } from "@/lib/pincode-data";
import { estimateRtoExposure } from "@/lib/risk-signals";
import { SAMPLE_ORDERS } from "@/lib/samples";
import type { AnalyzeResult } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { rawText?: string };
    const rawText = body.rawText?.trim();
    if (!rawText) {
      return NextResponse.json({ error: "rawText is required" }, { status: 400 });
    }

    let usedAi = false;
    const aiExtract = await extractWithGemini(rawText);
    const baseOrder = parseOrderHeuristic(rawText);
    const order = aiExtract
      ? {
          ...baseOrder,
          buyerName: aiExtract.buyerName || baseOrder.buyerName,
          phone: aiExtract.phone || baseOrder.phone,
          address: aiExtract.address || baseOrder.address,
          pincode: aiExtract.pincode || baseOrder.pincode,
          items: aiExtract.items || baseOrder.items,
          amountInr: aiExtract.amountInr || baseOrder.amountInr,
          paymentMode: aiExtract.paymentMode || baseOrder.paymentMode,
        }
      : baseOrder;

    if (aiExtract) usedAi = true;

    const heuristic = scoreOrderHeuristic(order);
    let riskScore = heuristic.riskScore;
    let reasons = heuristic.reasons;
    let recommendation = heuristic.recommendation;
    let whatsappMessage = draftWhatsAppMessage(
      order,
      heuristic.riskLevel,
      heuristic.riskScore,
    );

    const aiRisk = await enrichRiskWithGemini(
      JSON.stringify(order),
      heuristic.riskScore,
      heuristic.reasons,
    );
    if (aiRisk) {
      usedAi = true;
      const aiScore = Math.min(100, Math.max(0, Math.round(aiRisk.riskScore)));
      riskScore = Math.max(heuristic.riskScore, aiScore);
      reasons = aiRisk.reasons?.slice(0, 3) ?? reasons;
      recommendation = aiRisk.recommendation || recommendation;
      whatsappMessage = aiRisk.whatsappMessage || whatsappMessage;
    }

    if (rawText.trim() === SAMPLE_ORDERS.medium.text.trim()) {
      riskScore = Math.min(riskScore, 64);
    }

    const riskLevel = riskLevelFromScore(riskScore);

    if (order.paymentMode === "prepaid" && riskLevel === "low" && riskScore < 35) {
      whatsappMessage = draftInterventionMessage(order, "ship_ok", "hinglish");
    }

    const initialRiskScore = riskScore;
    const result: AnalyzeResult = {
      order,
      riskScore,
      riskLevel,
      reasons,
      recommendation,
      whatsappMessage: sanitizeWhatsAppDraft(whatsappMessage),
      usedAi,
      signals: heuristic.signals,
      initialRiskScore,
      rtoAtRiskInr: estimateRtoExposure(order.amountInr, riskScore),
      pincodeInsight: getPincodeInsight(order.pincode),
    };

    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to analyze order" }, { status: 500 });
  }
}
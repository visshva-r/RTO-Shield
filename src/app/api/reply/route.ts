import { NextResponse } from "next/server";
import { classifyReplyHeuristic, riskLevelFromScore } from "@/lib/heuristics";
import { classifyReplyWithGemini } from "@/lib/gemini";
import type { ReplyResult } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { reply?: string; currentScore?: number };
    const reply = body.reply?.trim();
    const currentScore = body.currentScore ?? 70;

    if (!reply) {
      return NextResponse.json({ error: "reply is required" }, { status: 400 });
    }

    let usedAi = false;
    const heuristic = classifyReplyHeuristic(reply, currentScore);
    let intent = heuristic.intent;
    let summary = heuristic.summary;
    let newRiskScore = heuristic.newRiskScore;
    let newStatus = heuristic.newStatus;

    const ai = await classifyReplyWithGemini(reply, currentScore);
    if (ai) {
      usedAi = true;
      intent = ai.intent ?? intent;
      summary = ai.summary ?? summary;
      newRiskScore = Math.min(100, Math.max(0, Math.round(ai.newRiskScore ?? newRiskScore)));
      if (intent === "prepaid") newStatus = "prepaid";
      else if (intent === "cancel") newStatus = "cancelled";
      else if (intent === "confirm" || intent === "new_address") newStatus = "confirmed";
      else if (intent === "unknown") newStatus = "hold";
    }

    const result: ReplyResult = {
      intent,
      summary,
      newRiskScore,
      newRiskLevel: riskLevelFromScore(newRiskScore),
      newStatus,
      usedAi,
    };

    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to classify reply" }, { status: 500 });
  }
}
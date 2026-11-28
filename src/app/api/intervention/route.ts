import { NextResponse } from "next/server";
import { draftInterventionMessage } from "@/lib/heuristics";
import { draftInterventionWithGemini } from "@/lib/gemini";
import { sanitizeWhatsAppDraft } from "@/lib/message";
import type {
  InterventionType,
  MessageLanguage,
  ParsedOrder,
} from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      order?: ParsedOrder;
      intervention?: InterventionType;
      language?: MessageLanguage;
    };
    const order = body.order;
    const intervention = body.intervention ?? "confirm_address";
    const language = body.language ?? "hinglish";

    if (!order) {
      return NextResponse.json({ error: "order is required" }, { status: 400 });
    }

    let usedAi = false;
    let whatsappMessage = draftInterventionMessage(order, intervention, language);

    const ai = await draftInterventionWithGemini(
      JSON.stringify(order),
      intervention,
      language,
    );
    if (ai?.whatsappMessage) {
      usedAi = true;
      whatsappMessage = ai.whatsappMessage;
    }

    const looksHinglish = /(\bkar\b|karein|aapka|ji\b|haan|dhanyavad|kr\b|dein)/i.test(
      whatsappMessage,
    );
    if (language === "english" && looksHinglish) {
      whatsappMessage = draftInterventionMessage(order, intervention, "english");
    }

    return NextResponse.json({
      whatsappMessage: sanitizeWhatsAppDraft(whatsappMessage),
      usedAi,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to draft intervention" }, { status: 500 });
  }
}
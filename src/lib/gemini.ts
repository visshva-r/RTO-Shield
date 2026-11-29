const DEFAULT_MODEL = "gemini-3.8-flash";

function getModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim();
}

async function geminiJson<T>(prompt: string): Promise<T | null> {
  const key = getApiKey();
  if (!key) return null;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${getModel()}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!res.ok) {
    console.error("Gemini error", await res.text());
    return null;
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function extractWithGemini(rawText: string) {
  return geminiJson<{
    buyerName: string;
    phone: string;
    address: string;
    pincode: string;
    items: string;
    amountInr: number;
    paymentMode: "cod" | "prepaid" | "unknown";
  }>(`Extract order fields from this Indian Instagram/WhatsApp seller chat. Return JSON only with keys: buyerName, phone (10 digits), address, pincode, items, amountInr (number), paymentMode (cod|prepaid|unknown).

Chat:
"""
${rawText}
"""`);
}

export async function enrichRiskWithGemini(
  orderJson: string,
  heuristicScore: number,
  reasons: string[],
) {
  return geminiJson<{
    riskScore: number;
    reasons: string[];
    recommendation: string;
    whatsappMessage: string;
  }>(`You are RTO Shield for Indian D2C COD sellers. Given order JSON, heuristic score ${heuristicScore}, and reasons ${JSON.stringify(reasons)}, return JSON: riskScore (0-100 integer; do not go more than 12 points below heuristic unless prepaid with complete address), reasons (array of 3 short strings), recommendation (one sentence), whatsappMessage (Hinglish mix Hindi+English required, under 420 chars, include UPI nudge if score>=65). Do NOT use bracket placeholders like [Link] or [UPI_LINK]; write natural text only.

Order:
${orderJson}`);
}

export async function classifyReplyWithGemini(reply: string, currentScore: number) {
  return geminiJson<{
    intent: "confirm" | "cancel" | "new_address" | "prepaid" | "unknown";
    summary: string;
    newRiskScore: number;
  }>(`Classify this buyer WhatsApp reply for COD order risk ${currentScore}. Return JSON: intent (confirm|cancel|new_address|prepaid|unknown), summary (short), newRiskScore (0-100).

Reply: """${reply}"""`);
}

export async function draftInterventionWithGemini(
  orderJson: string,
  intervention: string,
  language: string,
) {
  return geminiJson<{ whatsappMessage: string }>(
    `Write a WhatsApp message for Indian D2C seller. Intervention: ${intervention}. Language: ${language}. If language is english, use ONLY English (zero Hindi/Hinglish words). If hinglish, mix Hindi+English naturally. Under 400 chars. No bracket placeholders or fake payment URLs. Order: ${orderJson}. Return JSON: { "whatsappMessage": "..." }`,
  );
}

export function hasGeminiKey(): boolean {
  return Boolean(getApiKey());
}
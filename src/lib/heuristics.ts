import type { ParsedOrder, RiskLevel } from "./types";

export const DEMO_ORDER = `Priya Sharma
9876543210
2 cotton kurtis size M
₹2400 COD
deliver Baner Pune near mall`;

export function parseOrderHeuristic(rawText: string): ParsedOrder {
  const text = rawText.trim();
  const phoneMatch = text.match(/(?:\+91[\s-]?)?[6-9]\d{9}/);
  const pincodeMatch = text.match(/\b[1-9]\d{5}\b/);
  const amountMatch =
    text.match(/₹\s*([\d,]+)/i) ||
    text.match(/(?:rs\.?|inr)\s*([\d,]+)/i) ||
    text.match(/\b(\d{3,6})\s*(?:rupees|rs)?\b/i);

  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const buyerName =
    lines.find((l) => !/\d{5,}/.test(l) && l.length < 40 && !/cod|prepaid|₹/i.test(l)) ||
    "Buyer";

  const paymentMode = /prepaid|upi|paid/i.test(text)
    ? "prepaid"
    : /cod|cash on delivery/i.test(text)
      ? "cod"
      : "unknown";

  const amountInr = amountMatch
    ? parseInt(amountMatch[1].replace(/,/g, ""), 10)
    : 0;

  const addressLine =
    lines.find((l) =>
      /(flat|house|street|road|nagar|pune|mumbai|delhi|bangalore|hyderabad|chennai|kolkata|near|sector|pin)/i.test(
        l,
      ),
    ) || lines.slice(2).join(", ") || "Address not fully provided";

  const itemsLine =
    lines.find((l) => /kurti|saree|dress|piece|size|qty|order|item|product/i.test(l)) ||
    lines[1] ||
    "Order items";

  return {
    buyerName: buyerName.replace(/\d+/g, "").trim() || "Buyer",
    phone: phoneMatch?.[0].replace(/\D/g, "").slice(-10) || "",
    address: addressLine,
    pincode: pincodeMatch?.[0] ?? "",
    items: itemsLine,
    amountInr,
    paymentMode,
    rawText: text,
  };
}

export function scoreOrderHeuristic(order: ParsedOrder): {
  riskScore: number;
  riskLevel: RiskLevel;
  reasons: string[];
  recommendation: string;
} {
  let score = 28;
  const reasons: string[] = [];

  if (!order.pincode) {
    score += 22;
    reasons.push("No 6-digit pincode in the order");
  }
  if (order.address.length < 25 || !/(flat|house|no\.|#|sector|road|street)/i.test(order.address)) {
    score += 18;
    reasons.push("Address looks incomplete (no flat/landmark)");
  }
  if (order.amountInr >= 2000) {
    score += 12;
    reasons.push(`High COD value (₹${order.amountInr || "unknown"})`);
  }
  if (!order.phone) {
    score += 15;
    reasons.push("Phone number missing");
  }
  if (order.paymentMode === "cod" || order.paymentMode === "unknown") {
    score += 8;
    reasons.push("Cash on delivery order");
  }
  if (/new customer|first order|pehli bar/i.test(order.rawText)) {
    score += 10;
    reasons.push("First-time buyer signal in chat");
  }

  score = Math.min(100, Math.max(5, score));

  let riskLevel: RiskLevel = "low";
  if (score >= 65) riskLevel = "high";
  else if (score >= 40) riskLevel = "medium";

  const recommendation =
    riskLevel === "high"
      ? "Hold dispatch. Send WhatsApp address confirmation + prepaid nudge before shipping."
      : riskLevel === "medium"
        ? "Send quick WhatsApp confirmation, then ship if buyer replies positively."
        : "Safe to ship after a standard confirmation message.";

  const topReasons = reasons.slice(0, 3);
  if (topReasons.length === 0) {
    topReasons.push("Repeat buyer pattern", "Complete address", "Moderate order value");
  }

  return { riskScore: score, riskLevel, reasons: topReasons, recommendation };
}

export function draftWhatsAppMessage(
  order: ParsedOrder,
  riskLevel: RiskLevel,
  riskScore: number,
): string {
  const name = order.buyerName.split(" ")[0] || "there";
  const amount = order.amountInr ? `₹${order.amountInr}` : "your order";

  if (riskLevel === "high") {
    return `Hi ${name}! Your order (${order.items}, ${amount}) is ready 🎉 Please confirm your full address with landmark. Pay now via UPI and get ₹50 off + priority dispatch. Reply with your full address or send UPI payment to confirm.`;
  }
  if (riskLevel === "medium") {
    return `Hi ${name}! Confirming your COD order (${order.items}, ${amount}). Please reply with your complete delivery address + pincode so we can ship today.`;
  }
  return `Hi ${name}! Your order (${order.items}, ${amount}) is packed. Reply "confirm" to dispatch today. Thank you!`;
}

export function classifyReplyHeuristic(
  reply: string,
  currentScore: number,
): {
  intent: "confirm" | "cancel" | "new_address" | "prepaid" | "unknown";
  summary: string;
  newRiskScore: number;
  newStatus: "pending" | "confirmed" | "prepaid" | "cancelled" | "hold";
} {
  const t = reply.toLowerCase();

  if (/cancel|mat chahiye|nahi chahiye|return mat/i.test(t)) {
    return {
      intent: "cancel",
      summary: "Buyer requested cancellation",
      newRiskScore: Math.max(5, currentScore - 40),
      newStatus: "cancelled",
    };
  }
  if (/upi|paid|payment|kar diya|kar deti|prepaid/i.test(t)) {
    return {
      intent: "prepaid",
      summary: "Buyer agreed to prepaid / UPI",
      newRiskScore: Math.min(20, Math.max(8, currentScore - 50)),
      newStatus: "prepaid",
    };
  }
  if (/(flat|house|no\.|near|sector|pincode|\d{6})/i.test(t) || /confirm|haan|yes|theek/i.test(t)) {
    return {
      intent: /flat|near|\d{6}/i.test(t) ? "new_address" : "confirm",
      summary: "Buyer confirmed details / shared address",
      newRiskScore: Math.min(35, Math.max(10, currentScore - 45)),
      newStatus: "confirmed",
    };
  }
  return {
    intent: "unknown",
    summary: "Could not classify — seller should review manually",
    newRiskScore: currentScore,
    newStatus: "hold",
  };
}

export function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 65) return "high";
  if (score >= 40) return "medium";
  return "low";
}
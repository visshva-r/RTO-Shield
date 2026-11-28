/** Remove bracket placeholders Gemini sometimes inserts into WhatsApp drafts. */
export function sanitizeWhatsAppDraft(message: string): string {
  return message
    .replace(/\[(?:UPI_LINK|UPI link|Link|link)\]/gi, "your UPI payment link")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function guidanceAfterRecovery(
  status: string,
  riskLevel: string,
): { reasons: string[]; recommendation: string } {
  if (status === "prepaid") {
    return {
      reasons: [
        "Buyer confirmed and chose prepaid / UPI",
        "Delivery address verified in chat",
        "RTO risk reduced after recovery",
      ],
      recommendation: "Prepaid confirmed — safe to dispatch.",
    };
  }
  if (status === "confirmed" || riskLevel === "low") {
    return {
      reasons: [
        "Buyer confirmed order details on WhatsApp",
        "Address clarified in conversation",
        "Risk is low enough to ship",
      ],
      recommendation: "Buyer verified — proceed with dispatch.",
    };
  }
  if (status === "cancelled") {
    return {
      reasons: ["Buyer cancelled in chat"],
      recommendation: "Do not ship — mark order cancelled.",
    };
  }
  return {
    reasons: ["Awaiting clearer buyer confirmation"],
    recommendation: "Hold until buyer replies on WhatsApp.",
  };
}
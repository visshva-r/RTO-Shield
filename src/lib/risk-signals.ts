import { getPincodeInsight } from "./pincode-data";
import type { ParsedOrder, RiskSignal } from "./types";

const BASE_SCORE = 28;

export function buildRiskSignals(order: ParsedOrder): RiskSignal[] {
  const signals: RiskSignal[] = [
    {
      id: "pincode",
      label: "Pincode",
      weight: 22,
      triggered: !order.pincode,
      detail: order.pincode
        ? `Pincode ${order.pincode} present`
        : "No 6-digit pincode found",
    },
    {
      id: "address",
      label: "Address",
      weight: 18,
      triggered:
        order.address.length < 25 ||
        !/(flat|house|no\.|#|sector|road|street)/i.test(order.address),
      detail: order.address.slice(0, 48) || "Missing address",
    },
    {
      id: "cod_value",
      label: "COD value",
      weight: 12,
      triggered: order.amountInr >= 2000,
      detail: order.amountInr
        ? `Order value ₹${order.amountInr.toLocaleString("en-IN")}`
        : "Value unknown",
    },
    {
      id: "phone",
      label: "Phone",
      weight: 15,
      triggered: !order.phone,
      detail: order.phone ? `+91 ${order.phone}` : "No valid 10-digit mobile",
    },
    {
      id: "payment",
      label: "COD mode",
      weight: 8,
      triggered:
        order.paymentMode === "cod" ||
        (order.paymentMode === "unknown" && /cod|cash on delivery/i.test(order.rawText)),
      detail:
        order.paymentMode === "prepaid"
          ? "Prepaid / UPI — lowers RTO"
          : "Cash on delivery",
    },
    {
      id: "repeat",
      label: "New buyer",
      weight: 10,
      triggered:
        /new customer|first order|pehli bar/i.test(order.rawText) &&
        !/repeat customer|repeat buyer|returning/i.test(order.rawText),
      detail: /repeat customer|repeat buyer|returning/i.test(order.rawText)
        ? "Repeat buyer cue in chat"
        : "First-time buyer language in chat",
    },
  ];

  const pin = getPincodeInsight(order.pincode);
  if (pin) {
    signals.push({
      id: "pincode_rto",
      label: "Pin RTO",
      weight: 14,
      triggered: pin.rtoPercent >= 28,
      detail: `${pin.rtoPercent}% historic RTO · ${pin.area}`,
    });
  }

  return signals;
}

export function scoreFromSignals(signals: RiskSignal[]): number {
  const added = signals
    .filter((s) => s.triggered)
    .reduce((sum, s) => sum + s.weight, 0);
  return Math.min(100, Math.max(5, BASE_SCORE + added));
}

/** Estimated ₹ lost if this order becomes RTO (shipping + partial goods). */
export function estimateRtoExposure(amountInr: number, riskScore: number): number {
  const probability = riskScore / 100;
  const logistics = 150;
  const goodsAtRisk = (amountInr || 800) * 0.12;
  return Math.round(probability * (logistics + goodsAtRisk));
}
export type RiskLevel = "low" | "medium" | "high";

export interface ParsedOrder {
  buyerName: string;
  phone: string;
  address: string;
  pincode: string;
  items: string;
  amountInr: number;
  paymentMode: "cod" | "prepaid" | "unknown";
  rawText: string;
}

export interface RiskSignal {
  id: string;
  label: string;
  weight: number;
  triggered: boolean;
  detail: string;
}

export interface AnalyzeResult {
  order: ParsedOrder;
  riskScore: number;
  riskLevel: RiskLevel;
  reasons: string[];
  recommendation: string;
  whatsappMessage: string;
  usedAi: boolean;
  signals: RiskSignal[];
  initialRiskScore: number;
  rtoAtRiskInr: number;
}

export interface StoredOrder extends AnalyzeResult {
  id: string;
  createdAt: string;
  status: "pending" | "confirmed" | "prepaid" | "cancelled" | "hold";
}

export interface ReplyResult {
  intent: "confirm" | "cancel" | "new_address" | "prepaid" | "unknown";
  summary: string;
  newRiskScore: number;
  newRiskLevel: RiskLevel;
  newStatus: StoredOrder["status"];
  usedAi: boolean;
}
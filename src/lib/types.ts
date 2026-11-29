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

export type InterventionType = "prepaid_nudge" | "confirm_address" | "ship_ok";
export type MessageLanguage = "hinglish" | "english";

export interface PincodeInsight {
  pincode: string;
  area: string;
  rtoPercent: number;
  note: string;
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
  pincodeInsight: PincodeInsight | null;
}

export interface StoredOrder extends AnalyzeResult {
  id: string;
  createdAt: string;
  status: "pending" | "nudge_sent" | "confirmed" | "prepaid" | "cancelled" | "hold";
  replySummary?: string;
}

export interface ReplyResult {
  intent: "confirm" | "cancel" | "new_address" | "prepaid" | "unknown";
  summary: string;
  newRiskScore: number;
  newRiskLevel: RiskLevel;
  newStatus: StoredOrder["status"];
  usedAi: boolean;
}
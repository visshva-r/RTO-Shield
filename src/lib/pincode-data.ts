/** Seeded historic COD RTO tendency for demo (network effect preview). */
export const PINCODE_RTO_DB: Record<
  string,
  { area: string; rtoPercent: number }
> = {
  "411045": { area: "Pune (Baner belt)", rtoPercent: 31 },
  "400001": { area: "Mumbai CSMT", rtoPercent: 22 },
  "110092": { area: "Delhi East", rtoPercent: 35 },
  "560038": { area: "Bengaluru Indiranagar", rtoPercent: 18 },
  "160022": { area: "Chandigarh", rtoPercent: 29 },
  "500084": { area: "Hyderabad Gachibowli", rtoPercent: 27 },
  "700019": { area: "Kolkata", rtoPercent: 29 },
  "395007": { area: "Surat", rtoPercent: 26 },
  "302017": { area: "Jaipur", rtoPercent: 33 },
  "641006": { area: "Coimbatore", rtoPercent: 21 },
  "452001": { area: "Indore", rtoPercent: 30 },
  "226010": { area: "Lucknow", rtoPercent: 34 },
};

import type { PincodeInsight } from "./types";

export function getPincodeInsight(pincode: string): PincodeInsight | null {
  const clean = pincode.replace(/\D/g, "").slice(0, 6);
  if (clean.length !== 6) return null;
  const row = PINCODE_RTO_DB[clean];
  if (!row) {
    return {
      pincode: clean,
      area: "National average zone",
      rtoPercent: 25,
      note: "No seller-network data yet — using India COD baseline",
    };
  }
  return {
    pincode: clean,
    area: row.area,
    rtoPercent: row.rtoPercent,
    note: `Seller-network RTO rate for ${clean} (${row.area})`,
  };
}
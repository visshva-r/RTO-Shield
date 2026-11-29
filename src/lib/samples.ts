export type SampleTier = "high" | "medium" | "low";

export const SAMPLE_ORDERS: Record<
  SampleTier,
  { label: string; description: string; text: string }
> = {
  high: {
    label: "High risk",
    description: "Incomplete COD, no pincode",
    text: `Priya Sharma
9876543210
2 cotton kurtis size M
₹2400 COD
deliver Baner Pune near mall`,
  },
  medium: {
    label: "Medium risk",
    description: "COD with partial address",
    text: `Rahul Verma
9123456780
1 sneaker UK 9
₹1899 COD
deliver sector 22 chandigarh near market
160022
pehli bar order`,
  },
  low: {
    label: "Low risk",
    description: "Prepaid repeat buyer",
    text: `Ananya Mehta (repeat customer)
9988776655
1 dupatta
₹899 prepaid UPI done
House 45 MG Road Indiranagar Bangalore 560038`,
  },
};
"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { SimulatedPurchase } from "@/lib/personal/commitments";

export type PurchaseReview = { id: string; owner: string; expense: SimulatedPurchase };
const Review = createContext<{
  draft: PurchaseReview | null;
  update: (value: PurchaseReview | null) => void;
} | null>(null);

// Scoped to one authenticated layout and one tab. Only the opaque submission ID crosses the URL boundary.
export function PurchaseReviewProvider({ children }: { children: ReactNode }) {
  const [draft, update] = useState<PurchaseReview | null>(null);
  return <Review.Provider value={{ draft, update }}>{children}</Review.Provider>;
}

export function usePurchaseReview() {
  const review = useContext(Review);
  if (!review) throw new Error("Abra a simulação no seu espaço pessoal.");
  return review;
}

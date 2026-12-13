import { createContext, useContext } from "react";

export interface CreditContextType {
  credits: number;
  loading: boolean;
  consumeCredits: (amount: number) => Promise<boolean>;
  addCredits: (amount: number) => void;
  refreshCredits: () => Promise<void>;
}

export const CreditContext = createContext<CreditContextType | undefined>(undefined);

export const useCredits = () => {
  const context = useContext(CreditContext);
  if (context === undefined) {
    throw new Error("useCredits must be used within a CreditProvider");
  }
  return context;
};

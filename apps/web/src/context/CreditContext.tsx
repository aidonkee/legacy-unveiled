import { useEffect, useState, type ReactNode } from "react";
import { CreditContext } from "./credits";

export const CreditProvider = ({ children }: { children: ReactNode }) => {
  const [credits, setCredits] = useState<number>(5000);
  const [loading, setLoading] = useState(false);

  // Mock balance for now
  const refreshCredits = async () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
        setLoading(false);
    }, 500);
  };

  const consumeCredits = async (amount: number) => {
    if (credits >= amount) {
        setCredits(prev => prev - amount);
        return true;
    }
    return false;
  };

  const addCredits = (amount: number) => {
    setCredits(prev => prev + amount);
  };

  useEffect(() => {
    refreshCredits();
  }, []);

  return (
    <CreditContext.Provider value={{ credits, loading, consumeCredits, addCredits, refreshCredits }}>
      {children}
    </CreditContext.Provider>
  );
};

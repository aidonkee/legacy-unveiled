import React, { createContext, useContext, useState, useEffect } from "react";

interface CreditContextType {
  credits: number;
  loading: boolean;
  consumeCredits: (amount: number) => Promise<boolean>;
  refreshCredits: () => Promise<void>;
}

const CreditContext = createContext<CreditContextType | undefined>(undefined);

export const CreditProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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

  useEffect(() => {
    refreshCredits();
  }, []);

  return (
    <CreditContext.Provider value={{ credits, loading, consumeCredits, refreshCredits }}>
      {children}
    </CreditContext.Provider>
  );
};

export const useCredits = () => {
  const context = useContext(CreditContext);
  if (context === undefined) {
    throw new Error("useCredits must be used within a CreditProvider");
  }
  return context;
};

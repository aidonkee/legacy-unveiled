import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCredits } from "@/context/CreditContext";
import { CreditCard, Loader2 } from "lucide-react";

const Checkout = () => {
  const navigate = useNavigate();
  const { addCredits } = useCredits();
  const [loading, setLoading] = useState(false);

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Mock Stripe payment process delay
    setTimeout(() => {
      addCredits(5000); // Give 5,000 credits as required
      navigate('/dashboard');
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#111] font-mono text-white flex items-center justify-center p-6 scanlines">
      <div className="crt-grain"></div>
      
      <div className="w-full max-w-md bg-black border-2 border-[#00d2ff] p-8 retro-shadow relative z-10">
        <div className="text-center mb-8">
          <CreditCard className="w-12 h-12 text-[#ff007f] mx-auto mb-4" />
          <h1 className="text-2xl font-black text-[#00d2ff] uppercase">Secure Payment</h1>
          <p className="text-gray-400 text-sm mt-2">Professional Tier ($299/mo)</p>
        </div>

        <form onSubmit={handlePayment} className="space-y-6">
          <div>
            <label className="block text-xs uppercase text-gray-500 mb-2">Cardholder Name</label>
            <input 
              required
              type="text" 
              defaultValue="Admin User"
              className="w-full bg-transparent border-2 border-gray-700 p-3 text-white focus:border-[#00d2ff] outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-gray-500 mb-2">Card Number</label>
            <input 
              required
              type="text" 
              defaultValue="**** **** **** 4242"
              className="w-full bg-transparent border-2 border-gray-700 p-3 text-white focus:border-[#00d2ff] outline-none transition-colors tracking-widest"
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs uppercase text-gray-500 mb-2">Expiry</label>
              <input 
                required
                type="text" 
                defaultValue="12/28"
                className="w-full bg-transparent border-2 border-gray-700 p-3 text-white focus:border-[#00d2ff] outline-none transition-colors"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs uppercase text-gray-500 mb-2">CVC</label>
              <input 
                required
                type="password" 
                defaultValue="***"
                className="w-full bg-transparent border-2 border-gray-700 p-3 text-white focus:border-[#00d2ff] outline-none transition-colors"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-4 bg-[#ff007f] text-white font-bold uppercase text-lg hover:bg-pink-600 transition-colors flex items-center justify-center disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin mr-2" /> : "PAY $299 & INITIALIZE"}
          </button>
        </form>
        
        <p className="text-center text-xs text-gray-600 mt-6 mt-4">
          By paying you agree to the Matrix TOS. +5,000 Credits will be instantly added.
        </p>
      </div>
    </div>
  );
};

export default Checkout;

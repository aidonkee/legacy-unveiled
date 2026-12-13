import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface RetroPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

const RetroPaymentModal = ({ isOpen, onClose, onComplete }: RetroPaymentModalProps) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setProgress(0);
    const interval = setInterval(() => {
      setProgress(prev => Math.min(100, prev + Math.random() * 15));
    }, 400);
    return () => clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || progress < 100) return;
    const timer = setTimeout(onComplete, 500);
    return () => clearTimeout(timer);
  }, [isOpen, progress, onComplete]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-md bg-white border-4 border-black p-8 relative z-10 hard-shadow-pink font-mono text-black"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-pixel text-xs uppercase tracking-tighter">Transaction_Protocol</h3>
              <div className="flex gap-1">
                 <div className="w-3 h-3 bg-red-500 border border-black" />
                 <div className="w-3 h-3 bg-yellow-500 border border-black" />
                 <div className="w-3 h-3 bg-green-500 border border-black" />
              </div>
            </div>

            <div className="space-y-6">
              <p className="text-xs font-bold leading-relaxed">
                ESTABLISHING SECURE HANDSHAKE...<br/>
                VERIFYING NEURAL PAYMENT ID...<br/>
                COLLECTING TOKENS...
              </p>

              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-pixel">
                   <span>PROCESSING:</span>
                   <span>{Math.floor(progress)}%</span>
                </div>
                <div className="w-full h-8 bg-neutral-200 border-2 border-black p-1 relative overflow-hidden">
                   <div 
                     className="h-full bg-[#ff007f] transition-all duration-300 ease-out"
                     style={{ width: `${progress}%` }}
                   />
                   {/* Checkerboard overlay */}
                   <div className="absolute inset-0 opacity-20 pointer-events-none" 
                        style={{ backgroundImage: 'radial-gradient(black 1px, transparent 0)', backgroundSize: '4px 4px' }} 
                   />
                </div>
              </div>

              <p className="text-[10px] text-center text-gray-500 animate-pulse">
                DO NOT DISCONNECT TERMINAL OR POWER OFF SYSTEM
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RetroPaymentModal;

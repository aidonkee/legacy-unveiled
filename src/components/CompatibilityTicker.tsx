import React from "react";

const products = [
  "DECODING: PHP 4.0... OK",
  "PARSING: JQUERY 1.2... OK",
  "MODERNIZING: COBOL... IN PROGRESS",
  "EXHUMING: ACTIONSCRIPT 3.0... OK",
  "DE-SPAGHETTI: VB6... FAILED (RETIRING)",
  "REBUILDING: MONOLITH_V3... OK",
  "VULNERABILITY_FIX: SQL_INJECTION... PATCHED",
];

const CompatibilityTicker = () => {
  return (
    <div className="w-full bg-black border-y border-white/20 py-3 overflow-hidden whitespace-nowrap relative z-10 flex items-center">
      <div className="flex animate-scroll hover:[animation-play-state:paused]">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="flex gap-12 px-6 items-center">
            {products.map((item, index) => (
              <span key={index} className="text-[#eaff00] font-mono text-sm tracking-widest font-bold flex items-center gap-2">
                <span className="w-2 h-2 bg-[#eaff00] animate-pulse" />
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CompatibilityTicker;

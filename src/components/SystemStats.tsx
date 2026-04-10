import React, { useEffect, useState } from "react";

const SystemStats = () => {
  const [lines, setLines] = useState(1240592);

  useEffect(() => {
    const interval = setInterval(() => {
      setLines(l => l + Math.floor(Math.random() * 10));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-24 bg-black/80 border-y border-[#ff007f]/20 relative z-10 overflow-hidden">
      <div className="absolute inset-0 crt-grain opacity-10 pointer-events-none" />
      
      <div className="container mx-auto px-6 grid md:grid-cols-2 gap-12 text-center">
        <div className="space-y-4">
          <h3 className="text-xs font-pixel text-gray-500 uppercase tracking-widest">Lines_of_Code_Exhumed</h3>
          <div className="text-4xl md:text-6xl seven-segment text-[#ff007f] font-bold tracking-tighter tabular-nums">
             {lines.toLocaleString().replace(/,/g, ':')}
          </div>
        </div>
        
        <div className="space-y-4">
          <h3 className="text-xs font-pixel text-gray-500 uppercase tracking-widest">Bugs_Cremated</h3>
          <div className="text-4xl md:text-6xl seven-segment text-[#00d2ff] font-bold tracking-tighter tabular-nums">
             45:901
          </div>
        </div>
      </div>

      <div className="mt-12 flex justify-center opacity-30">
        <div className="flex gap-1">
          {[...Array(20)].map((_, i) => (
             <div key={i} className="w-1 h-3 bg-white" />
          ))}
        </div>
      </div>
    </section>
  );
};

export default SystemStats;

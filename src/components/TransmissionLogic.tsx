import React from "react";
import { Upload, Cpu, Zap } from "lucide-react";
import { motion } from "framer-motion";

const steps = [
  {
    title: "Upload the Corpse",
    desc: "Feed your ancient repository into our high-speed ingestion buffer.",
    icon: Upload,
    color: "from-purple-600 to-blue-500",
  },
  {
    title: "AI Necromancy",
    desc: "Agent analysis traverses every branch of your archaic monolith.",
    icon: Cpu,
    color: "from-[#ff007f] to-[#eaff00]",
  },
  {
    title: "Digital Rebirth",
    desc: "Clean, performant React/Node/Go project ready for deployment.",
    icon: Zap,
    color: "from-orange-500 to-red-600",
  },
];

const TransmissionLogic = () => {
  return (
    <div className="py-24 relative">
      <h2 className="text-4xl font-bold text-center mb-24 retro-neon-text uppercase italic">Transmission_Logic</h2>
      
      <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-12 relative">
        {/* SVG Desktop Lines */}
        <svg className="absolute top-1/2 left-0 w-full h-1 hidden md:block -translate-y-1/2 z-0 overflow-visible">
           <path 
             d="M 50,0 L 1200,0" 
             stroke="white" 
             strokeWidth="2" 
             strokeDasharray="10,10" 
             opacity="0.2"
             className="animate-[dash_20s_linear_infinite]"
           />
        </svg>

        {steps.map((step, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.2 }}
            className="flex-1 max-w-sm z-10"
          >
            <div className="relative p-8 border-2 border-white/10 bg-black/40 backdrop-blur rounded-lg hard-shadow-pink group hover:border-[#ff007f]/50 transition-colors">
              <div className={`absolute -top-10 left-1/2 -translate-x-1/2 w-20 h-20 bg-gradient-to-br ${step.color} p-0.5 rounded-lg hard-shadow-pink overflow-hidden`}>
                <div className="w-full h-full bg-black flex items-center justify-center relative">
                   <div className="absolute inset-0 crt-grain opacity-20" />
                   <step.icon className="w-8 h-8 text-white relative z-10" />
                </div>
              </div>
              
              <div className="mt-12 text-center">
                <span className="text-[10px] font-pixel text-[#ff007f] mb-2 block tracking-widest uppercase">Protocol_0{i+1}</span>
                <h3 className="text-xl font-bold mb-4 tracking-tighter uppercase">{step.title}</h3>
                <p className="text-sm text-gray-400 font-mono leading-relaxed">{step.desc}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <style>{`
        @keyframes dash {
          to { stroke-dashoffset: -1000; }
        }
      `}</style>
    </div>
  );
};

export default TransmissionLogic;

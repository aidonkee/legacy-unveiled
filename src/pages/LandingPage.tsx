import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Terminal, ShieldAlert, Cpu, Download } from "lucide-react";
import CompatibilityTicker from "@/components/CompatibilityTicker";
import TransmissionLogic from "@/components/TransmissionLogic";
import SystemStats from "@/components/SystemStats";
import RetroPaymentModal from "@/components/RetroPaymentModal";
import LoginButton from "@/components/LoginButton";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<string | null>(null);

  const handleBuy = (tier: string) => {
    setSelectedTier(tier);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#121212] font-mono text-white overflow-x-hidden scanlines relative">
      <div className="crt-grain"></div>
      
      {/* Scanline Animation */}
      <motion.div 
        className="fixed top-0 left-0 w-full h-[2px] bg-white/10 z-[100] pointer-events-none"
        animate={{ y: ["0vh", "100vh"] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />

      {/* Navbar */}
      <nav className="w-full p-6 flex justify-between items-center relative z-10 border-b border-white/10 bg-black/40 backdrop-blur">
        <div className="font-bold text-xl tracking-tighter flex items-center gap-2">
          <div className="p-2 border border-white/20 bg-white/5 hard-shadow-pink">
             <Terminal className="text-[#00d2ff] w-5 h-5" />
          </div>
          <span className="font-pixel text-sm tracking-tighter">LEGACY_EXHUMATOR</span>
        </div>
          <LoginButton />
          {user && (
            <button 
              onClick={() => navigate('/dashboard')}
              className="bg-black text-white px-6 py-2 border-2 border-white hover:bg-[#00d2ff] hover:text-black transition-all font-pixel text-[10px] hard-shadow-pink"
            >
              DASHBOARD
            </button>
          )}
      </nav>

      {/* Hero Section */}
      <main className="container mx-auto px-6 pt-32 pb-24 relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <span className="px-4 py-1 bg-[#ff007f] text-black font-pixel text-[10px] uppercase tracking-widest hard-shadow-pink mb-4 inline-block">
            v4.2.1 Alpha Deployment
          </span>
          <h1 className="text-5xl md:text-8xl font-black uppercase tracking-tight mb-6 retro-neon-text leading-none">
            The Necromancer <br />
            <span className="text-[#ff007f]">For Your Code</span>
          </h1>
        </motion.div>
        
        <p className="text-gray-400 max-w-2xl text-lg mb-12 font-mono leading-relaxed">
          Resurrect PHP 4, jQuery, and ancient SQL monoliths. 
          Our AI runtime traverses dependency graphs to automatically refactor, secure, and deploy to modern stacks.
        </p>

        <LoginButton large className="mb-12" />
        
        <CompatibilityTicker />
      </main>

      {/* Stats Section */}
      <SystemStats />

      {/* Logic Flow */}
      <TransmissionLogic />

      {/* Features Grid */}
      <section className="container mx-auto px-6 py-24 relative z-10 grid md:grid-cols-3 gap-8">
        {[
          { icon: ShieldAlert, color: "text-[#ff007f]", title: "Vulnerability Scanning", desc: "Detects SQL injections and deprecated practices from 2005." },
          { icon: Cpu, color: "text-[#eaff00]", title: "AST Transpilation", desc: "Automatically maps ancient spaghetti code into isolated React components." },
          { icon: Terminal, color: "text-[#00d2ff]", title: "Supabase Migration", desc: "Generates SQL scripts and migrations for modern Postgres databases." }
        ].map((f, i) => (
          <div key={i} className="p-8 border-2 border-white/10 bg-black/40 backdrop-blur group hover:border-white/30 transition-all">
            <div className="w-12 h-12 border-2 border-white/20 flex items-center justify-center hard-shadow-pink mb-6 group-hover:bg-white/5">
               <f.icon className={`${f.color} w-6 h-6`} />
            </div>
            <h3 className="text-xl font-bold mb-3 uppercase tracking-tighter italic">{f.title}</h3>
            <p className="text-sm text-gray-400 leading-relaxed font-mono">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Pricing Section - Floppy Disks */}
      <section id="pricing" className="container mx-auto px-6 py-24 relative z-10">
        <h2 className="text-4xl font-bold text-center mb-16 retro-neon-text uppercase italic">B2B_ACCESS_GRANTED</h2>
        <div className="grid md:grid-cols-3 gap-12 max-w-6xl mx-auto">
          {/* Startup Disk */}
          <PricingDisk 
            tier="STARTUP" 
            price="99" 
            credits="5,000" 
            color="bg-neutral-800"
            onBuy={() => handleBuy('STARTUP')}
          />
          
          <PricingDisk 
            tier="PROFESSIONAL" 
            price="299" 
            credits="25,000" 
            color="bg-[#00d2ff]"
            featured
            onBuy={() => handleBuy('PROFESSIONAL')}
          />
          
          <PricingDisk 
            tier="ENTERPRISE" 
            price="CUSTOM" 
            credits="UNLIMITED" 
            color="bg-[#ff007f]"
            onBuy={() => handleBuy('ENTERPRISE')}
          />
        </div>
      </section>
      
      <RetroPaymentModal 
        isOpen={modalOpen} 
        onClose={() => setModalOpen(false)}
        onComplete={() => {
          setModalOpen(false);
          navigate('/checkout');
        }}
      />

      <footer className="py-12 text-center text-[10px] text-gray-600 border-t border-white/10 relative z-10 font-mono tracking-widest uppercase">
        <div className="mb-4 flex justify-center gap-4">
           <span>X-TERM: ACTIVE</span>
           <span>NEURAL-LINK: STABLE</span>
           <span>CREDITS: SYNCED</span>
        </div>
        © 2026 Legacy Exhumator. All rights reserved. [REV_04]
      </footer>
    </div>
  );
};

// Internal Floppy Disk Component
const PricingDisk = ({ tier, price, credits, color, featured, onBuy }: any) => (
  <motion.div 
    whileHover={{ y: -10 }}
    className={cn(
      "relative aspect-square max-w-[340px] mx-auto group cursor-pointer",
      featured ? "z-20 scale-105" : "z-10"
    )}
  >
    {/* Floppy Base */}
    <div className={cn("absolute inset-0 border-4 border-black hard-shadow-pink rounded-lg overflow-hidden flex flex-col", color)}>
       {/* Metal Slider Part */}
       <div className="h-1/4 bg-neutral-300 border-b-4 border-black relative flex items-center justify-end px-4 gap-2">
          <div className="w-16 h-12 bg-neutral-400 border-2 border-black rounded-sm" />
          <div className="w-8 h-2 bg-black/20 rounded-full" />
       </div>
       
       {/* Label Area */}
       <div className="flex-1 p-6 bg-white m-4 border-2 border-black flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-pixel text-gray-400 mb-1">DISK_TIER</div>
            <h3 className="text-xl font-bold text-black border-b-2 border-black/10 pb-2">{tier}</h3>
            
            <ul className="mt-4 text-[10px] text-gray-600 space-y-2 uppercase font-mono font-bold">
               <li>• {credits} Credits</li>
               <li>• Advanced Analysis</li>
               <li>• AST Transpilation</li>
            </ul>
          </div>
          
          <div className="flex justify-between items-end">
             <div className="text-2xl font-black text-black tracking-tighter">
                {price === 'CUSTOM' ? 'CUSTOM' : `$${price}`}
             </div>
             <button 
               onClick={(e) => { e.stopPropagation(); onBuy(); }}
               className="bg-black text-white px-4 py-2 font-pixel text-[8px] uppercase tracking-tighter hover:bg-[#ff007f] transition-colors"
             >
                LOAD_NODE
             </button>
          </div>
       </div>

       {/* Small Write Protection Notch */}
       <div className="absolute bottom-4 right-4 w-6 h-6 bg-black/10 border border-black/20 rounded-sm flex items-center justify-center">
          <div className="w-2 h-2 bg-red-600" />
       </div>
    </div>
  </motion.div>
);

const cn = (...classes: any) => classes.filter(Boolean).join(" ");

export default LandingPage;

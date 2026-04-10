import { ChevronDown, Plus, Skull } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

import { useAuth } from "@/context/AuthContext";

interface DemoHeaderProps {
  credits: number;
}

const DemoHeader = ({ credits }: DemoHeaderProps) => {
  const { user } = useAuth();
  const [displayCredits, setDisplayCredits] = useState(credits);
  const prevCredits = useRef(credits);
  const isLowCredits = credits < 1000;

  useEffect(() => {
    if (prevCredits.current === credits) return;
    const start = prevCredits.current;
    const diff = credits - start;
    const duration = 600;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayCredits(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
    prevCredits.current = credits;
  }, [credits]);

  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-background sticky top-0 z-50">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-3 group cursor-pointer">
          <Skull className="h-6 w-6 text-black transition-transform group-hover:-rotate-12" />
          <span className="font-pixel text-xs tracking-tighter uppercase italic text-black">
            Legacy Exhumator
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-6">
          <button className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-muted-foreground hover:text-black transition-colors">
            PROJECTS
            <ChevronDown className="h-3 w-3" />
          </button>
          <button className="text-[10px] font-mono font-bold text-muted-foreground hover:text-black transition-colors">
            HISTORY
          </button>
        </nav>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase font-mono font-bold text-black tracking-widest">Credits</span>
          <div className="flex items-center gap-3">
            <span className={cn(
              "text-sm font-mono font-bold tabular-nums",
              isLowCredits ? "text-red-500 animate-pulse-low" : "text-primary"
            )}>
              {displayCredits.toLocaleString()}
            </span>
            <button className="h-6 w-6 rounded-md border border-black text-black flex items-center justify-center hover:border-[#ff007f] hover:text-[#ff007f] transition-colors group bg-white">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-3 pl-6 border-l border-border">
          <div className="text-right hidden sm:block">
            <div className="text-[11px] font-mono font-bold text-[#4ade80] uppercase">
               {user?.user_metadata.user_name || user?.user_metadata.full_name || 'GUEST_ARCHIVER'}
            </div>
            <div className="text-[9px] font-mono text-muted-foreground uppercase">Senior Archiver</div>
          </div>
          <div className="h-9 w-9 border-2 border-black hard-shadow-pink overflow-hidden">
            {user?.user_metadata.avatar_url ? (
               <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full grayscale" />
            ) : (
               <div className="w-full h-full bg-secondary flex items-center justify-center text-xs font-mono font-bold text-black italic">
                 LD
               </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default DemoHeader;

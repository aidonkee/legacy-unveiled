import React, { useState } from "react";
import DemoHeader from "@/components/DemoHeader";
import SourceCodePanel from "@/components/SourceCodePanel";
import DependencyGraph from "@/components/DependencyGraph";
import { useCredits } from "@/context/CreditContext";
import { toast } from "sonner";

const Dashboard = () => {
  const { credits, consumeCredits } = useCredits();
  const [isExhuming, setIsExhuming] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleExhumate = async () => {
    if (credits < 500) {
      toast.error("Insufficient credits to exhumate this system.");
      return;
    }

    setIsExhuming(true);
    // Simulate process
    setTimeout(async () => {
      const success = await consumeCredits(500);
      if (success) {
        setIsExhuming(false);
        setIsDone(true);
        toast.success("System exhumation successful. Logic mapped.");
      } else {
        setIsExhuming(false);
        toast.error("Failed to consume credits.");
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-hidden">
      <DemoHeader credits={credits} />
      
      <main className="flex-1 flex overflow-hidden">
        {/* Left Side: Code Editor */}
        <div className="w-1/2 border-r border-border">
          <SourceCodePanel 
            isExhuming={isExhuming} 
            isDone={isDone} 
            onExhumate={handleExhumate} 
          />
        </div>

        {/* Right Side: Graph/Output */}
        <div className="w-1/2 flex flex-col bg-secondary">
          <div className="px-6 py-4 border-b border-border bg-white flex items-center justify-between">
            <h2 className="text-[11px] font-mono font-bold text-black uppercase tracking-widest">Logic Mapping</h2>
            <div className="flex gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-mono font-medium text-muted-foreground uppercase">Real-time Visualization</span>
            </div>
          </div>
          <div className="flex-1 min-h-0 bg-white">
             <DependencyGraph isActive={isExhuming || isDone} />
          </div>
          
          {/* Bottom Panel: Terminal-like output */}
          <div className="h-40 border-t border-border bg-black p-4 font-mono text-[10px] overflow-auto">
             <div className="text-green-500 mb-1 leading-relaxed">
                [SYSTEM] Initializing Legacy Nexus v4.2.1...<br/>
                [SYSTEM] Ready for exhumation. Select a node to begin.<br/>
                {isExhuming && (
                  <div className="text-white animate-pulse">
                    [IO] Scanning filesystem...<br/>
                    [IO] Identifying ancient constructs...<br/>
                    [IO] Transpiling AST to modern Schema...
                  </div>
                )}
                {isDone && (
                  <div className="text-blue-400">
                    [OK] Exhumation finished.<br/>
                    [OK] 3 critical vulnerabilities identified.<br/>
                    [OK] Database schema mapped to Supabase models.<br/>
                    [OK] React components generated.
                  </div>
                )}
             </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;

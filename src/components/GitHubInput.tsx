import React, { useState } from "react";
import { Github, Link2, Search, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface GitHubInputProps {
  onConnect: (repo: string) => void;
}

const GitHubInput = ({ onConnect }: GitHubInputProps) => {
  const [url, setUrl] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = () => {
    if (!url) return;
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
      onConnect(url);
    }, 1500);
  };

  return (
    <div className="flex flex-col gap-4 p-6 bg-white border border-border rounded-xl shadow-sm">
      <div className="flex items-center gap-2 text-black mb-2">
        <Github className="h-5 w-5" />
        <h3 className="text-sm font-mono font-bold uppercase tracking-widest">Connect Repository</h3>
      </div>
      
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          <Link2 className="h-4 w-4" />
        </div>
        <input 
          type="text" 
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/user/legacy-project"
          className="w-full pl-10 pr-4 py-3 bg-secondary border-2 border-transparent focus:border-primary focus:outline-none rounded-lg font-mono text-xs transition-all"
        />
      </div>

      <button 
        onClick={handleConnect}
        disabled={isConnecting || !url}
        className={cn(
          "w-full py-3 flex items-center justify-center gap-2 font-mono font-bold uppercase text-[10px] tracking-widest rounded-lg transition-all",
          isConnecting || !url 
            ? "bg-neutral-100 text-neutral-400 cursor-not-allowed" 
            : "bg-black text-white hover:bg-neutral-800"
        )}
      >
        {isConnecting ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            SYNCHRONIZING...
          </>
        ) : (
          <>
            <Search className="h-3.5 w-3.5" />
            INITIALIZE_SYNC
          </>
        )}
      </button>

      <div className="text-[9px] text-muted-foreground uppercase text-center mt-2 leading-relaxed">
        Supports PHP, jQuery, and raw SQL monoliths.<br/>
        Private repos require neural-link authorization.
      </div>
    </div>
  );
};

export default GitHubInput;

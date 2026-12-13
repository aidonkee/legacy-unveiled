import { Github, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/auth";
import { cn } from "@/lib/utils";

interface LoginButtonProps {
  className?: string;
  large?: boolean;
}

const LoginButton = ({ className, large }: LoginButtonProps) => {
  const { user, loginWithGitHub, logout } = useAuth();

  const run = (action: () => Promise<void>, failure: string) => () => {
    action().catch((error: unknown) => {
      toast.error(`${failure}: ${error instanceof Error ? error.message : String(error)}`);
    });
  };

  if (user) {
    return (
      <div className={cn("flex items-center gap-3", className)}>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-pixel text-[#eaff00] uppercase tracking-tighter">Terminal_Access</span>
          <span className="text-sm font-mono text-[#4ade80] font-bold uppercase tracking-widest">
            {user.user_metadata.user_name || user.user_metadata.full_name}
          </span>
        </div>
        <div className="relative group">
            <Link to="/dashboard" aria-label="Open dashboard">
              <img
                src={user.user_metadata.avatar_url}
                alt="Avatar"
                className="w-10 h-10 border-2 border-black hard-shadow-pink grayscale hover:grayscale-0 transition-all"
              />
            </Link>
            <button
              type="button"
              onClick={run(logout, "Sign out failed")}
              aria-label="Sign out"
              className="absolute -bottom-1 -right-1 bg-black text-white p-1 border border-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <LogOut className="h-3 w-3" />
            </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={run(loginWithGitHub, "GitHub sign-in failed")}
      className={cn(
        "bg-[#ff007f] text-black font-pixel uppercase tracking-tighter border-2 border-black hard-shadow-pink glitch-hover transition-all active:translate-y-1 active:shadow-none flex items-center justify-center gap-2",
        large ? "px-10 py-5 text-xl" : "px-6 py-2 text-[10px]",
        className
      )}
    >
      <Github className="h-4 w-4" />
      <span>Access_Terminal</span>
    </button>
  );
};

export default LoginButton;

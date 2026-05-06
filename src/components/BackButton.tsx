import { Icon } from "@iconify/react";
import { useRouter } from "next/router";
import React from "react";
import { cn } from "@/lib/utils";

interface BackButtonProps {
  className?: string;
  label?: string;
}

function BackButton({ className, label = "Return" }: BackButtonProps) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.back()}
      className={cn(
        "group flex items-center gap-3 px-6 py-2.5 rounded-2xl bg-muted/30 border border-border/50 transition-all duration-500 hover:bg-muted hover:border-primary/20 hover:shadow-lg active:scale-95",
        className
      )}
    >
      <div className="h-7 w-7 rounded-lg bg-background flex items-center justify-center border border-border group-hover:border-primary/30 transition-all">
         <Icon icon="ph:arrow-left-bold" className="text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
      <span className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground group-hover:text-foreground transition-colors">
        {label}
      </span>
    </button>
  );
}

export default BackButton;

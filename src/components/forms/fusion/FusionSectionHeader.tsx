// src/components/forms/fusion/FusionSectionHeader.tsx
"use client";

import React from "react";
import { Icon } from "@iconify/react";
import { cn } from "@/lib/utils";

interface FusionSectionHeaderProps {
  icon: string;
  title: string;
  description?: string;
  rightElement?: React.ReactNode;
  variant?: "primary" | "accent" | "muted" | "destructive";
  className?: string;
}

export const FusionSectionHeader: React.FC<FusionSectionHeaderProps> = ({
  icon,
  title,
  description,
  rightElement,
  variant = "primary",
  className,
}) => {
  const variants = {
    primary: "bg-primary/10 text-primary border-primary/30",
    accent: "bg-accent/10 text-accent border-accent/30",
    muted: "bg-muted text-muted-foreground border-border",
    destructive: "bg-destructive/10 text-destructive border-destructive/30",
  };

  return (
    <div className={cn("flex items-center justify-between p-5 rounded-[1.75rem] bg-card border border-border shadow-sm transition-all duration-500 hover:border-primary/30", className)}>
      <div className="flex items-center gap-4">
        <div className={cn("h-11 w-11 rounded-xl flex items-center justify-center border transition-all duration-500", variants[variant])}>
          <Icon icon={icon} className="text-xl" />
        </div>
        <div>
          <h4 className="text-lg font-black tracking-tight text-foreground leading-none">{title}</h4>
          {description && <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest mt-1.5">{description}</p>}
        </div>
      </div>
      {rightElement}
    </div>
  );
};

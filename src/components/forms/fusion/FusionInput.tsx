// src/components/forms/fusion/FusionInput.tsx
"use client";

import React from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FusionInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  required?: boolean;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const FusionInput = React.forwardRef<HTMLInputElement, FusionInputProps>(
  ({ label, error, required, rightElement, containerClassName, className, ...props }, ref) => {
    return (
      <div className={cn("space-y-2", containerClassName)}>
        {label && (
          <Label className="text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground ml-1.5">
            {label} {required && <span className="text-primary">*</span>}
          </Label>
        )}
        <div className="flex items-center gap-2">
          <Input
            ref={ref}
            className={cn(
              "h-12 rounded-xl bg-muted border-border px-5 font-bold tracking-tight focus:bg-card focus:ring-4 focus:ring-primary/10 focus:border-primary/50 transition-all placeholder:text-muted-foreground/40",
              error && "border-destructive ring-destructive/10",
              className
            )}
            {...props}
          />
          {rightElement}
        </div>
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="flex items-center gap-1.5 ml-1.5"
            >
              <Icon icon="ph:warning-circle-bold" className="text-destructive text-[0.7rem]" />
              <p className="text-[0.6rem] text-destructive font-black uppercase tracking-widest">
                {error}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

FusionInput.displayName = "FusionInput";

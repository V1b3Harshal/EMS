// src/components/forms/fusion/FusionSelect.tsx
"use client";

import React from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface FusionSelectProps {
  label?: string;
  error?: string;
  required?: boolean;
  options: { label: string; value: string }[] | string[];
  value: string;
  onValueChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const FusionSelect: React.FC<FusionSelectProps> = ({
  label,
  error,
  required,
  options,
  value,
  onValueChange,
  placeholder = "Select...",
  disabled,
  rightElement,
  containerClassName,
}) => {
  return (
    <div className={cn("space-y-2", containerClassName)}>
      {label && (
        <Label className="text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground ml-1.5">
          {label} {required && <span className="text-primary">*</span>}
        </Label>
      )}
      <div className="flex items-center gap-2">
        <Select value={value} onValueChange={onValueChange} disabled={disabled}>
          <SelectTrigger className={cn(
            "h-12 rounded-xl bg-muted border-border px-5 font-bold tracking-tight focus:bg-card focus:ring-4 focus:ring-primary/10 focus:border-primary/50 transition-all",
            error && "border-destructive"
          )}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="rounded-xl bg-card border-border text-foreground shadow-2xl">
            {options.map((opt) => {
              const val = typeof opt === "string" ? opt : opt.value;
              const lbl = typeof opt === "string" ? opt.replace(/_/g, " ") : opt.label;
              return (
                <SelectItem key={val} value={val} className="rounded-lg focus:bg-muted focus:text-foreground py-2.5">
                  {lbl}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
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
};

// src/components/forms/fusion/FusionHistorySection.tsx
"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface ChangeHistoryEntry {
  old: any;
  new: any;
  datePerformed: string;
  performedBy: string;
  field?: string;
}

interface MasterHistoryViewProps {
  history: ChangeHistoryEntry[];
  totalCount: number;
  currentPage: number;
  limit: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
}

export const MasterHistoryView: React.FC<MasterHistoryViewProps> = ({ 
  history, 
  totalCount, 
  currentPage, 
  limit, 
  onPageChange,
  isLoading = false
}) => {
  const formatValue = (val: any): string => {
    if (val == null) return "N/A";
    if (typeof val === "object") return JSON.stringify(val);
    return String(val);
  };

  const totalPages = Math.ceil(totalCount / limit);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between mb-8">
         <div>
            <h3 className="text-2xl font-black tracking-tight text-foreground">Registry Synchronization Log</h3>
            <p className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-widest opacity-60">Complete audit trail of personnel record mutations.</p>
         </div>
         <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
            <Icon icon="ph:clock-counter-clockwise-bold" className="text-2xl" />
         </div>
      </div>

      <div className="grid gap-4 relative min-h-[400px]">
        {isLoading && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] z-20 flex items-center justify-center rounded-[2.5rem]">
             <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
          </div>
        )}

        <AnimatePresence mode="wait">
          {history.length === 0 ? (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-24 bg-muted/30 rounded-[2.5rem] border border-border border-dashed"
            >
              <Icon icon="ph:history-bold" className="text-6xl text-muted-foreground/20 mb-6" />
              <p className="text-[0.7rem] font-black uppercase tracking-widest text-muted-foreground/40">No historical artifacts discovered in registry</p>
            </motion.div>
          ) : (
            <motion.div 
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid gap-4"
            >
              {history.map((entry, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative flex items-start gap-6 p-6 rounded-[2.5rem] bg-card border border-border hover:border-primary/20 transition-all duration-500 shadow-sm"
                >
                  <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center text-xl text-muted-foreground/40 shrink-0 group-hover:bg-primary/5 group-hover:text-primary transition-all">
                    <Icon icon="ph:git-commit-bold" />
                  </div>
                  
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-[0.7rem] font-black text-foreground uppercase tracking-widest">
                           {entry.field ? entry.field.replace(/\./g, ' › ') : "Record Mutation"}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-border" />
                        <span className="text-[0.6rem] font-bold text-muted-foreground/40 uppercase tracking-widest">
                           {new Date(entry.datePerformed).toLocaleString()}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-[0.55rem] font-black uppercase tracking-widest border-border text-muted-foreground/60 rounded-lg">
                        {entry.performedBy}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-6 p-5 rounded-2xl bg-muted/30 border border-border/50">
                      <div className="space-y-1">
                        <p className="text-[0.5rem] font-black uppercase tracking-widest text-muted-foreground/30">Previous State</p>
                        <p className="text-[0.75rem] font-medium text-muted-foreground truncate">{formatValue(entry.old)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[0.5rem] font-black uppercase tracking-widest text-primary/40">New Artifact</p>
                        <p className="text-[0.75rem] font-bold text-primary truncate">{formatValue(entry.new)}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Pagination Protocol */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-8 border-t border-border mt-8">
           <div className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-widest">
              Artifact { (currentPage - 1) * limit + 1 } - { Math.min(currentPage * limit, totalCount) } of { totalCount }
           </div>
           <div className="flex items-center gap-3">
              <Button 
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1 || isLoading}
                variant="outline"
                className="h-10 px-4 rounded-xl border-border bg-card hover:bg-muted text-[0.65rem] font-black uppercase tracking-widest transition-all"
              >
                <Icon icon="ph:arrow-left-bold" className="mr-2" /> Previous
              </Button>
              <div className="h-8 w-px bg-border mx-1" />
              <Button 
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages || isLoading}
                variant="outline"
                className="h-10 px-4 rounded-xl border-border bg-card hover:bg-muted text-[0.65rem] font-black uppercase tracking-widest transition-all"
              >
                Next <Icon icon="ph:arrow-right-bold" className="ml-2" />
              </Button>
           </div>
        </div>
      )}
    </div>
  );
};

// Deprecated in favor of MasterHistoryView
export const FusionHistorySection: React.FC<any> = () => null;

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

const FieldConfig: Record<string, { label: string; icon: string; color: string }> = {
  firstName: { label: "First Name", icon: "ph:user-bold", color: "text-blue-500" },
  lastName: { label: "Last Name", icon: "ph:user-bold", color: "text-blue-500" },
  email: { label: "Email Address", icon: "ph:envelope-simple-bold", color: "text-amber-500" },
  phoneNumber: { label: "Contact Number", icon: "ph:phone-bold", color: "text-emerald-500" },
  role: { label: "Access Level", icon: "ph:shield-check-bold", color: "text-purple-500" },
  department: { label: "Department", icon: "ph:buildings-bold", color: "text-primary" },
  position: { label: "Job Title", icon: "ph:briefcase-bold", color: "text-primary" },
  workLocation: { label: "Base Office", icon: "ph:map-pin-bold", color: "text-rose-500" },
  dob: { label: "Date of Birth", icon: "ph:calendar-bold", color: "text-blue-400" },
  joiningDate: { label: "Hiring Date", icon: "ph:calendar-check-bold", color: "text-emerald-400" },
  "residentialAddress.city": { label: "Residential City", icon: "ph:house-line-bold", color: "text-sky-500" },
  "Registry › Purge": { label: "Data Purge", icon: "ph:trash-bold", color: "text-destructive" },
  "Registry › Verification": { label: "Verification", icon: "ph:seal-check-bold", color: "text-emerald-500" },
  "Security › Data Export": { label: "Data Export", icon: "ph:file-arrow-down-bold", color: "text-amber-500" },
  "Leave › Protocol Update": { label: "Leave Status", icon: "ph:calendar-x-bold", color: "text-orange-500" },
};

export const MasterHistoryView: React.FC<MasterHistoryViewProps> = ({ 
  history, 
  totalCount, 
  currentPage, 
  limit, 
  onPageChange,
  isLoading = false
}) => {
  const formatValue = (val: any): string => {
    if (val === null || val === undefined || val === "") return "Empty";
    
    if (typeof val === "object") {
      // Handle Address Objects
      if ('city' in val || 'street' in val || 'flat' in val) {
        const parts = [
          val.flat,
          val.street,
          val.landmark,
          val.city,
          val.state,
          val.pin
        ].filter(p => p && p.trim() !== "");
        return parts.length > 0 ? parts.join(", ") : "Empty Address";
      }
      
      // Fallback for other objects
      try {
        return JSON.stringify(val);
      } catch (e) {
        return "Complex Data";
      }
    }
    
    return String(val);
  };

  const getFieldInfo = (path: string) => {
    if (FieldConfig[path]) return FieldConfig[path];
    if (path.includes('Address')) return { label: path.replace(/\./g, ' '), icon: "ph:map-trifold-bold", color: "text-muted-foreground" };
    if (path.includes('qualification')) return { label: "Education Update", icon: "ph:student-bold", color: "text-indigo-500" };
    if (path.includes('experience')) return { label: "Career Update", icon: "ph:briefcase-bold", color: "text-slate-500" };
    return { label: path.replace(/\./g, ' '), icon: "ph:git-commit-bold", color: "text-muted-foreground" };
  };

  const totalPages = Math.ceil(totalCount / limit);

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
         <div>
            <div className="flex items-center gap-2 mb-2">
               <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                  <Icon icon="ph:fingerprint-bold" className="text-sm" />
               </div>
               <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Personnel Activity Ledger</span>
            </div>
            <h3 className="text-3xl font-black tracking-tighter text-foreground">Registry Synchronization</h3>
            <p className="text-[0.6rem] font-bold text-muted-foreground uppercase tracking-widest opacity-60">High-fidelity audit trail for compliance and transparency.</p>
         </div>
         <div className="flex items-center gap-3 bg-card border border-border p-2 rounded-2xl shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-muted/50 flex items-center justify-center text-muted-foreground">
               <Icon icon="ph:history-bold" className="text-xl" />
            </div>
            <div className="pr-4">
               <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Total Artifacts</p>
               <p className="text-sm font-black tabular-nums">{totalCount}</p>
            </div>
         </div>
      </div>

      <div className="grid gap-6 relative min-h-[500px]">
        {isLoading && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[4px] z-20 flex items-center justify-center rounded-[3rem]">
             <div className="flex flex-col items-center gap-4">
                <Icon icon="ph:spinner-gap-bold" className="text-5xl text-primary animate-spin" />
                <span className="text-[0.6rem] font-black uppercase tracking-widest text-primary">Accessing History...</span>
             </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {history.length === 0 ? (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-32 bg-muted/20 rounded-[3rem] border-2 border-border border-dashed"
            >
              <div className="h-20 w-20 rounded-[2rem] bg-muted flex items-center justify-center mb-6">
                 <Icon icon="ph:database-bold" className="text-4xl text-muted-foreground/20" />
              </div>
              <p className="text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground/40 max-w-xs text-center leading-relaxed">
                 The registry is currently silent. No mutations detected for this personnel ID.
              </p>
            </motion.div>
          ) : (
            <motion.div 
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {history.map((entry, idx) => {
                const info = getFieldInfo(entry.field || "");
                return (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="group relative flex items-start gap-8"
                  >
                    <div className="hidden md:flex flex-col items-center gap-2 mt-2">
                       <div className={cn("h-10 w-10 rounded-2xl flex items-center justify-center text-xl shadow-sm border transition-all duration-500 group-hover:scale-110", 
                          info.color.replace('text-', 'bg-').replace('500', '100').replace('400', '100'),
                          info.color,
                          "border-transparent group-hover:border-current/20"
                       )}>
                          <Icon icon={info.icon} />
                       </div>
                       {idx !== history.length - 1 && <div className="w-px h-full bg-border/50 group-hover:bg-primary/20 transition-colors" />}
                    </div>

                    <div className="flex-1 space-y-3 pb-8">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className={cn("text-[0.7rem] font-black uppercase tracking-widest", info.color)}>
                             {info.label}
                          </span>
                          <div className="h-1 w-1 rounded-full bg-border" />
                          <span className="text-[0.6rem] font-bold text-muted-foreground/40 uppercase tracking-widest">
                             {new Date(entry.datePerformed).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 bg-muted/50 px-3 py-1 rounded-lg border border-border/50">
                           <Icon icon="ph:user-circle-bold" className="text-xs text-muted-foreground" />
                           <span className="text-[0.55rem] font-black uppercase tracking-widest text-muted-foreground/60">
                              Executor: {entry.performedBy}
                           </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-[1.75rem] bg-card border border-border group-hover:border-primary/20 transition-all duration-500 shadow-sm overflow-hidden">
                        <div className="relative group/val p-4 rounded-2xl bg-muted/30 border border-transparent hover:border-border/50 transition-all">
                          <div className="flex items-center gap-2 mb-2 opacity-40">
                             <Icon icon="ph:arrow-circle-left-bold" className="text-xs" />
                             <p className="text-[0.5rem] font-black uppercase tracking-widest">Historical State</p>
                          </div>
                          <p className="text-[0.7rem] font-bold text-muted-foreground break-words">{formatValue(entry.old)}</p>
                        </div>
                        
                        <div className="relative group/val p-4 rounded-2xl bg-primary/5 border border-primary/10 hover:border-primary/20 transition-all">
                          <div className="flex items-center gap-2 mb-2 text-primary/60">
                             <Icon icon="ph:arrow-circle-right-bold" className="text-xs" />
                             <p className="text-[0.5rem] font-black uppercase tracking-widest">Modified Artifact</p>
                          </div>
                          <p className="text-[0.7rem] font-black text-primary break-words leading-relaxed">{formatValue(entry.new)}</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-10 border-t border-border">
           <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-[0.2em]">
                 Displaying Registry Slice { (currentPage - 1) * limit + 1 }–{ Math.min(currentPage * limit, totalCount) }
              </span>
           </div>
           <div className="flex items-center gap-3">
              <Button 
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1 || isLoading}
                variant="outline"
                className="h-10 px-5 rounded-xl border-border bg-card hover:bg-muted text-[0.6rem] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
              >
                <Icon icon="ph:caret-left-bold" className="mr-2" /> Prev
              </Button>
              <div className="flex items-center gap-1">
                 {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = i + 1;
                    return (
                       <button 
                          key={pageNum}
                          onClick={() => onPageChange(pageNum)}
                          className={cn(
                             "h-8 w-8 rounded-lg text-[0.6rem] font-black transition-all",
                             currentPage === pageNum ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:bg-muted"
                          )}
                       >
                          {pageNum}
                       </button>
                    );
                 })}
              </div>
              <Button 
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages || isLoading}
                variant="outline"
                className="h-10 px-5 rounded-xl border-border bg-card hover:bg-muted text-[0.6rem] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
              >
                Next <Icon icon="ph:caret-right-bold" className="ml-2" />
              </Button>
           </div>
        </div>
      )}
    </div>
  );
};

export const FusionHistorySection: React.FC<any> = () => null;

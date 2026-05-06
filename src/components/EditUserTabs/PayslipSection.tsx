// src/components/EditUserTabs/PayslipSection.tsx
"use client";

import React, { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import { sileo } from "sileo";
import { cn } from "@/lib/utils";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";
import { validateFile } from "@/utils/fusion-file-utils";

interface Payslip {
  id: string;
  month: number;
  year: number;
  filename: string;
  size: number;
  dateUploaded: string;
}

interface PayslipSectionProps {
  userUsername: string;
  currentUserRole: string;
}

export default function PayslipSection({ userUsername, currentUserRole }: PayslipSectionProps) {
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const fetchPayslips = async () => {
    try {
      const res = await fetch(`/api/registry/list?username=${userUsername}&type=PAYSLIP`);
      if (!res.ok) throw new Error("Failed to retrieve financial artifacts");
      const data = await res.json();
      setPayslips(data);
    } catch (err: any) {
      sileo.error({ title: "Registry Failure", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userUsername) fetchPayslips();
  }, [userUsername]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateFile(file, "document");
    if (validation.error) {
      sileo.error({ title: "Artifact Rejection", description: validation.error });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "PAYSLIP");
    formData.append("username", userUsername);
    formData.append("month", selectedMonth.toString());
    formData.append("year", selectedYear.toString());

    try {
      const res = await fetch("/api/registry/sync", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Financial synchronization failure");
      }

      sileo.success({ title: "Artifact Synchronized", description: `Payslip for ${selectedMonth}/${selectedYear} registered.` });
      fetchPayslips();
    } catch (err: any) {
      sileo.error({ title: "Upload Failure", description: err.message });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDownload = async (payslipId: string, filename: string) => {
    try {
      const res = await fetch(`/api/registry/download?id=${payslipId}&type=PAYSLIP`);
      if (!res.ok) throw new Error("Secure download link invalid");
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      sileo.error({ title: "Download Failure", description: err.message });
    }
  };

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <FusionSectionHeader 
          icon="ph:money-bold" 
          title="Financial Archives" 
          description="Secure access to compensation artifacts." 
        />
        
        {(currentUserRole === "ADMIN" || currentUserRole === "HR") && (
          <div className="flex items-center gap-3 bg-muted/50 p-2 rounded-2xl border border-border">
            <select 
              value={selectedMonth} 
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="bg-transparent text-[0.65rem] font-black uppercase tracking-widest px-3 outline-none"
            >
              {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="bg-transparent text-[0.65rem] font-black uppercase tracking-widest px-3 border-l border-border outline-none"
            >
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <label className="cursor-pointer">
              <input type="file" className="hidden" accept=".pdf" onChange={handleUpload} disabled={uploading} />
              <div className="h-10 px-6 rounded-xl bg-primary text-primary-foreground flex items-center gap-2 text-[0.6rem] font-black uppercase tracking-widest transition-all hover:bg-primary/90">
                <Icon icon={uploading ? "ph:spinner-gap-bold" : "ph:cloud-arrow-up-bold"} className={cn("text-lg", uploading && "animate-spin")} />
                {uploading ? "Syncing..." : "Deposit"}
              </div>
            </label>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          [1, 2, 3].map(i => <div key={i} className="h-32 rounded-[2rem] bg-muted animate-pulse border border-border" />)
        ) : payslips.length > 0 ? (
          payslips.map((ps) => (
            <div key={ps.id} className="p-6 rounded-[2rem] bg-card border border-border shadow-sm group hover:border-primary/30 transition-all duration-500">
               <div className="flex items-center gap-5 mb-6">
                  <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 transition-transform group-hover:scale-110">
                     <Icon icon="ph:file-pdf-bold" className="text-3xl" />
                  </div>
                  <div className="min-w-0">
                     <h4 className="text-lg font-black tracking-tight leading-tight uppercase">{months[ps.month - 1]} {ps.year}</h4>
                     <p className="text-[0.55rem] font-bold text-muted-foreground uppercase tracking-widest mt-1">Compensation Artifact</p>
                  </div>
               </div>
               
               <div className="flex items-center justify-between pt-6 border-t border-border/50">
                  <div className="text-[0.55rem] font-black text-muted-foreground/60 uppercase tracking-widest">
                     {(ps.size / (1024 * 1024)).toFixed(2)} MB • PDF
                  </div>
                  <Button 
                    variant="ghost" 
                    onClick={() => handleDownload(ps.id, ps.filename)}
                    className="h-10 px-5 rounded-xl bg-muted hover:bg-primary hover:text-primary-foreground transition-all duration-500 flex items-center gap-2 text-[0.6rem] font-black uppercase tracking-widest"
                  >
                     <Icon icon="ph:download-simple-bold" className="text-lg" />
                     Extract
                  </Button>
               </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center rounded-[2.5rem] border border-dashed border-border/50 bg-muted/20">
             <Icon icon="ph:money-wavy-bold" className="text-5xl text-muted-foreground/20 mx-auto mb-4" />
             <p className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-muted-foreground/40">No financial artifacts discovered for this cycle</p>
          </div>
        )}
      </div>
    </div>
  );
}

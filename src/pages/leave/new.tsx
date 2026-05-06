// src/pages/leave/new.tsx
"use client"

import Head from "next/head";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const reasons = [
  { value: "Holiday", label: "Holiday", icon: "ph:sun-bold", desc: "Planned vacation or rest" },
  { value: "Sick", label: "Medical", icon: "ph:first-aid-bold", desc: "Health related absence" },
  { value: "Parental", label: "Parental", icon: "ph:baby-bold", desc: "Family expansion leave" },
  { value: "Study", label: "Study", icon: "ph:book-open-bold", desc: "Educational growth" },
  { value: "Family", label: "Family", icon: "ph:users-bold", desc: "Urgent family matters" },
  { value: "Other", label: "Personal", icon: "ph:dots-three-circle-bold", desc: "Miscellaneous reasons" },
];

export default function NewLeaveRequest() {
  const { data: session } = useSession();
  const router = useRouter();
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [customReason, setCustomReason] = useState<string>("");
  const [isSingleDay, setIsSingleDay] = useState<boolean>(true);
  const [singleDate, setSingleDate] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user?.username) return;
    fetch(`/api/leaveRequests/getleavebalance?username=${session.user.username}`)
      .then(res => res.json())
      .then(data => setBalance(data.leaveBalance))
      .catch(console.error);
  }, [session]);

  const daysRequested = useMemo(() => {
    if (isSingleDay) return singleDate ? 1 : 0;
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = end.getTime() - start.getTime();
    return diff < 0 ? 0 : Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  }, [isSingleDay, singleDate, startDate, endDate]);

  const handleSubmit = async () => {
    if (!reason) return setError("Please select a protocol reason.");
    if (isSingleDay && !singleDate) return setError("Select a valid single date.");
    if (!isSingleDay && (!startDate || !endDate)) return setError("Complete the temporal range.");
    if (daysRequested > balance) return setError("Temporal balance exceeded.");

    setLoading(true);
    setError(null);

    const requestData = {
      reason: reason === "Other" ? customReason : reason,
      startDate: isSingleDay ? new Date(singleDate).toISOString() : new Date(startDate).toISOString(),
      endDate: isSingleDay ? new Date(singleDate).toISOString() : new Date(endDate).toISOString(),
      userUsername: session?.user?.username,
    };

    try {
      const res = await fetch("/api/leaveRequests/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      });
      if (res.ok) router.push("/leave");
      else setError("Transmission failed. System rejecting request.");
    } catch (err) {
      setError("Network sync error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col lg:flex-row gap-8 animate-in fade-in duration-1000">
      <Head>
        <title>EMS | New Application</title>
      </Head>

      {/* Side Info Panel */}
      <div className="w-full lg:w-80 flex flex-col gap-6">
        <Card className="rounded-[2.5rem] border-border bg-card shadow-xl overflow-hidden relative group">
           <CardContent className="p-8 space-y-6 relative z-10">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                 <Icon icon="ph:hourglass-high-bold" className="text-3xl" />
              </div>
              <div>
                 <h3 className="text-xl font-black tracking-tighter">Temporal Balance</h3>
                 <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest mt-1">Available Quota</p>
              </div>
              <div className="flex items-baseline gap-2">
                 <span className="text-5xl font-black text-primary tracking-tighter">{balance}</span>
                 <span className="text-xs font-black uppercase text-muted-foreground">Days</span>
              </div>
              <div className="pt-4 border-t border-border">
                 <div className="flex justify-between items-center text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">
                    <span>Requested</span>
                    <span className={cn(daysRequested > balance ? "text-destructive" : "text-primary")}>{daysRequested} Days</span>
                 </div>
                 <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((daysRequested/balance)*100, 100)}%` }}
                      className={cn("h-full", daysRequested > balance ? "bg-destructive" : "bg-primary")}
                    />
                 </div>
              </div>
           </CardContent>
           <div className="absolute top-0 right-0 h-32 w-32 bg-primary/5 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
        </Card>

        <Card className="rounded-[2.5rem] border-border bg-card shadow-xl p-8 space-y-4">
           <div className="flex items-center gap-3 text-primary">
              <Icon icon="ph:info-bold" className="text-xl" />
              <span className="text-[0.6rem] font-black uppercase tracking-widest">Policy Note</span>
           </div>
           <p className="text-[0.7rem] font-bold text-muted-foreground leading-relaxed">
             All leave applications must be submitted at least 48 hours prior to the commencement date. Medical leaves require certification.
           </p>
        </Card>
      </div>

      {/* Main Application Area */}
      <div className="flex-1 space-y-8">
        <div className="flex items-center gap-6">
           <button onClick={() => router.back()} className="h-14 w-14 rounded-2xl bg-card border border-border flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-lg group">
              <Icon icon="ph:arrow-left-bold" className="text-2xl group-hover:-translate-x-1 transition-transform" />
           </button>
           <div>
              <h1 className="text-4xl font-black tracking-tighter">File Application</h1>
              <p className="text-muted-foreground font-medium uppercase tracking-[0.2em] text-[0.7rem] mt-1">Personnel Absence Protocol Submission</p>
           </div>
        </div>

        <Card className="rounded-[3.5rem] border-border bg-card shadow-2xl overflow-hidden">
           <CardContent className="p-0">
              <div className="grid grid-cols-1 md:grid-cols-2">
                 {/* Left: Reason Selection */}
                 <div className="p-10 lg:p-14 border-b md:border-b-0 md:border-r border-border bg-muted/5">
                    <div className="space-y-8">
                       <div>
                          <h2 className="text-xl font-black tracking-tight">Step 1: Classification</h2>
                          <p className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-widest mt-1">Select the nature of your absence</p>
                       </div>
                       <div className="grid grid-cols-1 gap-4">
                          {reasons.map((r) => (
                            <button
                              key={r.value}
                              onClick={() => { setReason(r.value); setError(null); }}
                              className={cn(
                                "p-6 rounded-[2rem] border-2 text-left transition-all duration-300 flex items-center gap-6 group relative overflow-hidden",
                                reason === r.value 
                                  ? "bg-primary border-primary text-white shadow-xl shadow-primary/20" 
                                  : "bg-card border-border hover:border-primary/30"
                              )}
                            >
                               <div className={cn(
                                 "h-12 w-12 rounded-xl flex items-center justify-center text-2xl transition-all",
                                 reason === r.value ? "bg-white/20" : "bg-muted text-muted-foreground group-hover:text-primary group-hover:bg-primary/10"
                               )}>
                                  <Icon icon={r.icon} />
                               </div>
                               <div>
                                  <p className="text-[0.7rem] font-black uppercase tracking-widest">{r.label}</p>
                                  <p className={cn("text-[0.6rem] font-bold mt-1", reason === r.value ? "text-white/70" : "text-muted-foreground")}>{r.desc}</p>
                               </div>
                               {reason === r.value && (
                                 <motion.div layoutId="activeReason" className="absolute right-6">
                                    <Icon icon="ph:check-circle-fill" className="text-2xl" />
                                 </motion.div>
                               )}
                            </button>
                          ))}
                       </div>
                    </div>
                 </div>

                 {/* Right: Temporal Details */}
                 <div className="p-10 lg:p-14 space-y-10">
                    <div className="space-y-8">
                       <div>
                          <h2 className="text-xl font-black tracking-tight">Step 2: Temporal Scope</h2>
                          <p className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-widest mt-1">Configure your timeline</p>
                       </div>

                       <div className="flex items-center justify-between p-6 rounded-3xl bg-muted/20 border border-border">
                          <div className="space-y-1">
                             <p className="text-xs font-black uppercase tracking-widest">Duration Mode</p>
                             <p className="text-[0.6rem] font-bold text-muted-foreground">Toggle between single day and range</p>
                          </div>
                          <div className="flex items-center gap-3">
                             <span className={cn("text-[0.6rem] font-black uppercase tracking-widest", !isSingleDay ? "text-primary" : "text-muted-foreground")}>Range</span>
                             <Switch checked={isSingleDay} onCheckedChange={setIsSingleDay} />
                             <span className={cn("text-[0.6rem] font-black uppercase tracking-widest", isSingleDay ? "text-primary" : "text-muted-foreground")}>Single</span>
                          </div>
                       </div>

                       <div className="grid gap-6">
                          <AnimatePresence mode="wait">
                             {isSingleDay ? (
                               <motion.div key="single" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-2">
                                  <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Target Date</Label>
                                  <Input type="date" value={singleDate} onChange={e => setSingleDate(e.target.value)} className="h-16 rounded-2xl bg-muted/10 border-border px-6 font-bold text-sm" />
                               </motion.div>
                             ) : (
                               <motion.div key="range" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                     <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Commence</Label>
                                     <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="h-16 rounded-2xl bg-muted/10 border-border px-4 font-bold text-xs" />
                                  </div>
                                  <div className="space-y-2">
                                     <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Conclude</Label>
                                     <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="h-16 rounded-2xl bg-muted/10 border-border px-4 font-bold text-xs" />
                                  </div>
                               </motion.div>
                             )}
                          </AnimatePresence>
                       </div>

                       <div className="space-y-2">
                          <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Additional Context</Label>
                          <Textarea 
                            placeholder="Provide brief details or justification..." 
                            value={customReason}
                            onChange={(e) => setCustomReason(e.target.value)}
                            className="min-h-[100px] rounded-2xl bg-muted/10 border-border p-6"
                          />
                       </div>
                    </div>

                    <div className="pt-6 border-t border-border space-y-6">
                       <AnimatePresence>
                          {error && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-[0.65rem] font-black uppercase tracking-widest flex items-center gap-3">
                               <Icon icon="ph:warning-circle-fill" className="text-xl" />
                               <span>{error}</span>
                            </motion.div>
                          )}
                       </AnimatePresence>

                       <Button 
                        onClick={handleSubmit} 
                        disabled={loading || (daysRequested === 0 && !isSingleDay)} 
                        className="w-full h-20 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-xs shadow-2xl shadow-primary/30 group relative overflow-hidden"
                       >
                          <span className="relative z-10 flex items-center gap-3">
                             {loading ? <Icon icon="ph:spinner-gap-bold" className="animate-spin text-2xl" /> : (
                               <>
                                 <span>Transmit Application</span>
                                 <Icon icon="ph:paper-plane-tilt-fill" className="text-2xl transition-transform group-hover:translate-x-2 group-hover:-translate-y-1" />
                               </>
                             )}
                          </span>
                          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/90 to-primary/80 opacity-0 group-hover:opacity-100 transition-opacity" />
                       </Button>
                    </div>
                 </div>
              </div>
           </CardContent>
        </Card>
      </div>
    </div>
  );
}

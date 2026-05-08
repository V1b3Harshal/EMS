// src/components/cards/AttendanceCard.tsx
"use client";

import React from "react";
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@iconify/react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

type AttendanceRecord = {
  id: string;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  checkInLatitude: number | null;
  checkInLongitude: number | null;
  checkInAddress: string | null;
  checkOutAddress: string | null;
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    role: string;
    profileImageUrl?: string | null;
    department?: string | null;
    position?: string | null;
  };
};

const AttendanceCompactCard: React.FC = () => {
  const { data: session } = useSession();
  
  const { data, isLoading, mutate } = useSWR("/api/attendance/today", defaultFetcher, {
    refreshInterval: 30000, // Poll every 30s instead of 15s, SWR handles deduplication
  });

  const attendanceData: AttendanceRecord[] = Array.isArray(data) ? data : (data?.attendance || []);

  if (!session || (session.user.role !== "HR" && session.user.role !== "ADMIN")) return null;

  const getStatusBadge = (record: AttendanceRecord) => {
    if (!record.checkInTime) return <Badge variant="destructive" className="rounded-xl px-3 font-black text-[0.6rem] uppercase tracking-widest bg-destructive/10 text-destructive border-destructive/20">Absent</Badge>;
    if (!record.checkOutTime) return <Badge className="bg-primary text-primary-foreground rounded-xl px-3 font-black text-[0.6rem] uppercase tracking-widest shadow-lg shadow-primary/20">On Shift</Badge>;
    return <Badge variant="secondary" className="rounded-xl px-3 font-black text-[0.6rem] uppercase tracking-widest bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Completed</Badge>;
  };

  return (
    <Card className="overflow-hidden border border-border bg-card/40 backdrop-blur-xl rounded-3xl md:rounded-[2.5rem] shadow-2xl flex flex-col min-h-[550px]">
      <CardHeader className="flex flex-row items-center justify-between p-6 md:p-8 pb-4 md:pb-6">
        <div className="space-y-1">
          <CardTitle className="text-xl md:text-2xl font-black tracking-tighter">Attendance Monitor</CardTitle>
          <p className="text-[0.6rem] md:text-[0.65rem] font-black text-muted-foreground uppercase tracking-[0.2em]">Live employee activity</p>
        </div>
        <Link href="/hr/attendance">
          <Button variant="secondary" className="rounded-2xl h-11 px-6 text-xs font-black uppercase tracking-widest bg-muted/50 hover:bg-primary hover:text-primary-foreground transition-all">
            View All Logs
          </Button>
        </Link>
      </CardHeader>
      
      <CardContent className="flex-1 p-0 flex flex-col">
        {isLoading ? (
          <div className="p-6 md:p-8 space-y-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-11 w-11 rounded-2xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-8 w-24 rounded-xl" />
              </div>
            ))}
          </div>
        ) : attendanceData.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground/30">
            <Icon icon="ph:users-four-bold" className="text-6xl mb-4" />
            <span className="text-[0.7rem] font-black uppercase tracking-[0.3em]">No Activity</span>
          </div>
        ) : (
          <div className="flex-1 overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="border-border/50 hover:bg-transparent">
                  <TableHead className="pl-8 py-6 text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Employee</TableHead>
                  <TableHead className="py-6 text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Status</TableHead>
                  <TableHead className="py-6 text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Time Logs</TableHead>
                  <TableHead className="pr-8 py-6 text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence mode="popLayout">
                  {attendanceData.slice(0, 6).map((record, index) => (
                    <motion.tr 
                      key={record.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-border/50 hover:bg-primary/5 transition-all group"
                    >
                      <TableCell className="pl-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="relative h-11 w-11 shrink-0 flex items-center justify-center bg-muted rounded-2xl ring-2 ring-border group-hover:ring-primary/30 transition-all duration-300 overflow-hidden">
                            {record.user.profileImageUrl ? (
                              <Image
                                src={record.user.profileImageUrl}
                                alt="Avatar"
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <Icon icon="ph:user-bold" className="text-xl text-primary/40" />
                            )}
                            <div className={cn("absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-card", record.checkOutTime ? "bg-muted" : "bg-emerald-500")} />
                          </div>
                          <div>
                            <p className="font-black text-sm tracking-tight leading-none mb-1">{record.user.firstName} {record.user.lastName}</p>
                            <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">{record.user.department || "Staff"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-5">
                        {getStatusBadge(record)}
                      </TableCell>
                      <TableCell className="py-5">
                        <div className="flex items-center gap-3">
                          <div className="space-y-0.5">
                             <p className="text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest">Entry</p>
                             <p className="text-[0.75rem] font-black tracking-tight">{record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</p>
                          </div>
                          <div className="h-6 w-[1px] bg-border/50" />
                          <div className="space-y-0.5">
                             <p className="text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest">Exit</p>
                             <p className="text-[0.75rem] font-black tracking-tight">{record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="pr-8 py-5 text-right">
                         <Popover>
                          <PopoverTrigger asChild>
                            <button className="h-10 w-10 inline-flex items-center justify-center rounded-2xl bg-muted/50 hover:bg-primary hover:text-primary-foreground transition-all duration-300">
                               <Icon icon="ph:map-pin-bold" className="text-xl" />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent align="end" className="w-80 p-6 rounded-[2rem] bg-card/90 backdrop-blur-2xl border-border shadow-2xl">
                            <div className="space-y-6">
                               <div className="flex items-center gap-3 text-primary">
                                 <Icon icon="ph:navigation-arrow-fill" className="text-2xl" />
                                 <span className="text-[0.7rem] font-black uppercase tracking-[0.2em]">Location Details</span>
                               </div>
                               <div className="space-y-3">
                                 <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 group/item hover:bg-muted/60 transition-colors">
                                    <p className="text-[0.55rem] font-black text-muted-foreground uppercase mb-2 tracking-widest flex items-center">
                                      <Icon icon="ph:sign-in-bold" className="mr-1.5 text-emerald-500" />
                                      Check-In Location
                                    </p>
                                    <p className="text-[0.75rem] font-bold leading-relaxed">{record.checkInAddress || "Standard GPS Point"}</p>
                                 </div>
                                 {record.checkOutAddress && (
                                   <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 group/item hover:bg-muted/60 transition-colors">
                                      <p className="text-[0.55rem] font-black text-muted-foreground uppercase mb-2 tracking-widest flex items-center">
                                        <Icon icon="ph:sign-out-bold" className="mr-1.5 text-destructive" />
                                        Check-Out Location
                                      </p>
                                      <p className="text-[0.75rem] font-bold leading-relaxed">{record.checkOutAddress}</p>
                                   </div>
                                 )}
                               </div>
                            </div>
                          </PopoverContent>
                         </Popover>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AttendanceCompactCard;

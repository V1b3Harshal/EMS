// src/components/cards/EmployeeAttendanceCard.tsx
"use client";

import React, { useMemo } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";
import { format, startOfDay, endOfDay } from "date-fns";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

const EmployeeAttendanceCard: React.FC = () => {
  const { data: session } = useSession();

  const { data, isLoading } = useSWR(
    session?.user?.username ? `/api/attendance/employee?username=${session.user.username}` : null,
    defaultFetcher,
    { refreshInterval: 60000 }
  );

  const attendanceRecords = useMemo(() => {
    const json = data;
    const records = Array.isArray(json) ? json : (json?.attendance || []);
    
    const today = new Date();
    const startToday = startOfDay(today);
    const endToday = endOfDay(today);

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const startYesterday = startOfDay(yesterday);
    const endYesterday = endOfDay(yesterday);

    return records
      .filter((record: any) => {
        const recordDate = new Date(record.date);
        return (
          (recordDate >= startToday && recordDate <= endToday) ||
          (recordDate >= startYesterday && recordDate <= endYesterday)
        );
      })
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [data]);

  if (!session || session.user.role !== "EMPLOYEE") return null;

  return (
    <Card className="overflow-hidden border border-border bg-card/40 backdrop-blur-xl rounded-3xl md:rounded-[2.5rem] shadow-2xl flex flex-col min-h-[500px]">
      <CardHeader className="flex flex-row items-center justify-between p-6 md:p-8 pb-4 md:pb-6">
        <div className="space-y-1">
          <CardTitle className="text-xl font-black tracking-tighter">My Attendance</CardTitle>
          <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">Recent session history</p>
        </div>
        <Link href="/attendance">
          <Button variant="ghost" size="icon" className="rounded-2xl hover:bg-primary/5 text-primary">
            <Icon icon="ph:arrow-square-out-bold" className="text-2xl" />
          </Button>
        </Link>
      </CardHeader>
      
      <CardContent className="flex-1 p-6 md:p-8 pt-0 flex flex-col">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-5 rounded-3xl bg-muted/20 border border-border/50 flex justify-between items-center">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-6 w-16 rounded-xl" />
              </div>
            ))}
          </div>
        ) : attendanceRecords.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground/30">
            <Icon icon="ph:calendar-x-bold" className="text-6xl mb-4" />
            <span className="text-[0.7rem] font-black uppercase tracking-[0.3em]">No Activity Logged</span>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {attendanceRecords.map((record: any, index: number) => (
                <motion.div
                  key={record.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="group p-5 rounded-3xl bg-muted/10 border border-border/50 hover:border-primary/20 hover:bg-primary/5 transition-all flex justify-between items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
                      <Icon icon="ph:clock-bold" className="text-xl" />
                    </div>
                    <div>
                      <p className="text-sm font-black tracking-tight">{format(new Date(record.date), "EEE, MMM d")}</p>
                      <p className="text-[0.65rem] font-bold text-muted-foreground">
                        {record.checkInTime ? format(new Date(record.checkInTime), "hh:mm a") : "--:--"}
                        {" • "}
                        {record.checkOutTime ? format(new Date(record.checkOutTime), "hh:mm a") : "Active"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {!record.checkInTime ? (
                      <span className="text-[0.55rem] font-black uppercase tracking-widest text-destructive px-3 py-1 rounded-full bg-destructive/10">Absent</span>
                    ) : record.checkOutTime ? (
                      <span className="text-[0.55rem] font-black uppercase tracking-widest text-emerald-600 px-3 py-1 rounded-full bg-emerald-500/10">Complete</span>
                    ) : (
                      <span className="text-[0.55rem] font-black uppercase tracking-widest text-primary px-3 py-1 rounded-full bg-primary/10">On Shift</span>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <div className="mt-auto pt-8">
           <Link href="/attendance">
            <Button variant="secondary" className="w-full rounded-2xl h-12 text-xs font-black uppercase tracking-[0.2em] bg-muted/50 hover:bg-primary hover:text-primary-foreground transition-all">
               View Full History
             </Button>
           </Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default EmployeeAttendanceCard;

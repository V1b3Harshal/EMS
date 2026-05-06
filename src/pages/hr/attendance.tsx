// src/pages/hr/attendance.tsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { Icon } from "@iconify/react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

type AttendanceRecord = {
  id: string;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  checkInLatitude: number | null;
  checkInLongitude: number | null;
  checkOutLatitude: number | null;
  checkOutLongitude: number | null;
  checkInAddress: string | null;
  checkOutAddress: string | null;
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    role: string;
    department?: string | null;
    position?: string | null;
    workLocation?: string | null;
    profileImageUrl?: string | null;
  };
  isNew?: boolean;
};

interface AllAttendancePageProps {
  initialAttendance: AttendanceRecord[];
  users: AttendanceRecord["user"][];
}

const ITEMS_PER_PAGE = 15;
const WORK_END_HOUR = 18;

export default function AllAttendancePage({ initialAttendance, users }: AllAttendancePageProps) {
  const router = useRouter();
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>(initialAttendance);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedUser, setSelectedUser] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const lastTimestampRef = useRef(initialAttendance[0]?.date ?? new Date(0).toISOString());

  // SSE Polling Logic (Simplified and cleaned)
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/sse-attendance?poll=1&lastTimestamp=${encodeURIComponent(lastTimestampRef.current)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.type !== "attendanceUpdate" || !data.payload) return;
        const payloadArray = Array.isArray(data.payload) ? data.payload : [data.payload];
        
        const newRecords: AttendanceRecord[] = [];
        for (const raw of payloadArray) {
          const user = users.find(u => u.username.toLowerCase() === raw.userUsername?.toLowerCase());
          if (!user) continue;
          const rec: AttendanceRecord = { ...raw, user, isNew: true };
          newRecords.push(rec);
          if (new Date(rec.date) > new Date(lastTimestampRef.current)) lastTimestampRef.current = rec.date;
        }

        if (newRecords.length) {
          setAttendanceData(prev => {
            const existing = new Set(prev.map(r => r.id));
            return [...newRecords.filter(r => !existing.has(r.id)), ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          });
        }
      } catch (err) { console.error(err); }
    };
    const id = setInterval(poll, 10000);
    return () => clearInterval(id);
  }, [users]);

  const filteredData = useMemo(() => {
    return attendanceData.filter((r) => {
      const d = new Date(r.date);
      const okStart = startDate ? d >= new Date(startDate.setHours(0,0,0,0)) : true;
      const okEnd = endDate ? d <= new Date(endDate.setHours(23,59,59,999)) : true;
      const okUser = selectedUser === "All" || r.user.id === selectedUser;
      const okSearch = r.user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) || r.user.lastName.toLowerCase().includes(searchQuery.toLowerCase());
      return okStart && okEnd && okUser && okSearch;
    });
  }, [attendanceData, startDate, endDate, selectedUser, searchQuery]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayRecords = attendanceData.filter(r => r.date.startsWith(today));
    return {
      present: todayRecords.length,
      onShift: todayRecords.filter(r => !r.checkOutTime).length,
      late: todayRecords.filter(r => r.checkInTime && new Date(r.checkInTime).getHours() >= 10).length,
    }
  }, [attendanceData]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);
  const currentItems = filteredData.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleExport = () => {
    const wsData = filteredData.map(r => ({
      Date: new Date(r.date).toLocaleDateString(),
      Employee: `${r.user.firstName} ${r.user.lastName}`,
      In: r.checkInTime ? new Date(r.checkInTime).toLocaleTimeString() : "--",
      Out: r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : "--",
      Location: r.checkInAddress || "Unknown"
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Logs");
    XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([buf]), `Attendance_Audit_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <Head>
        <title>EMS | Team Attendance Control</title>
      </Head>

      {/* Header & Stats */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Attendance Intelligence</h1>
          <p className="text-muted-foreground font-medium uppercase tracking-[0.2em] text-[0.7rem] mt-1">Live enterprise presence monitor</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
           <div className="flex items-center gap-6 px-8 py-4 rounded-[2rem] bg-card border border-border shadow-xl">
              <div className="flex flex-col items-center">
                 <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Present</span>
                 <span className="text-2xl font-black text-primary leading-none">{stats.present}</span>
              </div>
              <div className="h-8 w-[1px] bg-border" />
              <div className="flex flex-col items-center">
                 <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">On Shift</span>
                 <span className="text-2xl font-black text-emerald-500 leading-none">{stats.onShift}</span>
              </div>
              <div className="h-8 w-[1px] bg-border" />
              <div className="flex flex-col items-center">
                 <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Tardy</span>
                 <span className="text-2xl font-black text-destructive leading-none">{stats.late}</span>
              </div>
           </div>
           <Button onClick={handleExport} className="h-16 px-8 rounded-[2rem] font-black uppercase tracking-widest text-xs">
              <Icon icon="ph:file-xls-bold" className="mr-2 text-xl" />
              Export Audit
           </Button>
        </div>
      </div>

      <Card className="rounded-[3rem] border-border bg-card shadow-2xl overflow-hidden">
        <CardHeader className="p-10 border-b border-border bg-muted/5">
           <div className="flex flex-col xl:flex-row items-center gap-6">
              <div className="relative flex-1 w-full group">
                 <Icon icon="ph:magnifying-glass-bold" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors text-xl" />
                 <Input 
                  placeholder="Search staff by name..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-14 pl-12 rounded-2xl bg-muted/20 border-border"
                 />
              </div>
              <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                 <div className="flex items-center gap-2 p-2 bg-muted/20 rounded-2xl border border-border">
                    <ReactDatePicker
                      selected={startDate}
                      onChange={(d) => setStartDate(d)}
                      placeholderText="Start Date"
                      className="bg-transparent border-none focus:outline-none text-xs font-black uppercase tracking-widest w-32 px-2"
                    />
                    <Icon icon="ph:arrow-right-bold" className="text-muted-foreground" />
                    <ReactDatePicker
                      selected={endDate}
                      onChange={(d) => setEndDate(d)}
                      placeholderText="End Date"
                      className="bg-transparent border-none focus:outline-none text-xs font-black uppercase tracking-widest w-32 px-2"
                    />
                 </div>
                 <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="h-14 px-6 rounded-2xl bg-muted/20 border border-border text-xs font-black uppercase tracking-widest appearance-none outline-none focus:border-primary transition-colors"
                 >
                   <option value="All">All Personnel</option>
                   {users.map(u => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}
                 </select>
              </div>
           </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="pl-10 py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Employee Identity</TableHead>
                  <TableHead className="py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Date</TableHead>
                  <TableHead className="py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Session Status</TableHead>
                  <TableHead className="py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Clock Dynamics</TableHead>
                  <TableHead className="pr-10 py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground text-right">Location Intelligence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence mode="popLayout">
                  {currentItems.map((r, i) => (
                    <motion.tr 
                      key={r.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="border-border hover:bg-primary/5 transition-colors group"
                    >
                      <TableCell className="pl-10 py-6">
                         <div className="flex items-center gap-4">
                            <div className="relative h-12 w-12 shrink-0 flex items-center justify-center bg-muted rounded-2xl ring-2 ring-border group-hover:ring-primary/20 transition-all overflow-hidden">
                                {r.user.profileImageUrl ? (
                                   <Image src={r.user.profileImageUrl} alt="User" fill className="object-cover" />
                                ) : (
                                   <Icon icon="ph:user-bold" className="text-xl text-primary/40" />
                                )}
                            </div>
                            <div>
                               <p className="font-black text-sm tracking-tight">{r.user.firstName} {r.user.lastName}</p>
                               <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">{r.user.department || "General Staff"}</p>
                            </div>
                         </div>
                      </TableCell>
                      <TableCell>
                         <Badge variant="outline" className="rounded-xl font-black text-[0.65rem] uppercase tracking-widest border-border bg-muted/20 px-3">
                           {new Date(r.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                         </Badge>
                      </TableCell>
                      <TableCell>
                         <div className="flex items-center gap-2">
                           <div className={cn("h-2 w-2 rounded-full", r.checkOutTime ? "bg-emerald-500" : "bg-primary animate-pulse")} />
                           <span className="text-xs font-black uppercase tracking-widest text-foreground">{r.checkOutTime ? "Completed" : "Active Shift"}</span>
                         </div>
                      </TableCell>
                      <TableCell>
                         <div className="flex items-center gap-4">
                            <div className="space-y-1">
                               <span className="block text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest">Punch In</span>
                               <span className="block text-xs font-black tracking-tighter tabular-nums">{r.checkInTime ? new Date(r.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</span>
                            </div>
                            <div className="h-8 w-[1px] bg-border" />
                            <div className="space-y-1">
                               <span className="block text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest">Punch Out</span>
                               <span className="block text-xs font-black tracking-tighter tabular-nums">{r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</span>
                            </div>
                         </div>
                      </TableCell>
                      <TableCell className="pr-10 text-right">
                         <Popover>
                            <PopoverTrigger asChild>
                               <Button variant="secondary" className="h-10 w-10 rounded-xl p-0 hover:bg-primary hover:text-primary-foreground transition-all">
                                  <Icon icon="ph:map-pin-bold" className="text-xl" />
                               </Button>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-80 p-6 rounded-[2rem] bg-card border-border shadow-2xl backdrop-blur-xl">
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3 text-primary">
                                     <Icon icon="ph:navigation-arrow-fill" className="text-2xl" />
                                     <span className="text-[0.7rem] font-black uppercase tracking-widest">GPS Audit Data</span>
                                  </div>
                                  <div className="space-y-3">
                                     <div className="p-4 rounded-2xl bg-muted/40 border border-border/50">
                                        <p className="text-[0.55rem] font-black text-muted-foreground uppercase mb-2">Check-In Origin</p>
                                        <p className="text-[0.75rem] font-bold leading-relaxed">{r.checkInAddress || "Captured at secured zone"}</p>
                                     </div>
                                     {r.checkOutAddress && (
                                       <div className="p-4 rounded-2xl bg-muted/40 border border-border/50">
                                          <p className="text-[0.55rem] font-black text-muted-foreground uppercase mb-2">Check-Out Origin</p>
                                          <p className="text-[0.75rem] font-bold leading-relaxed">{r.checkOutAddress}</p>
                                       </div>
                                     )}
                                  </div>
                                  <Link href={`https://www.google.com/maps?q=${r.checkInLatitude},${r.checkInLongitude}`} target="_blank" className="block">
                                     <Button variant="outline" className="w-full rounded-xl text-[0.6rem] font-black uppercase tracking-widest h-9">View Physical Map</Button>
                                  </Link>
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
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-8 border-t border-border flex items-center justify-between">
               <p className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Displaying {currentItems.length} of {filteredData.length} Logs</p>
               <div className="flex items-center gap-3">
                  <Button variant="secondary" className="rounded-xl h-11 px-6 font-black text-xs uppercase tracking-widest" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>Prev</Button>
                  <Button variant="secondary" className="rounded-xl h-11 px-6 font-black text-xs uppercase tracking-widest" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next</Button>
               </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const session = await getServerSession(ctx.req, ctx.res, authOptions);
  if (!session?.user || !["HR", "ADMIN"].includes(session.user.role)) return { redirect: { destination: "/unauthorized", permanent: false } };
  const attendanceRecords = await prisma.attendance.findMany({ orderBy: { date: "desc" } });
  const userRecords = await prisma.user.findMany({
    select: { id: true, username: true, firstName: true, lastName: true, role: true, department: true, position: true, workLocation: true, profileImageUrl: true }
  });
  const initialAttendance = attendanceRecords.map(r => {
    const user = userRecords.find(u => u.username === (r as any).userUsername);
    if (!user) return null;
    return {
      ...r,
      date: r.date.toISOString(),
      checkInTime: r.checkInTime?.toISOString() ?? null,
      checkOutTime: r.checkOutTime?.toISOString() ?? null,
      user
    };
  }).filter(Boolean);

  return { props: { initialAttendance: JSON.parse(JSON.stringify(initialAttendance)), users: userRecords } };
};

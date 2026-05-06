// src/pages/leave/index.tsx
"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import Head from "next/head"
import { useSession } from "next-auth/react"
import type { LeaveRequest } from "@prisma/client"
import Link from "next/link"
import { Icon } from "@iconify/react"
import { motion, AnimatePresence } from "framer-motion"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export default function LeavePage() {
  const { data: session } = useSession()
  const [balance, setBalance] = useState<number>(28)
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [loading, setLoading] = useState(true)

  const calculateDurationInDays = useCallback((start: string | Date, end: string | Date): number => {
    const startDate = new Date(start)
    const endDate = new Date(end)
    const diffMs = endDate.getTime() - startDate.getTime()
    return diffMs < 0 ? 0 : Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1
  }, [])

  useEffect(() => {
    if (!session?.user?.username) return
    const fetchData = async () => {
      try {
        const [reqRes, balRes] = await Promise.all([
          fetch(`/api/leaveRequests?userUsername=${session.user.username}`),
          fetch(`/api/leaveRequests/getleavebalance?username=${session.user.username}`)
        ])
        const reqData = await reqRes.json()
        const balData = await balRes.json()
        setLeaveRequests(reqData.sort((a: any, b: any) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()))
        setBalance(balData.leaveBalance ?? 28)
      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [session])

  const stats = useMemo(() => {
    const used = leaveRequests.reduce((acc, r) => r.requestStatus !== "Declined" ? acc + calculateDurationInDays(r.startDate, r.endDate) : acc, 0)
    return {
      used,
      remaining: Math.max(0, balance - used),
      pending: leaveRequests.filter(r => r.requestStatus === "Pending").length,
      total: balance
    }
  }, [leaveRequests, balance, calculateDurationInDays])

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <Head>
        <title>EMS | Leave Management</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Leave Management</h1>
          <p className="text-muted-foreground font-medium uppercase tracking-[0.2em] text-[0.7rem] mt-1">Plan and track your time-off requests</p>
        </div>
        <Link href="/leave/new">
          <Button size="lg" className="h-16 px-8 rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20">
            <Icon icon="ph:plus-bold" className="mr-2 text-xl" />
            New Request
          </Button>
        </Link>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
         {[
           { label: "Used Balance", val: stats.used, icon: "ph:calendar-x-bold", color: "text-primary" },
           { label: "Remaining", val: stats.remaining, icon: "ph:clock-bold", color: "text-emerald-500" },
           { label: "Pending", val: stats.pending, icon: "ph:hourglass-bold", color: "text-amber-500" },
           { label: "Annual Quota", val: stats.total, icon: "ph:info-bold", color: "text-muted-foreground" }
         ].map((s, i) => (
           <Card key={i} className="rounded-[2.5rem] border-border bg-card shadow-xl group hover:border-primary/20 transition-all">
              <CardContent className="p-8 flex items-center gap-6">
                 <div className={cn("h-14 w-14 rounded-2xl bg-muted/50 flex items-center justify-center text-2xl transition-all group-hover:scale-110", s.color)}>
                    <Icon icon={s.icon} />
                 </div>
                 <div>
                    <p className="text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground mb-1">{s.label}</p>
                    <p className="text-2xl font-black tracking-tight">{s.val} <span className="text-[0.6rem] font-bold text-muted-foreground">Days</span></p>
                 </div>
              </CardContent>
           </Card>
         ))}
      </div>

      {/* Leave Requests Grid */}
      <div className="space-y-6">
         <div className="flex items-center justify-between px-4">
            <h2 className="text-xl font-black tracking-tight">Recent Applications</h2>
            <Badge variant="secondary" className="rounded-xl font-black text-[0.6rem] uppercase tracking-widest px-3 py-1">History View</Badge>
         </div>

         {loading ? (
           <div className="flex justify-center py-20">
              <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
           </div>
         ) : leaveRequests.length === 0 ? (
           <div className="flex flex-col items-center justify-center py-24 text-muted-foreground/30 bg-card/20 rounded-[3rem] border border-dashed border-border">
              <Icon icon="ph:airplane-landing-bold" className="text-7xl mb-4" />
              <p className="text-[0.7rem] font-black uppercase tracking-[0.3em]">No records found</p>
           </div>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
             <AnimatePresence mode="popLayout">
               {leaveRequests.map((leave, i) => (
                 <motion.div 
                  key={leave.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                 >
                   <Card className="rounded-[2.5rem] border-border bg-card shadow-xl hover:border-primary/20 transition-all group overflow-hidden">
                      <div className={cn(
                        "h-2 w-full",
                        leave.requestStatus === "Accepted" ? "bg-emerald-500" :
                        leave.requestStatus === "Declined" ? "bg-destructive" : "bg-amber-500"
                      )} />
                      <CardHeader className="p-8 pb-4">
                         <div className="flex items-center justify-between mb-4">
                            <Badge variant="outline" className="rounded-xl font-black text-[0.6rem] uppercase tracking-widest border-border bg-muted/20 px-3">
                               {leave.reason}
                            </Badge>
                            <span className="text-[0.6rem] font-black uppercase text-muted-foreground tracking-widest">
                               {calculateDurationInDays(leave.startDate, leave.endDate)} Days
                            </span>
                         </div>
                         <CardTitle className="text-lg font-black tracking-tight line-clamp-1">{leave.reason}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-8 pt-0">
                         <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/20 border border-border/50 mb-6">
                            <div className="flex-1 text-center">
                               <p className="text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest mb-1">From</p>
                               <p className="text-[0.8rem] font-black tracking-tight">{new Date(leave.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                            </div>
                            <Icon icon="ph:arrow-right-bold" className="text-muted-foreground/30" />
                            <div className="flex-1 text-center">
                               <p className="text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest mb-1">To</p>
                               <p className="text-[0.8rem] font-black tracking-tight">{new Date(leave.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                            </div>
                         </div>
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                               <div className={cn(
                                 "h-2 w-2 rounded-full",
                                 leave.requestStatus === "Accepted" ? "bg-emerald-500" :
                                 leave.requestStatus === "Declined" ? "bg-destructive" : "bg-amber-500 animate-pulse"
                               )} />
                               <span className="text-[0.65rem] font-black uppercase tracking-widest">{leave.requestStatus}</span>
                            </div>
                            <Button variant="ghost" className="h-8 rounded-xl text-[0.6rem] font-black uppercase tracking-widest px-3">View Details</Button>
                         </div>
                      </CardContent>
                   </Card>
                 </motion.div>
               ))}
             </AnimatePresence>
           </div>
         )}
      </div>
    </div>
  )
}

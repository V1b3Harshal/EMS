// src/pages/manage/leave.tsx
"use client"

import { useEffect, useState, useMemo } from "react"
import Head from "next/head"
import { useSession } from "next-auth/react"
import { useRouter } from "next/router"
import type { LeaveRequest } from "@prisma/client"
import { motion, AnimatePresence } from "framer-motion"
import { Icon } from "@iconify/react"
import Image from "next/image"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type UserData = {
  username: string
  firstName: string
  lastName: string
  department?: string | null
  position?: string | null
  profileImageUrl?: string | null
}

type LeaveRequestWithUser = LeaveRequest & {
  user: UserData
}

export default function LeaveManagementPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestWithUser[]>([])
  const [filter, setFilter] = useState("Pending")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user?.role !== "HR") router.push("/leave")
  }, [session, status, router])

  const fetchLeaves = async () => {
    try {
      const res = await fetch(`/api/leaveRequests`)
      const data: LeaveRequestWithUser[] = await res.json()
      // Filter out self
      setLeaveRequests(data.filter(r => r.userUsername !== session?.user?.username))
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLeaves() }, [session])

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/leaveRequests/updateleavestatus?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestStatus: newStatus }),
      })
      if (res.ok) fetchLeaves();
    } catch (error) {
      console.error(error)
    }
  }

  const filteredData = useMemo(() => {
    return leaveRequests.filter(r => {
      const okStatus = filter === "all" || r.requestStatus === filter;
      const okSearch = r.user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       r.user.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       r.reason.toLowerCase().includes(searchQuery.toLowerCase());
      return okStatus && okSearch;
    });
  }, [leaveRequests, filter, searchQuery]);

  const stats = useMemo(() => ({
    pending: leaveRequests.filter(r => r.requestStatus === "Pending").length,
    approved: leaveRequests.filter(r => r.requestStatus === "Accepted").length,
    declined: leaveRequests.filter(r => r.requestStatus === "Declined").length,
  }), [leaveRequests]);

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <Head>
        <title>EMS | Leave Command Center</title>
      </Head>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Leave Administration</h1>
          <p className="text-muted-foreground font-medium uppercase tracking-[0.2em] text-[0.7rem] mt-1">Review and manage personnel time-off requests</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
           <div className="flex items-center gap-6 px-8 py-4 rounded-[2rem] bg-card border border-border shadow-xl">
              <div className="flex flex-col items-center">
                 <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Queue</span>
                 <span className="text-2xl font-black text-amber-500 leading-none">{stats.pending}</span>
              </div>
              <div className="h-8 w-[1px] bg-border" />
              <div className="flex flex-col items-center">
                 <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Cleared</span>
                 <span className="text-2xl font-black text-emerald-500 leading-none">{stats.approved}</span>
              </div>
              <div className="h-8 w-[1px] bg-border" />
              <div className="flex flex-col items-center">
                 <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Denied</span>
                 <span className="text-2xl font-black text-destructive leading-none">{stats.declined}</span>
              </div>
           </div>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row items-center gap-6">
         <div className="relative flex-1 w-full group">
            <Icon icon="ph:magnifying-glass-bold" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors text-xl" />
            <Input 
              placeholder="Search personnel or leave types..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-14 pl-12 rounded-2xl bg-card border-border shadow-lg"
            />
         </div>
         <div className="flex items-center gap-2 p-2 bg-card rounded-2xl border border-border shadow-lg">
            {["Pending", "Accepted", "Declined", "all"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-6 py-2 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all",
                  filter === f ? "bg-primary text-white shadow-lg shadow-primary/20" : "hover:bg-muted/50 text-muted-foreground"
                )}
              >
                {f === "all" ? "All Requests" : f}
              </button>
            ))}
         </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
           <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
        </div>
      ) : filteredData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground/30 bg-card/10 rounded-[3rem] border border-dashed border-border">
           <Icon icon="ph:files-bold" className="text-8xl mb-4" />
           <p className="text-[0.8rem] font-black uppercase tracking-[0.4em]">No applications detected</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
           <AnimatePresence mode="popLayout">
              {filteredData.map((leave, i) => (
                <motion.div 
                   key={leave.id}
                   initial={{ opacity: 0, scale: 0.95 }}
                   animate={{ opacity: 1, scale: 1 }}
                   transition={{ delay: i * 0.05 }}
                >
                   <Card className="rounded-[3rem] border-border bg-card shadow-xl hover:shadow-2xl hover:border-primary/20 transition-all group overflow-hidden">
                      <div className={cn(
                        "h-2 w-full",
                        leave.requestStatus === "Accepted" ? "bg-emerald-500" :
                        leave.requestStatus === "Declined" ? "bg-destructive" : "bg-amber-500"
                      )} />
                      <CardHeader className="p-8 pb-4">
                         <div className="flex items-center gap-4 mb-6">
                            <div className="relative h-14 w-14 shrink-0 flex items-center justify-center bg-muted rounded-2xl ring-2 ring-border group-hover:ring-primary/20 transition-all overflow-hidden">
                                {leave.user.profileImageUrl ? (
                                   <Image src={leave.user.profileImageUrl} alt="User" fill className="object-cover" />
                                ) : (
                                   <Icon icon="ph:user-bold" className="text-2xl text-primary/40" />
                                )}
                            </div>
                            <div>
                               <p className="font-black text-lg tracking-tighter leading-none mb-1">{leave.user.firstName} {leave.user.lastName}</p>
                               <p className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-widest">{leave.user.department || "Staff"}</p>
                            </div>
                         </div>
                         <div className="flex items-center justify-between">
                            <Badge variant="outline" className="rounded-xl font-black text-[0.6rem] uppercase tracking-widest border-border bg-muted/20 px-3">
                                Absence
                            </Badge>
                            <span className="text-[0.65rem] font-black uppercase text-primary tracking-widest">
                               {Math.floor((new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) / (1000*60*60*24)) + 1} Days
                            </span>
                         </div>
                      </CardHeader>
                      <CardContent className="p-8 pt-0 space-y-6">
                         <div className="p-6 rounded-[2rem] bg-muted/10 border border-border/50">
                            <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground mb-2">Statement of Reason</p>
                            <p className="text-sm font-bold leading-relaxed line-clamp-3 italic">"{leave.reason}"</p>
                         </div>
                         
                         <div className="flex items-center gap-4 px-4 py-2 bg-card rounded-2xl border border-border shadow-sm">
                            <div className="flex-1 text-center">
                               <p className="text-[0.5rem] font-black text-muted-foreground uppercase mb-1">Commences</p>
                               <p className="text-[0.8rem] font-black">{new Date(leave.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                            </div>
                            <div className="h-6 w-[1px] bg-border" />
                            <div className="flex-1 text-center">
                               <p className="text-[0.5rem] font-black text-muted-foreground uppercase mb-1">Concludes</p>
                               <p className="text-[0.8rem] font-black">{new Date(leave.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                            </div>
                         </div>

                         <div className="flex items-center gap-3">
                            {leave.requestStatus === "Pending" ? (
                               <>
                                 <Button 
                                   onClick={() => handleStatusUpdate(leave.id, "Accepted")}
                                   className="flex-1 h-12 rounded-2xl font-black text-[0.6rem] uppercase tracking-widest bg-emerald-500 hover:bg-emerald-600 border-none shadow-lg shadow-emerald-500/20"
                                 >
                                   Grant Leave
                                 </Button>
                                 <Button 
                                   onClick={() => handleStatusUpdate(leave.id, "Declined")}
                                   variant="destructive"
                                   className="flex-1 h-12 rounded-2xl font-black text-[0.6rem] uppercase tracking-widest shadow-lg shadow-destructive/20"
                                 >
                                   Deny Request
                                 </Button>
                               </>
                            ) : (
                               <div className="w-full text-center py-2 px-4 rounded-2xl bg-muted/20 border border-border">
                                  <span className={cn(
                                    "text-[0.65rem] font-black uppercase tracking-[0.2em]",
                                    leave.requestStatus === "Accepted" ? "text-emerald-500" : "text-destructive"
                                  )}>
                                    Request {leave.requestStatus}
                                  </span>
                               </div>
                            )}
                         </div>
                      </CardContent>
                   </Card>
                </motion.div>
              ))}
           </AnimatePresence>
        </div>
      )}
    </div>
  );
}

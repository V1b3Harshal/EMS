// src/components/Attendance.tsx
'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Icon } from '@iconify/react'
import { useAttendanceMarking } from '@/hooks/useAttendanceMarking'
import { Attendance } from '@prisma/client'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface MobileAttendanceMarkingProps {
  username?: string
  onAttendanceMarked: () => void
}

export function MobileAttendanceMarking({
  username,
  onAttendanceMarked,
}: MobileAttendanceMarkingProps) {
  const {
    markAttendance,
    resetAttendance,
    loading,
    attendanceStatus,
  } = useAttendanceMarking(username ?? '', onAttendanceMarked)

  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleAttendance = (action: 'checkin' | 'checkout') => () => markAttendance(action)

  if (!username) return null;

  return (
    <Card className="rounded-[3rem] border-border bg-card/40 backdrop-blur-xl shadow-2xl overflow-hidden group">
      <CardHeader className="p-10 pb-6 relative">
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h2 className="text-3xl font-black tracking-tighter leading-none mb-2">Shift Portal</h2>
            <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[0.7rem]">
              <Icon icon="ph:calendar-bold" />
              <span>{format(currentTime, "EEEE, MMMM do")}</span>
            </div>
          </div>
          <motion.div 
            whileHover={{ rotate: 15 }}
            className="h-16 w-16 rounded-[2rem] bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-lg shadow-primary/5"
          >
            <Icon icon="ph:fingerprint-simple-bold" className="text-4xl" />
          </motion.div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 h-40 w-40 bg-primary/5 blur-[60px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      </CardHeader>
      
      <CardContent className="p-10 pt-0 space-y-8 relative z-10">
        {/* Digital Clock with enhanced design */}
        <div className="bg-muted/30 rounded-[2.5rem] p-10 border border-border/50 flex flex-col items-center justify-center text-center relative overflow-hidden group/clock transition-all hover:bg-muted/40">
          <span className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-muted-foreground/60 mb-2">System Sync Time</span>
          <div className="flex items-baseline gap-1">
            <span className="text-5xl font-black tracking-tighter tabular-nums text-foreground group-hover/clock:text-primary transition-colors">
              {format(currentTime, "HH:mm:ss")}
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2 px-4 py-1 rounded-full bg-primary/5 border border-primary/10">
             <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
             <span className="text-[0.6rem] font-black uppercase tracking-widest text-primary">Live Connection</span>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="grid grid-cols-2 gap-6">
          <motion.div 
            layout
            className={cn(
              "p-6 rounded-[2.5rem] border transition-all duration-500", 
              attendanceStatus.checkedIn ? "bg-primary/5 border-primary/30 shadow-lg shadow-primary/5" : "bg-muted/20 border-border"
            )}
          >
            <div className="flex items-center justify-between mb-3">
               <span className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Clock In</span>
               {attendanceStatus.checkedIn && (
                 <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                   <Icon icon="ph:check-circle-fill" className="text-primary text-xl" />
                 </motion.div>
               )}
            </div>
            <p className={cn("text-2xl font-black tracking-tight tabular-nums", attendanceStatus.checkedIn ? "text-primary" : "text-muted-foreground")}>
              {attendanceStatus.checkInTime ? format(new Date(attendanceStatus.checkInTime), "hh:mm a") : "--:--"}
            </p>
          </motion.div>

          <motion.div 
            layout
            className={cn(
              "p-6 rounded-[2.5rem] border transition-all duration-500", 
              attendanceStatus.checkedOut ? "bg-destructive/5 border-destructive/30 shadow-lg shadow-destructive/5" : "bg-muted/20 border-border"
            )}
          >
            <div className="flex items-center justify-between mb-3">
               <span className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Clock Out</span>
               {attendanceStatus.checkedOut && (
                 <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                   <Icon icon="ph:check-circle-fill" className="text-destructive text-xl" />
                 </motion.div>
               )}
            </div>
            <p className={cn("text-2xl font-black tracking-tight tabular-nums", attendanceStatus.checkedOut ? "text-destructive" : "text-muted-foreground")}>
              {attendanceStatus.checkInTime && attendanceStatus.checkOutTime ? format(new Date(attendanceStatus.checkOutTime), "hh:mm a") : "--:--"}
            </p>
          </motion.div>
        </div>

        {/* Actions with enhanced buttons */}
        <div className="grid gap-4">
          <Button
            size="lg"
            onClick={handleAttendance('checkin')}
            disabled={loading || attendanceStatus.checkedIn}
            className={cn(
              "h-16 rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-[0.7rem] shadow-2xl transition-all duration-300",
              attendanceStatus.checkedIn ? "bg-muted text-muted-foreground cursor-not-allowed border-none shadow-none" : "bg-primary hover:bg-primary/90 shadow-primary/20 hover:shadow-primary/30"
            )}
          >
            {loading ? (
              <Icon icon="ph:circle-notch-bold" className="animate-spin text-xl" />
            ) : (
              <>
                <Icon icon="ph:play-fill" className="mr-2 text-lg" />
                {attendanceStatus.checkedIn ? 'Shift In Progress' : 'Start My Shift'}
              </>
            )}
          </Button>
          
          <Button
            size="lg"
            variant="outline"
            onClick={handleAttendance('checkout')}
            disabled={loading || !attendanceStatus.checkedIn || attendanceStatus.checkedOut}
            className={cn(
              "h-16 rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-[0.7rem] border-2 transition-all duration-300",
              !attendanceStatus.checkedIn || attendanceStatus.checkedOut ? "opacity-50" : "hover:bg-destructive hover:text-white hover:border-destructive"
            )}
          >
            {loading ? (
              <Icon icon="ph:circle-notch-bold" className="animate-spin text-xl" />
            ) : (
              <>
                <Icon icon="ph:stop-fill" className="mr-2 text-lg" />
                {attendanceStatus.checkedOut ? 'Shift Completed' : 'End My Shift'}
              </>
            )}
          </Button>
        </div>

        {/* Debug / Test Section */}
        <div className="pt-4 border-t border-border/50">
           <TooltipProvider>
              <Tooltip>
                 <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetAttendance}
                      disabled={loading}
                      className="w-full h-10 rounded-xl text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-all"
                    >
                       <Icon icon="ph:bug-bold" className="mr-2 text-sm" />
                       Reset Session Artifacts (UAT)
                    </Button>
                 </TooltipTrigger>
                 <TooltipContent className="bg-primary text-white border-none rounded-xl p-4 shadow-2xl">
                    <p className="text-[0.65rem] font-black uppercase tracking-widest leading-relaxed max-w-[200px]">
                       [DEBUG MODE] Purges today's attendance data to allow iterative protocol testing.
                    </p>
                 </TooltipContent>
              </Tooltip>
           </TooltipProvider>
        </div>

      </CardContent>
    </Card>
  )
}

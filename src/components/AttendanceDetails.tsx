// src/components/AttendanceDetails.tsx
'use client'

import React, { useMemo, useState, useEffect } from 'react'
import { format, differenceInMinutes } from 'date-fns'
import { motion, AnimatePresence } from 'framer-motion'
import { Icon } from '@iconify/react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Attendance } from '@prisma/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { calculateDistance } from '@/lib/geo'

interface MobileAttendanceDetailsProps {
  attendanceRecords: Attendance[]
  userName: string
  geofences: any[]
}

interface AttendanceWithDuration extends Attendance {
  duration: string
  status: 'On Time' | 'Late' | 'Early Leave' | 'Absent'
  nearestOffice?: any
  distanceToOffice?: number
}

export default function MobileAttendanceDetails({
  attendanceRecords,
  userName,
  geofences,
}: MobileAttendanceDetailsProps) {
  const [filterDate, setFilterDate] = useState<string>('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const processedRecords = useMemo(() => {
    return attendanceRecords.map((record): AttendanceWithDuration => {
      const duration = record.checkInTime && record.checkOutTime
          ? differenceInMinutes(new Date(record.checkOutTime), new Date(record.checkInTime))
          : 0

      let status: AttendanceWithDuration['status'] = 'On Time'
      const checkInHour = record.checkInTime ? new Date(record.checkInTime).getHours() : 0
      const checkOutHour = record.checkOutTime ? new Date(record.checkOutTime).getHours() : 0

      if (!record.checkInTime) status = 'Absent'
      else if (checkInHour >= 10) status = 'Late'
      else if (checkOutHour < 17 && record.checkOutTime) status = 'Early Leave'

      // Find nearest office
      let nearestOffice = null
      let minDistance = Infinity

      if (record.checkInLatitude && record.checkInLongitude) {
        geofences.forEach(gf => {
          const dist = calculateDistance(
            record.checkInLatitude!, 
            record.checkInLongitude!, 
            gf.latitude, 
            gf.longitude
          )
          if (dist < minDistance) {
            minDistance = dist
            nearestOffice = gf
          }
        })
      }

      return {
        ...record,
        duration: duration ? `${Math.floor(duration / 60)}h ${duration % 60}m` : '-',
        status,
        nearestOffice,
        distanceToOffice: minDistance === Infinity ? undefined : minDistance,
      }
    })
  }, [attendanceRecords, geofences])

  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5

  const filteredRecords = useMemo(() => {
    if (!filterDate) return processedRecords
    return processedRecords.filter(r => format(new Date(r.date), "yyyy-MM-dd") === filterDate)
  }, [processedRecords, filterDate])

  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage)
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredRecords.slice(start, start + itemsPerPage)
  }, [filteredRecords, currentPage])

  // Reset to page 1 when filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [filterDate])

  const stats = useMemo(() => {
    return {
      total: processedRecords.length,
      onTime: processedRecords.filter(r => r.status === 'On Time').length,
      late: processedRecords.filter(r => r.status === 'Late').length,
      absent: processedRecords.filter(r => r.status === 'Absent').length,
    }
  }, [processedRecords])

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Sessions', value: stats.total, icon: 'ph:list-checks-bold', color: 'text-primary' },
          { label: 'On Time', value: stats.onTime, icon: 'ph:timer-bold', color: 'text-primary' },
          { label: 'Late', value: stats.late, icon: 'ph:clock-bold', color: 'text-orange-500' },
          { label: 'Absent', value: stats.absent, icon: 'ph:x-circle-bold', color: 'text-destructive' },
        ].map((stat) => (
          <Card key={stat.label} className="rounded-[1.5rem] border-border bg-card/50 p-6 flex flex-col items-center text-center space-y-2">
            <Icon icon={stat.icon} className={cn("text-2xl", stat.color)} />
            <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">{stat.label}</span>
            <span className="text-2xl font-black tracking-tighter">{stat.value}</span>
          </Card>
        ))}
      </div>

      <Card className="rounded-[2.5rem] border-border bg-card shadow-xl overflow-hidden">
        <CardHeader className="p-8 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl font-black tracking-tight">Shift History</CardTitle>
            <CardDescription className="font-medium uppercase tracking-widest text-[0.6rem]">Identity Artifact Logs</CardDescription>
          </div>
          <div className="flex items-center gap-2 bg-muted/50 p-2 rounded-2xl border border-border">
            <Icon icon="ph:calendar-bold" className="text-muted-foreground ml-2" />
            <input 
              type="date" 
              className="bg-transparent border-none text-xs font-bold focus:ring-0 outline-none uppercase" 
              value={filterDate} 
              onChange={(e) => setFilterDate(e.target.value)}
            />
            {filterDate && (
              <button onClick={() => setFilterDate('')} className="p-1 hover:bg-muted rounded-lg transition-colors">
                <Icon icon="ph:x-bold" className="text-muted-foreground" />
              </button>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <div className="divide-y divide-border min-h-[400px]">
            {paginatedRecords.length === 0 ? (
              <div className="p-12 text-center">
                <Icon icon="ph:file-search-bold" className="text-5xl text-muted-foreground/20 mx-auto mb-2" />
                <p className="text-muted-foreground font-bold">No records found for this period.</p>
              </div>
            ) : (
              paginatedRecords.map((record) => (
                <div key={record.id} className="group overflow-hidden">
                  <div 
                    onClick={() => setExpandedId(expandedId === record.id ? null : record.id)}
                    className={cn(
                      "p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-muted/30 transition-all cursor-pointer",
                      expandedId === record.id && "bg-muted/50"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-12 w-12 rounded-2xl flex items-center justify-center transition-colors",
                        expandedId === record.id ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                      )}>
                        <Icon icon={expandedId === record.id ? "ph:caret-up-bold" : "ph:calendar-blank-bold"} className="text-2xl" />
                      </div>
                      <div>
                        <h4 className="font-black tracking-tight">{format(new Date(record.date), "EEEE, MMM d")}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className={cn("text-[0.6rem] font-black uppercase tracking-widest border-none p-0", 
                            record.status === 'On Time' ? "text-primary" : 
                            record.status === 'Late' ? "text-orange-500" : 
                            record.status === 'Absent' ? "text-destructive" : "text-blue-500")}>
                            {record.status}
                          </Badge>
                          {record.distanceToOffice !== undefined && record.distanceToOffice > 500 && (
                            <Badge variant="outline" className="text-[0.6rem] font-black uppercase tracking-widest text-destructive bg-destructive/5 border-destructive/20 px-2">
                               Remote Node
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-8 flex-1 max-w-xl">
                      <div className="space-y-1">
                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground block">In</span>
                        <span className="text-sm font-bold tabular-nums">{record.checkInTime ? format(new Date(record.checkInTime), "hh:mm a") : "--:--"}</span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground block">Out</span>
                        <span className="text-sm font-bold tabular-nums">{record.checkOutTime ? format(new Date(record.checkOutTime), "hh:mm a") : "--:--"}</span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground block">Duration</span>
                        <span className="text-sm font-bold tabular-nums">{record.duration}</span>
                      </div>
                    </div>
                    
                    <div className="hidden md:block">
                       <Icon icon="ph:caret-right-bold" className={cn("text-xl text-muted-foreground transition-transform", expandedId === record.id && "rotate-90 text-primary")} />
                    </div>
                  </div>

                  <AnimatePresence>
                    {expandedId === record.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="bg-muted/10 border-t border-border overflow-hidden"
                      >
                        <div className="p-8 space-y-8">
                          <div className="grid lg:grid-cols-2 gap-8">
                            <div className="space-y-4">
                               <div className="flex items-center gap-3">
                                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                                  <h5 className="text-[0.7rem] font-black uppercase tracking-[0.2em] text-primary">Location Analytics</h5>
                               </div>
                               <div className="bg-card rounded-[2rem] border border-border p-6 space-y-4 shadow-xl">
                                  <div className="space-y-1">
                                     <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Capture Address</span>
                                     <p className="text-sm font-bold leading-relaxed">{record.checkInAddress || "Captured at secured zone"}</p>
                                  </div>
                                  <div className="h-[1px] bg-border" />
                                  <div className="flex items-center justify-between">
                                     <div>
                                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Nearest Office</span>
                                        <p className="text-sm font-black text-primary">{record.nearestOffice?.name || "Global Network"}</p>
                                     </div>
                                     <div className="text-right">
                                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Proximity</span>
                                        <p className={cn("text-sm font-black", (record.distanceToOffice || 0) > 500 ? "text-destructive" : "text-emerald-500")}>
                                           {record.distanceToOffice ? `${(record.distanceToOffice / 1000).toFixed(2)} km` : "N/A"}
                                        </p>
                                     </div>
                                  </div>
                                  <div className="pt-4">
                                     <Badge variant="outline" className={cn("w-full justify-center py-2 rounded-xl font-black uppercase tracking-widest", 
                                       (record.distanceToOffice || 0) <= 500 ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-destructive/10 text-destructive border-destructive/20")}>
                                       {(record.distanceToOffice || 0) <= 500 ? "Inside Authorized Geofence" : "Unauthorized Remote Access"}
                                     </Badge>
                                  </div>
                               </div>
                            </div>

                            <div className="relative rounded-[2rem] border border-border bg-card overflow-hidden h-[300px] shadow-2xl group/map">
                               {record.checkInLatitude && record.checkInLongitude ? (
                                  <>
                                    <img 
                                      src={record.nearestOffice 
                                        ? `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/pin-s-marker+ff0000(${record.checkInLongitude},${record.checkInLatitude}),pin-s-briefcase+3b82f6(${record.nearestOffice.longitude},${record.nearestOffice.latitude})/auto/600x300?access_token=${mapboxToken}`
                                        : `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/pin-s-marker+ff0000(${record.checkInLongitude},${record.checkInLatitude})/${record.checkInLongitude},${record.checkInLatitude},14/600x300?access_token=${mapboxToken}`
                                      }
                                      alt="Location Map"
                                      className="w-full h-full object-cover grayscale-[0.2] contrast-[1.1] transition-transform duration-700 group-hover/map:scale-110"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
                                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                                       <div className="flex items-center gap-2 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10">
                                          <div className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                          <span className="text-[0.55rem] font-black uppercase tracking-widest text-white">Punch Location</span>
                                       </div>
                                       <a 
                                        href={`https://www.google.com/maps?q=${record.checkInLatitude},${record.checkInLongitude}`}
                                        target="_blank"
                                        className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                                       >
                                          <Icon icon="ph:navigation-arrow-fill" className="text-xl" />
                                       </a>
                                    </div>
                                  </>
                               ) : (
                                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8 text-center">
                                     <Icon icon="ph:map-trifold-bold" className="text-4xl mb-2 opacity-20" />
                                     <p className="text-[0.6rem] font-black uppercase tracking-widest">Geospatial Artifacts Missing</p>
                                  </div>
                                )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))
            )}
          </div>

          {/* Pagination Protocol */}
          {totalPages > 1 && (
            <div className="p-6 border-t border-border flex items-center justify-between bg-muted/10">
               <span className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
                 Page {currentPage} of {totalPages}
               </span>
               <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => prev - 1)}
                    className="h-10 w-10 rounded-xl p-0"
                  >
                    <Icon icon="ph:caret-left-bold" />
                  </Button>
                  <div className="flex items-center gap-1">
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1;
                      // Only show current, first, last, and neighbors
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                        return (
                          <Button
                            key={page}
                            variant={currentPage === page ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className={cn(
                              "h-10 w-10 rounded-xl text-[0.6rem] font-black",
                              currentPage === page && "shadow-lg shadow-primary/20"
                            )}
                          >
                            {page}
                          </Button>
                        );
                      }
                      if (page === 2 || page === totalPages - 1) {
                        return <span key={page} className="px-1 text-muted-foreground">...</span>;
                      }
                      return null;
                    })}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    className="h-10 w-10 rounded-xl p-0"
                  >
                    <Icon icon="ph:caret-right-bold" />
                  </Button>
               </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

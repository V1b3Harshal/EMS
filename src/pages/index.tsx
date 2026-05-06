"use client"
import { useSession } from "next-auth/react"
import { motion } from "framer-motion"
import NotificationCard from "@/components/cards/NotificationCard"
import AnnouncementCard from "@/components/cards/AnnouncementCard"
import AttendanceCard from "@/components/cards/AttendanceCard"
import EmployeeAttendanceCard from "@/components/cards/EmployeeAttendanceCard"
import { Icon } from "@iconify/react"
import { cn } from "@/lib/utils"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 20,
    },
  },
}

export default function Dashboard() {
  const { data: session } = useSession()

  if (!session) return null;

  const getTimeGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return "Good Morning"
    if (hour < 18) return "Good Afternoon"
    return "Good Evening"
  }

  return (
    <motion.div 
      className="w-full h-full space-y-10" 
      variants={containerVariants} 
      initial="hidden" 
      animate="visible"
    >
      {/* Hero Welcome Section - Utilizing Full Width */}
      <motion.div variants={itemVariants} className="relative group overflow-hidden rounded-[2.5rem] bg-card p-10 lg:p-16 border border-border shadow-2xl transition-all duration-500 hover:shadow-primary/5">
        <div className="absolute top-0 right-0 -mt-24 -mr-24 h-96 w-96 rounded-full bg-primary/10 blur-[100px] group-hover:bg-primary/20 transition-all duration-700" />
        <div className="absolute bottom-0 left-0 -mb-24 -ml-24 h-96 w-96 rounded-full bg-accent/10 blur-[100px] group-hover:bg-accent/20 transition-all duration-700" />
        
        <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center space-x-3 px-4 py-2 rounded-full bg-primary/10 text-primary border border-primary/20 animate-in slide-in-from-left duration-700">
               <Icon icon="ph:sparkle-fill" className="text-lg animate-pulse" />
               <span className="text-xs font-black uppercase tracking-[0.2em]">{getTimeGreeting()}</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-5xl lg:text-7xl font-black tracking-tighter leading-[0.9]">
                Welcome, <span className="text-primary italic">{session.user.firstName}</span>
              </h1>
              <p className="text-xl text-muted-foreground font-medium max-w-xl leading-relaxed">
                Your enterprise overview is live. You have <span className="text-foreground font-black underline decoration-primary/30 underline-offset-8">4 active projects</span> and 2 system alerts requiring your attention.
              </p>
            </div>
          </div>

          <div className="hidden lg:flex justify-end">
            <div className="grid grid-cols-2 gap-6 w-full max-w-md">
              <div className="bg-muted/30 backdrop-blur-md p-8 rounded-[2rem] border border-border flex flex-col items-center justify-center text-center space-y-2">
                <Icon icon="ph:calendar-bold" className="text-4xl text-primary mb-2" />
                <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Today</span>
                <span className="text-2xl font-black tracking-tighter">{new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</span>
              </div>
              <div className="bg-muted/30 backdrop-blur-md p-8 rounded-[2rem] border border-border flex flex-col items-center justify-center text-center space-y-2">
                <Icon icon="ph:clock-bold" className="text-4xl text-accent mb-2" />
                <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Local Time</span>
                <span className="text-2xl font-black tracking-tighter">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Modern Bento Grid Layout */}
      <div className="grid gap-10 grid-cols-1 lg:grid-cols-12 items-start">
        {/* Primary Content Stream */}
        <div className="lg:col-span-8 space-y-10">
           <motion.div variants={itemVariants} className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <Icon icon="ph:megaphone-simple-bold" className="text-2xl" />
                  </div>
                  <h3 className="text-xl font-black tracking-tight">Announcements</h3>
                </div>
                <button className="text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors">View All</button>
              </div>
              <AnnouncementCard />
           </motion.div>

           <motion.div variants={itemVariants} className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                    <Icon icon="ph:bell-simple-bold" className="text-2xl" />
                  </div>
                  <h3 className="text-xl font-black tracking-tight">Recent Activity</h3>
                </div>
                <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              </div>
              <NotificationCard />
           </motion.div>
        </div>

        {/* Sidebar Insights */}
        <div className="lg:col-span-4 space-y-10">
           <motion.div variants={itemVariants} className="space-y-6 sticky top-10">
              <div className="flex items-center space-x-3 px-2">
                 <div className="h-10 w-10 rounded-xl bg-secondary/50 flex items-center justify-center text-foreground border border-border">
                    <Icon icon="ph:fingerprint-bold" className="text-2xl" />
                 </div>
                 <h3 className="text-xl font-black tracking-tight">Quick Presence</h3>
              </div>
              <div className="rounded-[2.5rem] overflow-hidden border border-border shadow-xl">
                {session.user.role === "EMPLOYEE" ? <EmployeeAttendanceCard /> : <AttendanceCard />}
              </div>

              {/* Status Card */}
              <div className="bg-primary/5 rounded-[2.5rem] p-8 border border-primary/10 space-y-6">
                <h4 className="font-black tracking-tight flex items-center gap-2">
                  <Icon icon="ph:shield-check-bold" className="text-primary text-xl" />
                  System Health
                </h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground font-medium">Database</span>
                    <span className="text-primary font-black">ACTIVE</span>
                  </div>
                  <div className="w-full h-2 bg-primary/10 rounded-full overflow-hidden">
                    <div className="h-full w-[94%] bg-primary" />
                  </div>
                </div>
              </div>
           </motion.div>
        </div>
      </div>
    </motion.div>
  )
}

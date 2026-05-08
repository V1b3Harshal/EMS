// src/pages/manage/users/index.tsx
import { GetServerSideProps } from "next"
import Head from "next/head"
import Link from "next/link"
import { useRouter } from "next/router"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth-config"
import { useSession } from "next-auth/react"
import { useState, useMemo } from "react"
import React from "react"
import { Icon } from "@iconify/react"
import type { User, AuditLog, Attendance } from "@prisma/client"
import { motion, AnimatePresence } from "framer-motion"

type UserWithExtras = User & {
  auditLogs?: AuditLog[]
  attendances?: Attendance[]
}

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

import { FusionInput } from "@/components/forms/fusion/FusionInput"
import { FusionSelect } from "@/components/forms/fusion/FusionSelect"

export default function ManageUsers({ users }: { users: UserWithExtras[] }) {
  const { data: session } = useSession()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [selectedDepartment, setSelectedDepartment] = useState("All")
  const [selectedRole, setSelectedRole] = useState("All")
  const [sortOption, setSortOption] = useState("recentActivity")

  if (!session || (session.user?.role !== "HR" && session.user?.role !== "ADMIN")) return null;

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesName = u.username.toLowerCase().includes(query.toLowerCase()) || `${u.firstName} ${u.lastName}`.toLowerCase().includes(query.toLowerCase())
      const matchesDept = selectedDepartment === "All" || (u.department ?? "N/A") === selectedDepartment
      const matchesRole = selectedRole === "All" || u.role === selectedRole
      return matchesName && matchesDept && matchesRole
    })
  }, [users, query, selectedDepartment, selectedRole])

  const sortedUsers = useMemo(() => {
    const cloned = [...filteredUsers]
    switch (sortOption) {
      case "nameAsc": return cloned.sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`))
      case "nameDesc": return cloned.sort((a, b) => `${b.firstName} ${b.lastName}`.localeCompare(`${a.firstName} ${a.lastName}`))
      default: return cloned;
    }
  }, [filteredUsers, sortOption])

  const departments = useMemo(() => [
    { value: "All", label: "All Divisions" },
    ...Array.from(new Set(users.map(u => u.department ?? "N/A"))).map(d => ({ value: d, label: d }))
  ], [users])
  
  const roles = [
    { value: "All", label: "All Privileges" },
    { value: "ADMIN", label: "Administrator" },
    { value: "HR", label: "Human Resources" },
    { value: "EMPLOYEE", label: "Standard Personnel" }
  ]

  const sorts = [
    { value: "recentActivity", label: "Recent Activity" },
    { value: "nameAsc", label: "Alphabetical (A-Z)" },
    { value: "nameDesc", label: "Alphabetical (Z-A)" }
  ]

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden font-sans">
      <Head>
        <title>HPrime EMS | Personnel Registry</title>
      </Head>

      {/* Ambient Mesh (Subtle for Light Theme) */}
      <div className="absolute inset-0 z-0 opacity-40">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/5 blur-[150px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[150px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-8 lg:px-12 pt-10 pb-20 md:pt-16 md:pb-32 space-y-10 md:space-y-16">
        {/* Header Protocol */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-12">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-4 mb-6">
               <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                  <Icon icon="ph:users-four-bold" className="text-2xl" />
               </div>
               <span className="text-[10px] font-black uppercase tracking-[0.5em] text-primary">Directory</span>
            </div>
            <h1 className="text-3xl md:text-6xl lg:text-8xl font-black tracking-tighter leading-[0.9] text-foreground">
              User <span className="text-muted-foreground/20">Directory</span>
            </h1>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-4 md:gap-6">
             <div className="bg-card/50 backdrop-blur-2xl border border-border p-3 md:p-4 rounded-2xl md:rounded-[2.5rem] flex items-center gap-4 md:gap-6 shadow-sm">
                <div className="px-3 md:px-6">
                   <p className="text-[0.6rem] font-black uppercase tracking-[0.3em] text-muted-foreground">Active Personnel</p>
                   <p className="text-lg md:text-2xl font-black tracking-tighter text-foreground">{users.length} <span className="text-[0.65rem] text-muted-foreground/20 uppercase tracking-widest font-bold">Total</span></p>
                </div>
                <div className="h-10 w-px bg-border" />
                <Link href="/add-New-Employee">
                   <Button className="h-11 md:h-14 px-5 md:px-10 rounded-xl md:rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.6rem] md:text-[0.65rem] transition-all flex items-center gap-3 shadow-lg">
                      <Icon icon="ph:user-plus-bold" className="text-xl" />
                      <span className="hidden sm:inline">Add Employee</span>
                      <span className="sm:hidden">Add</span>
                   </Button>
                </Link>
             </div>
          </motion.div>
        </div>

        {/* Filtering Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
           <FusionInput
             placeholder="Search by name or ID..."
             value={query}
             onChange={(e) => setQuery(e.target.value)}
             containerClassName="sm:col-span-2 md:col-span-1"
             className="h-12 md:h-16 shadow-sm"
           />
           <FusionSelect
             label=""
             value={selectedDepartment}
             onValueChange={setSelectedDepartment}
             options={departments}
           />
           <FusionSelect
             label=""
             value={selectedRole}
             onValueChange={setSelectedRole}
             options={roles}
           />
           <FusionSelect
             label=""
             value={sortOption}
             onValueChange={setSortOption}
             options={sorts}
           />
        </div>

        {/* Personnel Grid */}
        <div className="grid grid-cols-1 gap-6">
           <AnimatePresence mode="popLayout">
              {sortedUsers.map((user, idx) => (
                <motion.div
                  key={user.username}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative"
                >
                    <Card className="relative rounded-[2rem] md:rounded-[3rem] border-border bg-card/50 backdrop-blur-3xl hover:bg-card transition-all duration-500 overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/20">
                       <CardContent className="p-5 md:p-10">
                          <div className="flex flex-col xl:flex-row items-center justify-between gap-6 md:gap-12">
                             <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 flex-1 w-full">
                                <div className="relative">
                                   <div className="h-20 w-20 md:h-24 md:w-24 rounded-2xl md:rounded-[2.5rem] bg-muted border border-border flex items-center justify-center text-2xl md:text-3xl font-black text-muted-foreground/30 group-hover:border-primary/30 group-hover:text-primary transition-all duration-500 overflow-hidden shadow-inner">
                                      {user.profileImageUrl ? (
                                        <img src={user.profileImageUrl} alt="" className="h-full w-full object-cover" />
                                      ) : (
                                        <span>{user.firstName[0]}{user.lastName[0]}</span>
                                      )}
                                   </div>
                                   <div className="absolute -bottom-1 -right-1 h-7 w-7 rounded-lg bg-accent text-accent-foreground border-4 border-background flex items-center justify-center text-[0.5rem] font-black shadow-lg">
                                      <Icon icon="ph:check-bold" />
                                   </div>
                                </div>
 
                                <div className="flex-1 text-center md:text-left">
                                   <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-6 mb-2 md:mb-3">
                                      <h3 className="text-2xl md:text-3xl font-black tracking-tighter text-foreground">{user.firstName} {user.lastName}</h3>
                                      <Badge className="w-fit mx-auto md:mx-0 bg-primary/10 text-primary border-primary/20 rounded-full px-3 py-0.5 md:px-4 md:py-1 text-[0.55rem] md:text-[0.6rem] font-black uppercase tracking-widest shadow-sm">
                                         {user.role}
                                      </Badge>
                                   </div>
                                   <div className="flex flex-wrap justify-center md:justify-start items-center gap-4 md:gap-8 text-[0.55rem] md:text-[0.6rem] font-black text-muted-foreground/40 uppercase tracking-widest">
                                      <div className="flex items-center gap-2">
                                         <Icon icon="ph:fingerprint-bold" className="text-base md:text-lg text-primary/60" />
                                         <span>ID: {user.username}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                         <Icon icon="ph:buildings-bold" className="text-base md:text-lg text-primary/60" />
                                         <span>Dept: {user.department ?? "N/A"}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                         <Icon icon="ph:map-pin-bold" className="text-base md:text-lg text-primary/60" />
                                         <span>Loc: {user.workLocation ?? "Remote"}</span>
                                      </div>
                                   </div>
                                </div>
                             </div>
 
                              <div className="flex flex-col sm:flex-row items-center gap-3 md:gap-4 w-full xl:w-auto">
                                 <Link href={`/manage/users/user/${user.username}`} className="w-full sm:flex-1 xl:flex-none">
                                    <Button className="w-full xl:w-64 h-12 md:h-16 rounded-xl md:rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.6rem] md:text-[0.7rem] transition-all shadow-lg active:scale-95 flex items-center justify-center gap-3">
                                       View Personnel Profile
                                       <Icon icon="ph:arrow-right-bold" className="text-xl" />
                                    </Button>
                                 </Link>
                              </div>
                          </div>
                       </CardContent>
                    </Card>
                </motion.div>
              ))}
           </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerSession(context.req, context.res, authOptions)
  if (!session || (session.user?.role !== "HR" && session.user?.role !== "ADMIN")) {
    return { redirect: { destination: "/unauthorized", permanent: false } }
  }
  const users = await prisma.user.findMany({
    include: {
      auditLogs: { orderBy: { datePerformed: "desc" }, take: 1 },
      attendances: { orderBy: { date: "desc" }, take: 1 },
    },
    orderBy: { dateCreated: "desc" }
  })
  return { props: { users: JSON.parse(JSON.stringify(users)) } }
}

// pages/attendance.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { GetServerSidePropsContext } from 'next'
import { prisma } from '@/lib/prisma'
import Head from 'next/head'
import { MobileAttendanceMarking } from '@/components/Attendance'
import MobileAttendanceDetails from '@/components/AttendanceDetails'
import { Attendance } from '@prisma/client'
import { Icon } from '@iconify/react'
import { getProxyUser } from '@/lib/auth'

interface AttendancePageProps {
  initialAttendanceRecords: Attendance[]
  todayRecord: Attendance | null
  user: {
    firstName: string
    lastName: string
    username: string
  } | null
  geofences: any[]
}

export default function AttendancePage({
  initialAttendanceRecords,
  todayRecord,
  user,
  geofences,
}: AttendancePageProps) {
  const [attendanceUpdates, setAttendanceUpdates] = useState<Attendance[]>(initialAttendanceRecords)
  const ws = useRef<WebSocket | null>(null)

  const handleAttendanceMarked = useCallback(() => {
    // Logic to refresh or handle post-marking
  }, [])

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    ws.current = new WebSocket(`${protocol}://${window.location.host}/api/socket`)

    ws.current.onmessage = (event) => {
      try {
        const attendanceData: Attendance = JSON.parse(event.data)
        setAttendanceUpdates((prevUpdates) => {
          const existingIndex = prevUpdates.findIndex((item) => item.id === attendanceData.id)
          if (existingIndex > -1) {
            const newUpdates = [...prevUpdates]
            newUpdates[existingIndex] = attendanceData
            return newUpdates
          }
          return [attendanceData, ...prevUpdates].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          )
        })
      } catch (error) {
        console.error('Error parsing WebSocket message:', error)
      }
    }

    return () => {
      if (ws.current?.readyState === WebSocket.OPEN) ws.current.close()
    }
  }, [])

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <Head>
        <title>EMS | Attendance</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">My Attendance</h1>
          <p className="text-muted-foreground font-medium">Manage your daily shift presence and review history.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-10">
          {user && (
            <MobileAttendanceMarking
              username={user.username}
              onAttendanceMarked={handleAttendanceMarked}
            />
          )}
          
          <div className="mt-8 bg-muted/20 rounded-[2.5rem] p-8 border border-border space-y-4">
             <div className="flex items-center gap-3">
                <Icon icon="ph:info-bold" className="text-primary text-xl" />
                <h4 className="font-black text-sm uppercase tracking-widest">Shift Guidelines</h4>
             </div>
             <ul className="space-y-2 text-xs font-medium text-muted-foreground leading-relaxed">
               <li>• Shifts start at 9:00 AM. Arrival after 10:00 AM is marked Late.</li>
               <li>• Early checkout before 5:00 PM requires approval.</li>
               <li>• Ensure GPS is enabled for accurate marking.</li>
             </ul>
          </div>
        </div>

        <div className="lg:col-span-8">
          <MobileAttendanceDetails
            attendanceRecords={attendanceUpdates}
            userName={user?.username || ''}
            geofences={geofences}
          />
        </div>
      </div>
    </div>
  )
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const userFromProxy = await getProxyUser(context.req, context.res);
  const username = userFromProxy?.username || '';

  if (!username) {
    // This should theoretically never happen due to proxy.ts protection
    return { redirect: { destination: '/auth/signin', permanent: false } };
  }

  const [attendanceRecords, todayRecord, user, geofences] = await Promise.all([
    prisma.attendance.findMany({
      where: { userUsername: username },
      orderBy: { date: 'desc' },
    }),
    prisma.attendance.findFirst({
      where: {
        userUsername: username,
        date: {
          gte: startOfDay(new Date()),
          lt: endOfDay(new Date()),
        },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.user.findUnique({
      where: { username: username },
      select: { firstName: true, lastName: true, username: true },
    }),
    prisma.geofence.findMany(),
  ])

  return {
    props: {
      initialAttendanceRecords: JSON.parse(JSON.stringify(attendanceRecords)),
      todayRecord: todayRecord ? JSON.parse(JSON.stringify(todayRecord)) : null,
      user: user || null,
      geofences: JSON.parse(JSON.stringify(geofences)),
    },
  }
}

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

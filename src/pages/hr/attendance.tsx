// src/pages/hr/attendance.tsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../api/auth/[...nextauth]";
import { prisma } from "@/lib/prisma";

// shadcn/ui components
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, Clock, Download, Users, MapPin } from "lucide-react";

import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { motion, AnimatePresence } from "framer-motion";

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

const ITEMS_PER_PAGE = 10;
const WORK_END_HOUR = 18;

function setToStartOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function setToEndOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export default function AllAttendancePage({
  initialAttendance,
  users,
}: AllAttendancePageProps) {
  const router = useRouter();
  const [attendanceData, setAttendanceData] =
    useState<AttendanceRecord[]>(initialAttendance);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  const dateError = useMemo(() => {
    if (startDate && endDate && endDate < startDate) {
      return "End date cannot be earlier than start date.";
    }
    return null;
  }, [startDate, endDate]);

  const lastTimestampRef = useRef(
    initialAttendance[0]?.date ?? new Date(0).toISOString()
  );

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(
          `/api/sse-attendance?poll=1&lastTimestamp=${encodeURIComponent(
            lastTimestampRef.current
          )}`,
          { headers: { Accept: "application/json" }, cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.type !== "attendanceUpdate" || !data.payload) return;

        const payloadArray = Array.isArray(data.payload)
          ? data.payload
          : [data.payload];

        const newRecords: AttendanceRecord[] = [];
        for (const raw of payloadArray) {
          if (!raw.userUsername) continue;
          const user = users.find(
            (u) =>
              u.username.toLowerCase() === raw.userUsername.toLowerCase()
          );
          if (!user) continue;

          const rec: AttendanceRecord = {
            id: raw.id,
            date: raw.date,
            checkInTime: raw.checkInTime,
            checkOutTime: raw.checkOutTime,
            checkInLatitude: raw.checkInLatitude,
            checkInLongitude: raw.checkInLongitude,
            checkOutLatitude: raw.checkOutLatitude,
            checkOutLongitude: raw.checkOutLongitude,
            checkInAddress: raw.checkInAddress ?? null,
            checkOutAddress: raw.checkOutAddress ?? null,
            user, // directly use the matched user object
            isNew: true,
          };

          newRecords.push(rec);
          if (new Date(rec.date) > new Date(lastTimestampRef.current)) {
            lastTimestampRef.current = rec.date;
          }
        }

        if (newRecords.length) {
          setAttendanceData((prev) => {
            const existing = new Set(prev.map((r) => r.id));
            return [
              ...newRecords.filter((r) => !existing.has(r.id)),
              ...prev,
            ].sort(
              (a, b) =>
                new Date(b.date).getTime() - new Date(a.date).getTime()
            );
          });
        }
      } catch (err) {
        console.error(err);
      }
    };

    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, [users]);

  const filteredData = useMemo(() => {
    return attendanceData.filter((r) => {
      const d = new Date(r.date);
      const okStart = startDate ? d >= setToStartOfDay(startDate) : true;
      const okEnd = endDate ? d <= setToEndOfDay(endDate) : true;
      const okUser = selectedUser ? r.user.id === selectedUser : true;
      return okStart && okEnd && okUser;
    });
  }, [attendanceData, startDate, endDate, selectedUser]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);
  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredData.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredData, currentPage]);

  const handleExport = () => {
    if (!filteredData.length) {
      return alert("No data to export for the selected filters.");
    }
    const wsData = filteredData.map((r) => ({
      ID: r.id,
      Date: new Date(r.date).toLocaleDateString(),
      "Check-In Time": r.checkInTime
        ? new Date(r.checkInTime).toLocaleTimeString()
        : "N/A",
      "Check-Out Time": r.checkOutTime
        ? new Date(r.checkOutTime).toLocaleTimeString()
        : "N/A",
      "Check-In Location":
        r.checkInLatitude != null && r.checkInLongitude != null
          ? `${r.checkInLatitude},${r.checkInLongitude}`
          : "N/A",
      "Check-Out Location":
        r.checkOutLatitude != null && r.checkOutLongitude != null
          ? `${r.checkOutLatitude},${r.checkOutLongitude}`
          : "N/A",
      "Check-In Address": r.checkInAddress ?? "",
      "Check-Out Address": r.checkOutAddress ?? "",
      User: `${r.user.firstName} ${r.user.lastName}`,
      Role: r.user.role,
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([buf]), "attendance_export.xlsx");
  };

  function getStatusBadge(r: AttendanceRecord) {
    if (!r.checkInTime) return <Badge variant="destructive">Not In</Badge>;
    if (!r.checkOutTime)
      return <Badge variant="destructive">NO CHECK OUT</Badge>;
    if (new Date(r.checkOutTime).getHours() >= WORK_END_HOUR)
      return <Badge variant="destructive">Late</Badge>;
    return <Badge variant="default">Done</Badge>;
  }

  function AddressPopover({ label, lat, lng, address }: {
    label: string;
    lat: number | null;
    lng: number | null;
    address: string | null;
  }) {
    if (lat == null || lng == null) {
      return <span className="text-xs text-gray-500">No {label}</span>;
    }
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className="flex items-center gap-1 text-blue-600 hover:underline text-xs sm:text-sm">
            <MapPin className="w-4 h-4" /> {label}
          </button>
        </PopoverTrigger>
        <PopoverContent className="p-3 w-64 bg-white border rounded-md text-xs sm:text-sm">
          <p className="mb-1">
            <strong>Coords:</strong> {lat.toFixed(6)}, {lng.toFixed(6)}
          </p>
          <p className="mb-2">
            <strong>Address:</strong> {address}
          </p>
          <Link
            href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
            target="_blank"
            className="text-blue-600 underline"
          >
            View on Google Maps
          </Link>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <Card className="border shadow-sm bg-white">
        <CardHeader className="flex flex-col sm:flex-row sm:justify-between gap-4 p-4">
          <CardTitle>Attendance</CardTitle>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-sm">Start</label>
              <ReactDatePicker
                id="startDate"
                selected={startDate}
                onChange={(date) => setStartDate(date)}
                selectsStart
                startDate={startDate}
                endDate={endDate}
                maxDate={new Date()}
                placeholderText="Select start"
                className="border border-gray-300 rounded px-2 py-1"
              />
            </div>
            <div>
              <label className="block text-sm">End</label>
              <ReactDatePicker
                id="endDate"
                selected={endDate}
                onChange={(date) => setEndDate(date)}
                selectsEnd
                startDate={startDate}
                endDate={endDate}
                minDate={startDate || undefined}
                maxDate={new Date()}
                placeholderText="Select end"
                className="border border-gray-300 rounded px-2 py-1"
              />
            </div>
            {dateError && (
              <p className="text-red-500 text-sm">{dateError}</p>
            )}
            <div>
              <label className="block text-sm">Employee</label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="border rounded px-2 py-1"
              >
                <option value="">All</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.firstName} {u.lastName}
                  </option>
                ))}
              </select>
            </div>
            <Button onClick={handleExport} size="sm">
              <Download className="mr-1 h-4 w-4" /> Export
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Separator className="my-4" />
          {filteredData.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
              <AlertCircle className="mx-auto mb-2 h-8 w-8" />
              <p>No attendance data found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="w-full text-sm">
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    {["Date", "Employee", "Status", "Check-In", "Check-Out", "Address/Coords"].map((h) => (
                      <TableHead key={h} className="px-2 py-2">
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {currentItems.map((r) => {
                      const dateStr = new Date(r.date).toLocaleDateString();
                      const inTime = r.checkInTime
                        ? new Date(r.checkInTime).toLocaleTimeString()
                        : "N/A";
                      const outTime = r.checkOutTime
                        ? new Date(r.checkOutTime).toLocaleTimeString()
                        : "N/A";
                      return (
                        <motion.tr
                          key={r.id}
                          initial={r.isNew ? { backgroundColor: "#ffffe0" } : {}}
                          animate={{ backgroundColor: "#fff" }}
                          transition={{ duration: 0.8 }}
                          onAnimationComplete={() => {
                            if (r.isNew) {
                              setAttendanceData((prev) =>
                                prev.map((x) =>
                                  x.id === r.id ? { ...x, isNew: false } : x
                                )
                              );
                            }
                          }}
                          className="hover:bg-gray-50"
                        >
                          <TableCell className="px-2 py-2 font-medium">
                            {dateStr}
                          </TableCell>
                          <TableCell className="px-2 py-2">
                            <Popover>
                              <PopoverTrigger asChild>
                                <button className="flex items-center gap-1 text-blue-600 hover:underline">
                                  <Users className="h-4 w-4" />
                                  {r.user.firstName} {r.user.lastName}
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="w-64 p-3">
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="relative w-14 h-14">
                                    <Image
                                      src={
                                        r.user.profileImageUrl ||
                                        "/default-avatar.png"
                                      }
                                      alt="avatar"
                                      fill
                                      className="rounded-full object-cover"
                                    />
                                  </div>
                                  <div>
                                    <p className="font-semibold">
                                      {r.user.firstName} {r.user.lastName}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {r.user.department ?? "—"} &bull;{" "}
                                      {r.user.position ?? "—"}
                                    </p>
                                  </div>
                                </div>
                                <p>
                                  <strong>Check-In:</strong> {inTime}
                                </p>
                                <p>
                                  <strong>Check-Out:</strong> {outTime}
                                </p>
                                <Button
                                  className="w-full mt-2"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    router.push(
                                      `/manage/users/user/${r.user.username}`
                                    )
                                  }
                                >
                                  View Profile
                                </Button>
                              </PopoverContent>
                            </Popover>
                          </TableCell>
                          <TableCell className="px-2 py-2">
                            {getStatusBadge(r)}
                          </TableCell>
                          <TableCell className="px-2 py-2 flex items-center gap-1">
                            <Clock className="h-4 w-4 text-gray-400" />
                            {inTime}
                          </TableCell>
                          <TableCell className="px-2 py-2 flex items-center gap-1">
                            <Clock className="h-4 w-4 text-gray-400" />
                            {outTime}
                          </TableCell>
                          <TableCell className="px-2 py-2 space-y-1">
                            <AddressPopover
                              label="In"
                              lat={r.checkInLatitude}
                              lng={r.checkInLongitude}
                              address={r.checkInAddress}
                            />
                            <AddressPopover
                              label="Out"
                              lat={r.checkOutLatitude}
                              lng={r.checkOutLongitude}
                              address={r.checkOutAddress}
                            />
                          </TableCell>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex justify-between items-center mt-4">
                  <p className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Server-side fetch & auth guard (no include: { user })
// ----------------------------------------------------------------------------
export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const session = await getServerSession(ctx.req, ctx.res, authOptions);
  if (!session?.user || !["HR", "ADMIN"].includes(session.user.role)) {
    return { redirect: { destination: "/unauthorized", permanent: false } };
  }

  // 1) fetch raw attendances
  const attendanceRecords = await prisma.attendance.findMany({
    orderBy: { date: "desc" },
  });

  // 2) fetch all users
  const userRecords = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      role: true,
      department: true,
      position: true,
      workLocation: true,
      profileImageUrl: true,
    },
  });

  // 3) join in JS, dropping any attendance with no matching user
  const initialAttendance: AttendanceRecord[] = attendanceRecords
    .map((r) => {
      const username = (r as any).userUsername as string | undefined;
      const user = userRecords.find((u) => u.username === username);
      if (!user) return null; // skip broken FK

      return {
        id: r.id,
        date: r.date.toISOString(),
        checkInTime: r.checkInTime?.toISOString() ?? null,
        checkOutTime: r.checkOutTime?.toISOString() ?? null,
        checkInLatitude: (r as any).checkInLatitude,
        checkInLongitude: (r as any).checkInLongitude,
        checkOutLatitude: (r as any).checkOutLatitude,
        checkOutLongitude: (r as any).checkOutLongitude,
        checkInAddress: (r as any).checkInAddress,
        checkOutAddress: (r as any).checkOutAddress,
        user: {
          id: user.id,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          department: user.department,
          position: user.position,
          workLocation: user.workLocation,
          profileImageUrl: user.profileImageUrl,
        },
      } as AttendanceRecord; // cast here
    })
    .filter((x) => x !== null) as AttendanceRecord[]; // simple filter + cast

  return {
    props: {
      initialAttendance,
      users: userRecords,
    },
  };
};

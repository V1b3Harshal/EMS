// src/pages/activity/index.tsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { GetServerSideProps, GetServerSidePropsContext } from "next";
import type { NextApiRequest, NextApiResponse } from "next";
import { Icon } from "@iconify/react";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/router";
import { cn } from "@/lib/utils";

interface AuditLog {
  id: string;
  action: string;
  performedBy: string;
  datePerformed: string;
  details: string;
  targetUsername?: string;
  user?: {
    username: string;
    firstName: string;
    lastName: string;
  };
}

interface ActivityPageProps {
  logs: AuditLog[];
}

const ITEMS_PER_PAGE = 10;

const ActionConfig: Record<string, { icon: string; color: string }> = {
  UPDATE_USER: { icon: "ph:pencil-line-bold", color: "text-blue-500" },
  DELETE_USER: { icon: "ph:trash-bold", color: "text-destructive" },
  CREATE_USER: { icon: "ph:user-plus-bold", color: "text-primary" },
  REVERT_CHANGES: { icon: "ph:arrow-u-up-left-bold", color: "text-orange-500" },
};

export const getServerSideProps: GetServerSideProps<ActivityPageProps> = async (
  context: GetServerSidePropsContext
) => {
  const req = context.req as NextApiRequest;
  const res = context.res as NextApiResponse;

  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.user || session.user.role !== "ADMIN") {
    return {
      redirect: { destination: "/unauthorized", permanent: false },
    };
  }

  const logs = await prisma.auditLog.findMany({
    orderBy: { datePerformed: "desc" },
    include: {
      user: {
        select: { username: true, firstName: true, lastName: true },
      },
    },
  });

  return {
    props: {
      logs: JSON.parse(JSON.stringify(logs)),
    },
  };
};

const ActivityPage: React.FC<ActivityPageProps> = ({ logs }) => {
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return logs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [logs, currentPage]);

  const totalPages = Math.ceil(logs.length / ITEMS_PER_PAGE);

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">System Activity</h1>
          <p className="text-muted-foreground font-medium">Monitor all administrative actions and system changes.</p>
        </div>
        <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-xl border border-border">
          <Badge variant="outline" className="px-3 py-1 font-bold">{logs.length} Total Events</Badge>
        </div>
      </div>

      <Card className="border-none shadow-none bg-transparent">
        <div className="space-y-4">
          {logs.length === 0 ? (
            <div className="text-center py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border">
              <Icon icon="ph:clock-countdown-bold" className="mx-auto text-6xl text-muted-foreground/20 mb-4" />
              <p className="text-muted-foreground font-bold">No activity logs recorded yet.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {paginatedLogs.map((log) => {
                const isExpanded = expandedId === log.id;
                const config = ActionConfig[log.action] || { icon: "ph:activity-bold", color: "text-muted-foreground" };
                
                return (
                  <div 
                    key={log.id} 
                    className={cn(
                      "group rounded-[2rem] border transition-all duration-300",
                      isExpanded 
                        ? "bg-card border-primary/20 shadow-xl shadow-primary/5" 
                        : "bg-card/40 border-border hover:border-primary/30 hover:bg-card/60"
                    )}
                  >
                    <div 
                      className="p-6 cursor-pointer flex items-center justify-between gap-4"
                      onClick={() => toggleExpand(log.id)}
                    >
                      <div className="flex items-center gap-5">
                        <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center text-2xl transition-all", 
                          isExpanded ? "bg-primary text-primary-foreground" : "bg-muted text-foreground group-hover:bg-primary/10 group-hover:text-primary")}>
                          <Icon icon={config.icon} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={cn("text-[0.65rem] font-black uppercase tracking-widest", config.color)}>{log.action}</span>
                            <span className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                            <span className="text-xs font-bold text-muted-foreground">{format(new Date(log.datePerformed), "MMM d, h:mm a")}</span>
                          </div>
                          <h3 className="font-black text-lg tracking-tight">
                            {log.performedBy} <span className="text-muted-foreground font-medium lowercase">modified</span> {log.user?.username || "system"}
                          </h3>
                        </div>
                      </div>
                      <Icon icon="ph:caret-down-bold" className={cn("text-xl transition-transform duration-300", isExpanded && "rotate-180")} />
                    </div>

                    {isExpanded && (
                      <div className="px-6 pb-6 animate-in slide-in-from-top-2 duration-300">
                        <div className="pt-4 border-t border-border space-y-4">
                           <div className="bg-muted/30 rounded-2xl p-6 overflow-x-auto">
                              <pre className="text-xs font-mono text-foreground/80 whitespace-pre-wrap leading-relaxed">
                                {JSON.stringify(JSON.parse(log.details), null, 2)}
                              </pre>
                           </div>
                           {log.user?.username && (
                             <Link 
                               href={`/manage/users`} 
                               className="inline-flex items-center gap-2 text-sm font-black text-primary hover:underline underline-offset-4"
                             >
                               <Icon icon="ph:arrow-right-bold" />
                               View Target User Directory
                             </Link>
                           )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-card/40 backdrop-blur-md p-4 rounded-2xl border border-border">
          <Button
            variant="ghost"
            className="font-black text-xs uppercase tracking-widest"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => prev - 1)}
          >
            <Icon icon="ph:arrow-left-bold" className="mr-2" />
            Previous
          </Button>
          <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">
            Page {currentPage} / {totalPages}
          </span>
          <Button
            variant="ghost"
            className="font-black text-xs uppercase tracking-widest"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => prev + 1)}
          >
            Next
            <Icon icon="ph:arrow-right-bold" className="ml-2" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default ActivityPage;

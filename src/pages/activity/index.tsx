// src/pages/activity/index.tsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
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
import { Input } from "@/components/ui/input";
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

const ActionConfig: Record<string, { icon: string; color: string; category: string }> = {
  UPDATE_USER: { icon: "ph:user-circle-gear-bold", color: "text-blue-500", category: "Registry Update" },
  UPDATE_PROFILE: { icon: "ph:user-focus-bold", color: "text-blue-500", category: "Changing Info" },
  EXPORT_PROFILE: { icon: "ph:file-arrow-down-bold", color: "text-amber-500", category: "Data Export" },
  DELETE_USER: { icon: "ph:user-minus-bold", color: "text-destructive", category: "Personnel Removal" },
  CREATE_USER: { icon: "ph:user-plus-bold", color: "text-emerald-500", category: "Adding New Info" },
  UPLOAD_DOCUMENT: { icon: "ph:file-arrow-up-bold", color: "text-primary", category: "File Upload" },
  DELETE_DOCUMENT: { icon: "ph:file-x-bold", color: "text-destructive", category: "Deleting File" },
  REVERT_CHANGES: { icon: "ph:arrow-u-up-left-bold", color: "text-orange-500", category: "System Revert" },
};

const LogDetailsViewer: React.FC<{ details: string }> = ({ details }) => {
  const renderValue = (val: any) => {
    if (val === null || val === undefined || val === "") return <span className="text-muted-foreground/30 italic text-[10px]">empty</span>;
    if (typeof val === "boolean") return val ? "Yes" : "No";
    return String(val);
  };

  const formatKey = (key: string) => {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  };

  try {
    const data = JSON.parse(details);
    let hasRenderedSomething = false;

    // Helper to render nested object diffs (old vs new)
    const renderNestedDiff = (obj: any, path: string = ""): React.ReactNode => {
      // If it's a standard field diff { old, new }
      if (obj && typeof obj === 'object' && 'old' in obj && 'new' in obj) {
        const oldVal = obj.old;
        const newVal = obj.new;

        // If both are objects (like Address update)
        if (typeof oldVal === 'object' && typeof newVal === 'object' && oldVal !== null && newVal !== null) {
          const allKeys = Array.from(new Set([...Object.keys(oldVal), ...Object.keys(newVal)]))
            .filter(k => k !== 'id' && k !== 'userUsername' && k !== 'userId' && k !== '__v');
          
          const changes = allKeys.filter(k => JSON.stringify(oldVal[k]) !== JSON.stringify(newVal[k]));
          
          if (changes.length === 0) return null;
          hasRenderedSomething = true;

          return (
            <div key={path} className="space-y-4">
              <div className="flex items-center gap-2 mb-2 px-1">
                 <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                 <h5 className="text-[0.65rem] font-black uppercase tracking-widest text-foreground/70">{formatKey(path)}</h5>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {changes.map(k => (
                  <div key={k} className="p-3 rounded-2xl bg-card border border-border/50 shadow-sm hover:border-primary/20 transition-colors">
                    <p className="text-[0.6rem] font-black uppercase text-muted-foreground mb-2">{formatKey(k)}</p>
                    <div className="flex items-center gap-3">
                       <span className="text-xs text-muted-foreground/40 line-through truncate max-w-[80px]">{renderValue(oldVal[k])}</span>
                       <Icon icon="ph:arrow-right-bold" className="text-primary text-[0.6rem] shrink-0" />
                       <span className="text-xs font-bold text-emerald-500 truncate">{renderValue(newVal[k])}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        // Standard single value diff
        hasRenderedSomething = true;
        return (
          <div key={path} className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border/50 shadow-sm hover:border-primary/20 transition-colors">
            <span className="text-[0.65rem] font-black uppercase text-muted-foreground">{formatKey(path)}</span>
            <div className="flex items-center gap-4">
               <span className="text-xs text-muted-foreground/40 line-through">{renderValue(oldVal)}</span>
               <Icon icon="ph:arrow-right-bold" className="text-primary text-xs" />
               <span className="text-xs font-bold text-emerald-500">{renderValue(newVal)}</span>
            </div>
          </div>
        );
      }

      // If it's a deletion or creation (only old or only new)
      if (obj && typeof obj === 'object' && ('deleted' in obj || 'created' in obj)) {
         hasRenderedSomething = true;
         const type = 'deleted' in obj ? 'Purged' : 'Generated';
         const color = 'deleted' in obj ? 'text-destructive' : 'text-emerald-500';
         return (
            <div key={path} className="p-6 rounded-3xl bg-muted/20 border-2 border-dashed border-border flex flex-col items-center gap-3">
               <Icon icon={'deleted' in obj ? "ph:trash-bold" : "ph:sparkle-bold"} className={cn("text-3xl", color)} />
               <p className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Record {type}</p>
               <p className="text-xs font-bold">{obj.deleted || obj.created || 'Resource operation completed.'}</p>
            </div>
         );
      }

      // If it's a regular object with sub-diffs
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        return (
          <div className="space-y-8" key={path}>
            {Object.entries(obj).map(([key, value]) => renderNestedDiff(value, key))}
          </div>
        );
      }

      // If it's an array
      if (Array.isArray(obj)) {
        hasRenderedSomething = true;
        return (
          <div key={path} className="space-y-4">
            <div className="flex items-center gap-2 mb-2 px-1">
               <div className="h-1.5 w-1.5 rounded-full bg-orange-500" />
               <h5 className="text-[0.65rem] font-black uppercase tracking-widest text-foreground/70">{formatKey(path)} List</h5>
            </div>
            <div className="bg-card p-5 rounded-3xl border border-border shadow-sm">
               <div className="flex items-center gap-3 text-xs font-bold text-primary mb-4">
                  <Icon icon="ph:info-bold" className="text-lg" />
                  List items updated ({obj.length} records)
               </div>
               <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                  {obj.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-muted/30 text-[10px] font-mono text-muted-foreground flex items-center justify-between">
                       <span>{JSON.stringify(item).slice(0, 50)}...</span>
                       <Badge variant="outline" className="text-[8px] h-4">Item {idx + 1}</Badge>
                    </div>
                  ))}
               </div>
            </div>
          </div>
        );
      }

      // If it's a flat object (like the Document upload metadata the user showed)
      if (obj && typeof obj === 'object' && !Array.isArray(obj) && !('old' in obj) && !('new' in obj)) {
        const entries = Object.entries(obj).filter(([k]) => k !== 'id' && k !== 'userUsername' && k !== 'userId' && k !== '__v');
        
        // If it has actual content
        if (entries.length > 0) {
          hasRenderedSomething = true;
          return (
            <div key={path} className="space-y-4">
              <div className="flex items-center gap-2 mb-2 px-1">
                 <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                 <h5 className="text-[0.65rem] font-black uppercase tracking-widest text-foreground/70">{formatKey(path || 'Record Details')}</h5>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {entries.map(([k, v]) => (
                  <div key={k} className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm flex flex-col gap-1">
                    <span className="text-[0.6rem] font-black uppercase text-muted-foreground">{formatKey(k)}</span>
                    <span className="text-xs font-bold text-foreground">
                       {k.toLowerCase().includes('filename') ? (
                         <span className="flex items-center gap-2 text-primary">
                            <Icon 
                              icon={
                                String(v).toLowerCase().endsWith('.pdf') ? "ph:file-pdf-bold" :
                                String(v).toLowerCase().match(/\.(jpg|jpeg|png|webp|gif)$/) ? "ph:file-image-bold" :
                                "ph:file-bold"
                              } 
                              className="text-lg" 
                            />
                            {renderValue(v)}
                         </span>
                       ) : renderValue(v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        }
      }

      return null;
    };

    const renderedContent = renderNestedDiff(data);

    if (!hasRenderedSomething) {
      return (
        <div className="space-y-6">
           <div className="p-6 rounded-3xl bg-muted/10 border border-border flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20">
                 <Icon icon="ph:info-bold" className="text-2xl" />
              </div>
              <div>
                 <p className="text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground mb-1">System Record</p>
                 <p className="text-xs font-bold">This entry contains internal metadata or background system logs.</p>
              </div>
           </div>
           
           <div className="space-y-3">
              <h4 className="text-[0.6rem] font-black uppercase tracking-[0.3em] text-muted-foreground/50 px-2">Raw Snapshot</h4>
              <div className="bg-muted/30 rounded-3xl p-6 border border-border/50 shadow-inner overflow-hidden">
                 <pre className="text-[10px] md:text-xs font-mono text-muted-foreground/80 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto custom-scrollbar">
                   {JSON.stringify(data, null, 2)}
                 </pre>
              </div>
           </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {renderedContent}
      </div>
    );
  } catch (e) {
    return (
      <div className="bg-muted/30 rounded-3xl p-6 border border-border/50 shadow-inner overflow-hidden">
        <p className="text-xs text-muted-foreground italic whitespace-pre-wrap">{details}</p>
      </div>
    );
  }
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
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredLogs = useMemo(() => {
    if (!searchQuery) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter(log => 
      log.action.toLowerCase().includes(q) ||
      log.performedBy.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.user?.username?.toLowerCase().includes(q) ||
      log.user?.firstName?.toLowerCase().includes(q) ||
      log.user?.lastName?.toLowerCase().includes(q)
    );
  }, [logs, searchQuery]);

  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredLogs, currentPage]);

  const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE);

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  return (
    <div className="space-y-10 md:space-y-16 animate-in fade-in duration-700 pb-20 md:pb-32">
      {/* Header Protocol */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
           <div className="flex items-center gap-4 mb-6">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                 <Icon icon="ph:list-magnifying-glass-bold" className="text-2xl" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.5em] text-primary">System Audit</span>
           </div>
           <h1 className="text-4xl md:text-6xl lg:text-8xl font-black tracking-tighter leading-[0.9] text-foreground">
             Activity <span className="text-muted-foreground/20">Logs</span>
           </h1>
           <p className="text-muted-foreground font-black uppercase tracking-[0.2em] text-[0.6rem] md:text-[0.7rem] mt-6">
             Reviewing {logs.length} administrative actions across the enterprise
           </p>
        </motion.div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full xl:w-auto">
           <div className="relative flex-1 sm:w-80 group">
              <Icon icon="ph:magnifying-glass-bold" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors text-lg" />
              <Input 
                placeholder="Search logs by user, action..." 
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="h-14 pl-12 rounded-2xl bg-muted/20 border-border focus:bg-card transition-all"
              />
           </div>
           <div className="flex items-center gap-4 bg-card border border-border p-2 rounded-2xl shadow-xl h-14">
              <div className="px-4 flex flex-col items-center border-r border-border">
                 <span className="text-[0.5rem] font-black uppercase text-muted-foreground">Total</span>
                 <span className="text-sm font-black tracking-tighter">{logs.length}</span>
              </div>
              <div className="px-4 flex flex-col items-center">
                 <span className="text-[0.5rem] font-black uppercase text-muted-foreground">Filtered</span>
                 <span className="text-sm font-black tracking-tighter text-primary">{filteredLogs.length}</span>
              </div>
           </div>
        </div>
      </div>

      <div className="grid gap-6">
        {filteredLogs.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-32 bg-muted/10 rounded-[3rem] border-2 border-dashed border-border"
          >
            <Icon icon="ph:ghost-bold" className="text-7xl text-muted-foreground/20 mb-6" />
            <p className="text-sm font-black uppercase tracking-[0.3em] text-muted-foreground/40">No matching records found</p>
            {searchQuery && (
              <Button variant="link" onClick={() => setSearchQuery("")} className="mt-4 text-xs font-black uppercase tracking-widest text-primary">Clear Search</Button>
            )}
          </motion.div>
        ) : (
          <div className="grid gap-4 md:gap-6">
            {paginatedLogs.map((log, idx) => {
              const isExpanded = expandedId === log.id;
              const config = ActionConfig[log.action] || { icon: "ph:activity-bold", color: "text-muted-foreground" };
              
              return (
                <motion.div 
                  key={log.id} 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={cn(
                    "group rounded-[2rem] md:rounded-[2.5rem] border transition-all duration-500 overflow-hidden",
                    isExpanded 
                      ? "bg-card border-primary/20 shadow-2xl ring-1 ring-primary/10" 
                      : "bg-card/40 border-border hover:border-primary/30 hover:bg-card/60"
                  )}
                >
                  <div 
                    className="p-6 md:p-8 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6"
                    onClick={() => toggleExpand(log.id)}
                  >
                    <div className="flex items-center gap-5 md:gap-8">
                      <div className={cn("h-14 w-14 md:h-20 md:w-20 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center text-2xl md:text-3xl transition-all duration-500", 
                        isExpanded ? "bg-primary text-primary-foreground shadow-xl shadow-primary/20" : "bg-muted text-foreground group-hover:bg-primary/10 group-hover:text-primary")}>
                        <Icon icon={config.icon} />
                      </div>
                      <div>
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          <Badge variant="outline" className={cn("px-2 py-0.5 rounded-lg font-black text-[0.6rem] uppercase tracking-widest border-transparent bg-muted/40", config.color)}>
                            {config.category}
                          </Badge>
                          <span className="text-[0.65rem] font-black text-muted-foreground/40 uppercase tracking-widest">·</span>
                          <span className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                             <Icon icon="ph:clock-bold" className="text-sm" />
                             {format(new Date(log.datePerformed), "MMM d, yyyy · h:mm a")}
                          </span>
                        </div>
                        <h3 className="font-black text-lg md:text-2xl tracking-tighter leading-tight">
                          <span className="text-primary">{log.performedBy}</span> <span className="text-muted-foreground/40 font-medium">processed</span> {log.user?.firstName ? `${log.user.firstName} ${log.user.lastName}` : (log.targetUsername || "System")}
                        </h3>
                        <p className="text-[0.65rem] md:text-xs font-black text-muted-foreground/60 uppercase tracking-[0.2em] mt-1 flex items-center gap-2">
                           <Icon icon="ph:fingerprint-bold" className="text-sm" />
                           ID: {log.id.slice(0, 8)}...
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between md:justify-end gap-4">
                       <div className="md:hidden h-[1px] flex-1 bg-border/50" />
                       <Button variant="secondary" className={cn("h-12 w-12 rounded-2xl p-0 transition-all duration-500", isExpanded && "rotate-180 bg-primary text-primary-foreground")}>
                          <Icon icon="ph:caret-down-bold" className="text-xl" />
                       </Button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                      >
                        <div className="px-6 md:px-8 pb-8 md:pb-10">
                          <div className="pt-8 border-t border-border grid lg:grid-cols-2 gap-8">
                             <div className="space-y-4">
                                <h4 className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2">
                                   <Icon icon="ph:info-bold" className="text-lg" />
                                   Change Details
                                </h4>
                                <LogDetailsViewer details={log.details} />
                             </div>

                             <div className="space-y-6">
                                <h4 className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2">
                                   <Icon icon="ph:link-bold" className="text-lg" />
                                   Reference
                                </h4>
                                <div className="grid gap-4">
                                   <div className="p-5 rounded-[1.5rem] bg-card border border-border shadow-sm flex items-center justify-between group/link hover:border-primary/30 transition-all">
                                      <div className="flex items-center gap-4">
                                         <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
                                            <Icon icon="ph:user-focus-bold" className="text-xl" />
                                         </div>
                                         <div>
                                            <p className="text-[0.6rem] font-black uppercase text-muted-foreground">Target Subject</p>
                                            <p className="font-bold text-sm">{log.user?.username || "System Resource"}</p>
                                         </div>
                                      </div>
                                      {log.user?.username && (
                                        <Link href={`/manage/users/user/${log.user.username}`}>
                                           <Button variant="ghost" size="sm" className="rounded-lg group-hover/link:text-primary transition-colors flex items-center gap-2">
                                              <span className="text-[0.6rem] font-black uppercase tracking-widest hidden md:inline">Profile</span>
                                              <Icon icon="ph:arrow-square-out-bold" className="text-lg" />
                                           </Button>
                                        </Link>
                                      )}
                                   </div>

                                   <div className="p-5 rounded-[1.5rem] bg-card border border-border shadow-sm flex items-center justify-between group/link hover:border-primary/30 transition-all">
                                      <div className="flex items-center gap-4">
                                         <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                            <Icon icon="ph:shield-check-bold" className="text-xl" />
                                         </div>
                                         <div>
                                            <p className="text-[0.6rem] font-black uppercase text-muted-foreground">Action Executor</p>
                                            <p className="font-bold text-sm text-primary">{log.performedBy}</p>
                                         </div>
                                      </div>
                                      <Badge variant="outline" className="rounded-lg text-[0.5rem] font-black uppercase tracking-[0.2em] bg-primary/5 text-primary border-primary/20">Authorized</Badge>
                                   </div>
                                </div>
                             </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination Protocol */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-card/40 backdrop-blur-xl p-6 md:p-8 rounded-[2.5rem] border border-border shadow-2xl">
          <Button
            variant="ghost"
            className="h-12 md:h-14 px-6 md:px-8 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary/10 hover:text-primary transition-all gap-2"
            disabled={currentPage === 1}
            onClick={() => { setCurrentPage(prev => prev - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            <Icon icon="ph:arrow-left-bold" />
            Previous
          </Button>
          
          <div className="hidden md:flex items-center gap-3">
             {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => (
               <button
                 key={i}
                 onClick={() => setCurrentPage(i + 1)}
                 className={cn(
                   "h-10 w-10 rounded-xl font-black text-xs transition-all",
                   currentPage === i + 1 ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "text-muted-foreground hover:bg-muted"
                 )}
               >
                 {i + 1}
               </button>
             ))}
          </div>

          <Button
            variant="ghost"
            className="h-12 md:h-14 px-6 md:px-8 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary/10 hover:text-primary transition-all gap-2"
            disabled={currentPage === totalPages}
            onClick={() => { setCurrentPage(prev => prev + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            Next
            <Icon icon="ph:arrow-right-bold" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default ActivityPage;

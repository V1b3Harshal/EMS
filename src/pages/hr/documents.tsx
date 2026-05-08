// src/pages/hr/documents.tsx
import { useState } from "react";
import { GetServerSideProps } from "next";
import { getProxyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Head from "next/head";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import type { MediaArtifact } from "@prisma/client";

type HrDocument = MediaArtifact & {
  submittedBy: string;
  submitterFullName: string;
  department: string;
  position: string;
  dateSubmitted: string;
  profileImageUrl?: string | null;
};

type Props = {
  hrDocuments: HrDocument[];
};

export default function HrDocuments({ hrDocuments }: Props) {
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleAction = async (id: string, action: "approve" | "reject" | "delete") => {
    setProcessingId(id);
    try {
      const endpoint = `/api/hr/documents/${action}?id=${id}`;
      const body = action === "reject" ? JSON.stringify({ reason: rejectionReason }) : undefined;
      const res = await fetch(endpoint, { 
        method: action === "delete" ? "DELETE" : "POST",
        body,
        headers: body ? { "Content-Type": "application/json" } : {}
      });
      if (res.ok) window.location.reload();
    } catch (error) {
      console.error(error);
    } finally {
      setProcessingId(null);
      if (action === "reject") setSelectedDocId(null);
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <Head>
        <title>EMS | Personnel Documents</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl md:text-5xl lg:text-7xl font-black tracking-tighter leading-[0.9]">Document <span className="text-muted-foreground/30">Review</span></h1>
          <p className="text-muted-foreground font-black uppercase tracking-[0.2em] text-[0.6rem] md:text-[0.7rem] mt-3">Verify and manage employee personnel records</p>
        </motion.div>
        <div className="flex items-center gap-4 px-5 md:px-6 py-3 md:py-4 rounded-2xl md:rounded-[2rem] bg-card border border-border shadow-xl">
           <div className="flex flex-col items-center">
              <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Pending</span>
              <span className="text-xl md:text-2xl font-black text-amber-500 leading-none">{hrDocuments.filter(d => d.status === "Pending").length}</span>
           </div>
           <div className="h-8 w-[1px] bg-border mx-2 md:mx-4" />
           <div className="flex flex-col items-center">
              <span className="text-[0.6rem] font-black uppercase text-muted-foreground mb-1">Approved</span>
              <span className="text-xl md:text-2xl font-black text-emerald-500 leading-none">{hrDocuments.filter(d => d.status === "Approved").length}</span>
           </div>
        </div>
      </div>

      <Card className="rounded-[2rem] md:rounded-[3rem] border-border bg-card shadow-2xl overflow-hidden">
        <CardHeader className="p-6 md:p-10 border-b border-border bg-muted/5">
           <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black tracking-tight">Recent Submissions</CardTitle>
                <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest mt-1">Employee documents waiting for review</p>
              </div>
              <Badge variant="outline" className="rounded-xl font-black text-[0.6rem] uppercase tracking-widest px-3 py-1">Real-time Feed</Badge>
           </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="pl-6 md:pl-10 py-6 text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Submitter</TableHead>
                  <TableHead className="py-6 text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Document</TableHead>
                  <TableHead className="py-6 text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground text-center">Status</TableHead>
                  <TableHead className="py-6 text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Submission</TableHead>
                  <TableHead className="pr-6 md:pr-10 py-6 text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hrDocuments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-24 text-center">
                       <Icon icon="ph:shield-slash-bold" className="text-7xl text-muted-foreground/20 mx-auto mb-4" />
                       <p className="text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">No pending documents</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {hrDocuments.map((doc, i) => (
                      <motion.tr 
                        key={doc.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="border-border hover:bg-primary/5 transition-colors group"
                      >
                        <TableCell className="pl-6 md:pl-10 py-6">
                           <div className="flex items-center gap-4">
                              <div className="relative h-11 w-11 shrink-0 flex items-center justify-center bg-muted rounded-2xl ring-2 ring-border group-hover:ring-primary/20 transition-all overflow-hidden">
                                 {doc.profileImageUrl ? (
                                    <Image src={doc.profileImageUrl} alt="User" fill className="object-cover" />
                                 ) : (
                                    <Icon icon="ph:user-bold" className="text-xl text-primary/40" />
                                 )}
                              </div>
                              <div>
                                 <p className="font-black text-sm tracking-tight leading-none mb-1">{doc.submitterFullName}</p>
                                 <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">{doc.department}</p>
                              </div>
                           </div>
                        </TableCell>
                        <TableCell>
                           <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-xl bg-muted/50 flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-all">
                                 <Icon icon="ph:file-pdf-bold" className="text-xl" />
                              </div>
                              <div className="space-y-0.5">
                                 <p className="font-black text-xs tracking-tight truncate max-w-[150px]">{doc.filename}</p>
                                 <p className="text-[0.5rem] font-black text-muted-foreground uppercase tracking-widest">ID: {doc.id.slice(-8)}</p>
                              </div>
                           </div>
                        </TableCell>
                        <TableCell className="text-center">
                           <Badge className={cn(
                             "rounded-xl font-black text-[0.6rem] uppercase tracking-widest px-4 py-1.5 border-none shadow-lg",
                             doc.status === "Approved" ? "bg-emerald-500 text-white shadow-emerald-500/20" :
                             doc.status === "Rejected" ? "bg-destructive text-white shadow-destructive/20" :
                             "bg-amber-500 text-white shadow-amber-500/20"
                           )}>
                              {doc.status}
                           </Badge>
                        </TableCell>
                        <TableCell>
                           <div className="space-y-0.5">
                              <p className="text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest">Captured</p>
                              <p className="text-[0.7rem] font-black tracking-tighter">{new Date(doc.dateSubmitted).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                           </div>
                        </TableCell>
                        <TableCell className="pr-6 md:pr-10 text-right">
                           <div className="flex items-center justify-end gap-2">
                              <Button variant="secondary" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary hover:text-white transition-all">
                                 <Icon icon="ph:eye-bold" className="text-xl" />
                              </Button>
                              
                              {doc.status === "Pending" && (
                                <>
                                  <Button 
                                    onClick={() => handleAction(doc.id, "approve")}
                                    disabled={!!processingId}
                                    className="h-10 px-4 rounded-xl font-black text-[0.6rem] uppercase tracking-widest bg-emerald-500 hover:bg-emerald-600 text-white border-none shadow-lg shadow-emerald-500/20"
                                  >
                                    Approve
                                  </Button>
                                  
                                  <Popover>
                                     <PopoverTrigger asChild>
                                        <Button 
                                          variant="destructive"
                                          className="h-10 px-4 rounded-xl font-black text-[0.6rem] uppercase tracking-widest shadow-lg shadow-destructive/20"
                                        >
                                          Reject
                                        </Button>
                                     </PopoverTrigger>
                                     <PopoverContent align="end" className="w-80 p-6 rounded-[2rem] bg-card border-border shadow-2xl">
                                        <div className="space-y-4">
                                           <div className="flex items-center gap-2 text-destructive">
                                              <Icon icon="ph:warning-circle-fill" className="text-xl" />
                                              <span className="text-[0.7rem] font-black uppercase tracking-widest">Rejection Reason</span>
                                           </div>
                                           <Textarea 
                                            placeholder="Provide reason for rejection..." 
                                            value={rejectionReason}
                                            onChange={(e) => setRejectionReason(e.target.value)}
                                            className="min-h-[100px] rounded-2xl bg-muted/20 border-border"
                                           />
                                           <Button 
                                            onClick={() => handleAction(doc.id, "reject")}
                                            className="w-full h-12 rounded-xl bg-destructive hover:bg-destructive/90 text-white font-black text-[0.6rem] uppercase tracking-widest"
                                           >
                                              Confirm Rejection
                                           </Button>
                                        </div>
                                     </PopoverContent>
                                  </Popover>
                                </>
                              )}
                              
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => handleAction(doc.id, "delete")}
                                className="h-10 w-10 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                              >
                                 <Icon icon="ph:trash-bold" className="text-xl" />
                              </Button>
                           </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const userFromProxy = await getProxyUser(context.req, context.res);
  if (!userFromProxy || userFromProxy.role !== "HR") return { redirect: { destination: "/unauthorized", permanent: false } };

  const hrDocumentsRaw = await prisma.mediaArtifact.findMany({
    where: { 
      NOT: { category: 'photo' }
    },
    include: { user: true },
    orderBy: { dateCreated: "desc" },
  });

  const documents: HrDocument[] = hrDocumentsRaw.map((doc) => ({
    ...doc,
    submittedBy: doc.user?.username || "Unknown",
    submitterFullName: doc.user ? `${doc.user.firstName} ${doc.user.lastName}` : "Unknown User",
    department: doc.user?.department || "N/A",
    position: doc.user?.position || "N/A",
    dateSubmitted: doc.dateCreated.toISOString(),
    status: (doc.status as any) || "Pending",
    rejectionReason: (doc as any).rejectionReason || undefined,
    profileImageUrl: doc.user?.profileImageUrl || null,
  }));

  return { props: { hrDocuments: JSON.parse(JSON.stringify(documents)) } };
};

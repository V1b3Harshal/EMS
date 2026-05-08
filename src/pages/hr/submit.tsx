// src/pages/hr/submit.tsx

import { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { useSession } from "next-auth/react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Document {
  id: string;
  filename: string;
  dateSubmitted: string;
  status: string;
  rejectionReason?: string;
}

const sanitizeFilename = (name: string): string => {
  return name.replace(/[^a-zA-Z0-9-_ ]/g, "").trim();
};

export default function SubmitDocument() {
  const { data: session } = useSession();
  const [file, setFile] = useState<File | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [customFilename, setCustomFilename] = useState<string>("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    if (selectedFile) {
      const allowedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
      if (!allowedTypes.includes(selectedFile.type)) {
        setError("Invalid format. Use PDF, DOC, or DOCX.");
        return;
      }
      if (selectedFile.size > 15 * 1024 * 1024) {
        setError("Limit exceeded. Max 15MB allowed.");
        return;
      }
      setFile(selectedFile);
      setCustomFilename(selectedFile.name.replace(/\.[^/.]+$/, ""));
      setError(null);
    }
  };

  const fetchDocuments = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/hr/documents?submittedBy=${session.user.username}&page=${page}`);
      const data = await res.json();
      setDocuments(data.documents || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError("Sync failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [session, page]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setError("No file selected.");
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    const fileExtension = file.name.split(".").pop();
    const finalFile = new File([file], `${sanitizeFilename(customFilename)}.${fileExtension}`, { type: file.type });
    
    const formData = new FormData();
    formData.append("file", finalFile);
    formData.append("submittedBy", session?.user?.username || "");
    
    try {
      const res = await fetch("/api/hr/documents", { method: "POST", body: formData });
      if (!res.ok) throw new Error();
      setSuccess("Submission received for verification.");
      setFile(null);
      await fetchDocuments();
    } catch (err) {
      setError("Transmission error. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <Head>
        <title>EMS | Identity Documents</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl md:text-5xl lg:text-7xl font-black tracking-tighter leading-[0.9]">Personnel <span className="text-muted-foreground/30">Documents</span></h1>
          <p className="text-muted-foreground font-black uppercase tracking-[0.2em] text-[0.6rem] md:text-[0.7rem] mt-3">Submit identity and background records for review</p>
        </motion.div>
        <div className="flex items-center gap-4 px-6 py-3 rounded-2xl bg-primary/5 border border-primary/20">
           <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <Icon icon="ph:shield-check-bold" className="text-2xl" />
           </div>
           <div>
              <p className="text-[0.65rem] font-black uppercase text-primary tracking-widest">Compliance Status</p>
              <p className="text-sm font-bold">In Review</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Upload Portal */}
        <Card className="xl:col-span-4 rounded-[2rem] md:rounded-[3rem] border-border bg-card shadow-2xl overflow-hidden sticky top-8">
           <CardHeader className="p-6 md:p-10 pb-4 md:pb-6 text-center">
              <div className="mx-auto h-20 w-20 rounded-[2.5rem] bg-muted/50 border-2 border-dashed border-border flex items-center justify-center text-muted-foreground mb-6 group-hover:border-primary/50 transition-all">
                 <Icon icon="ph:cloud-arrow-up-bold" className="text-4xl" />
              </div>
              <CardTitle className="text-xl md:text-2xl font-black tracking-tighter">Upload Document</CardTitle>
              <CardDescription className="text-xs font-bold uppercase tracking-widest mt-2">Support PDF, DOCX (Max 15MB)</CardDescription>
           </CardHeader>
           <CardContent className="p-6 md:p-10 pt-0">
              <form onSubmit={handleSubmit} className="space-y-6">
                 <div className="relative group">
                    <input type="file" accept=".pdf,.doc,.docx" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                    <div className={cn(
                      "p-10 rounded-[2rem] border-2 border-dashed flex flex-col items-center justify-center text-center transition-all duration-300",
                      file ? "bg-primary/5 border-primary/40" : "bg-muted/10 border-border group-hover:border-primary/30 group-hover:bg-muted/20"
                    )}>
                       <Icon icon={file ? "ph:file-pdf-fill" : "ph:plus-bold"} className={cn("text-4xl mb-4", file ? "text-primary" : "text-muted-foreground")} />
                       <p className="text-xs font-black uppercase tracking-widest truncate max-w-[200px]">{file ? file.name : "Select Document"}</p>
                    </div>
                 </div>

                 {file && (
                   <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                      <div className="space-y-2">
                         <label className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground pl-2">Descriptive Name</label>
                         <Input 
                          value={customFilename}
                          onChange={(e) => setCustomFilename(e.target.value)}
                          className="h-14 rounded-2xl bg-muted/20 border-border"
                         />
                      </div>
                      <Button disabled={loading} className="w-full h-16 rounded-[1.5rem] font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20">
                         {loading ? <Icon icon="ph:spinner-gap-bold" className="animate-spin text-xl" /> : "Transmit to HR"}
                      </Button>
                   </motion.div>
                 )}

                 <AnimatePresence>
                    {(error || success) && (
                      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={cn(
                        "p-6 rounded-3xl border font-bold text-[0.7rem] uppercase tracking-widest flex items-center gap-3",
                        error ? "bg-destructive/10 border-destructive/20 text-destructive" : "bg-primary/10 border-primary/20 text-primary"
                      )}>
                        <Icon icon={error ? "ph:warning-circle-bold" : "ph:check-circle-bold"} className="text-2xl" />
                        <span>{error || success}</span>
                      </motion.div>
                    )}
                 </AnimatePresence>
              </form>
           </CardContent>
        </Card>

        {/* Audit Trail */}
        <Card className="xl:col-span-8 rounded-[2rem] md:rounded-[3rem] border-border bg-card shadow-2xl overflow-hidden">
           <CardHeader className="p-10 border-b border-border bg-muted/5 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black tracking-tight">Submission History</CardTitle>
                <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest mt-1">Live tracking of your credentials</p>
              </div>
              <Button variant="ghost" size="icon" onClick={fetchDocuments} className="rounded-xl hover:bg-primary/10 text-primary">
                 <Icon icon="ph:arrows-clockwise-bold" className={cn("text-2xl", loading && "animate-spin")} />
              </Button>
           </CardHeader>
           <CardContent className="p-0">
              <Table>
                 <TableHeader className="bg-muted/10">
                    <TableRow className="border-border hover:bg-transparent">
                       <TableHead className="pl-10 py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Document Identity</TableHead>
                       <TableHead className="py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground text-center">Status</TableHead>
                       <TableHead className="py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Timeline</TableHead>
                       <TableHead className="pr-10 py-6 text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground text-right">Actions</TableHead>
                    </TableRow>
                 </TableHeader>
                 <TableBody>
                    {documents.length === 0 ? (
                      <TableRow>
                         <TableCell colSpan={4} className="py-20 text-center">
                            <Icon icon="ph:file-dashed-bold" className="text-6xl text-muted-foreground/20 mx-auto mb-4" />
                            <p className="text-sm font-black uppercase tracking-widest text-muted-foreground">No records detected</p>
                         </TableCell>
                      </TableRow>
                    ) : documents.map((doc, i) => (
                      <TableRow key={doc.id} className="border-border hover:bg-primary/5 transition-colors group">
                         <TableCell className="pl-10 py-6">
                            <div className="flex items-center gap-4">
                               <div className="h-11 w-11 rounded-xl bg-muted/30 flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-all">
                                  <Icon icon="ph:file-pdf-bold" className="text-2xl" />
                               </div>
                               <div>
                                  <p className="font-black text-sm tracking-tight">{doc.filename}</p>
                                  <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">ID: {doc.id.slice(-8)}</p>
                               </div>
                            </div>
                         </TableCell>
                         <TableCell className="text-center">
                            <Badge className={cn(
                              "rounded-xl font-black text-[0.6rem] uppercase tracking-widest px-4 py-1.5 border-none shadow-lg shadow-opacity-10",
                              doc.status === "approved" ? "bg-emerald-500 text-white shadow-emerald-500/20" :
                              doc.status === "rejected" ? "bg-destructive text-white shadow-destructive/20" :
                              "bg-amber-500 text-white shadow-amber-500/20"
                            )}>
                               {doc.status}
                            </Badge>
                         </TableCell>
                         <TableCell>
                            <div className="space-y-1">
                               <span className="block text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest">Logged On</span>
                               <span className="block text-xs font-black tracking-tighter">{new Date(doc.dateSubmitted).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                         </TableCell>
                         <TableCell className="pr-10 text-right">
                            <div className="flex items-center justify-end gap-2">
                               {doc.rejectionReason && (
                                 <Badge variant="destructive" className="rounded-xl text-[0.55rem] font-black uppercase">Rejected: {doc.rejectionReason}</Badge>
                               )}
                               <Button variant="secondary" className="h-9 rounded-xl text-[0.6rem] font-black uppercase tracking-widest">View</Button>
                            </div>
                         </TableCell>
                      </TableRow>
                    ))}
                 </TableBody>
              </Table>
              
              {totalPages > 1 && (
                <div className="p-8 flex items-center justify-between border-t border-border">
                   <p className="text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground">Page {page} / {totalPages}</p>
                   <div className="flex items-center gap-2">
                      <Button variant="ghost" className="rounded-xl h-9 px-4 font-black text-[0.6rem] uppercase tracking-widest" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
                      <Button variant="ghost" className="rounded-xl h-9 px-4 font-black text-[0.6rem] uppercase tracking-widest" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
                   </div>
                </div>
              )}
           </CardContent>
        </Card>
      </div>
    </div>
  );
}

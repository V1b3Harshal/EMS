// src/pages/help/ticket/[id].tsx
import Head from "next/head";
import axios from "axios";
import { useState, FormEvent, useRef } from "react";
import { useSession } from "next-auth/react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";
import { Ticket, Prisma, Message } from "@prisma/client";
import BackButton from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";
import { sileo } from "sileo";
import { prisma } from "@/lib/prisma";
import { Icon } from "@iconify/react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const messageWithUser = Prisma.validator<Prisma.MessageDefaultArgs>()({
  include: { user: true },
});

type MessageWithUser = Prisma.MessageGetPayload<typeof messageWithUser>;

type Props = {
  ticket: Ticket | null;
  messages: MessageWithUser[];
};

export default function UserTicket({ ticket: initialTicket, messages }: Props) {
  const { data: session } = useSession();
  const [ticket, setTicket] = useState<Ticket | null>(initialTicket);
  const [message, setMessage] = useState<string>("");
  const [commentList, setCommentList] = useState<MessageWithUser[]>(messages);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  
  const [attachedFile, setAttachedFile] = useState<{ url: string; name: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = session?.user?.role === "HR" || session?.user?.role === "ADMIN";

  if (!ticket) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6 text-center">
        <div>
          <h1 className="text-3xl font-black text-foreground mb-4">Ticket Protocol Not Found</h1>
          <BackButton className="mt-4" />
        </div>
      </div>
    );
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const { data } = await axios.post("/api/upload", formData);
      setAttachedFile({ url: data.url, name: data.filename });
      sileo.success({ title: "Artifact Attached", description: `${data.filename} has been synchronized.` });
    } catch (err) {
      sileo.error({ title: "Upload Failed", description: "Could not transmit file artifact." });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (message.trim() === "" && !attachedFile) {
      sileo.error({ title: "Empty Payload", description: "Please provide either a message or an artifact." });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await axios.post("/api/tickets/newMessage", {
        message: message || "Attachment shared.",
        username: session?.user?.username,
        ticketId: ticket.id,
        fileUrl: attachedFile?.url,
        fileName: attachedFile?.name,
      });

      setCommentList([...commentList, response.data]);
      setMessage("");
      setAttachedFile(null);
      sileo.success({ title: "Dispatch Success", description: "Your artifacts have been transmitted." });
    } catch (error: any) {
      sileo.error({ title: "Dispatch Failure", description: "Failed to transmit message." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    const newStatus = ticket.status === "Resolved" ? "Unresolved" : "Resolved";
    setIsUpdatingStatus(true);
    try {
      const response = await axios.post("/api/tickets/updateStatus", {
        ticketId: ticket.id,
        newStatus,
      });
      setTicket(response.data);
      sileo.success({ title: "Protocol Updated", description: `Status set to: ${response.data.status}` });
    } catch (error: any) {
      sileo.error({ title: "Sync Failure", description: "Failed to update protocol status." });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <Head>
        <title>Ticket #{ticket.id.slice(-8)} | EMS</title>
      </Head>
      
      <main className="max-w-4xl mx-auto px-6 pt-10 space-y-8">
        <BackButton />

        {/* TICKET HERO */}
        <div className="rounded-[2.5rem] bg-card border border-border shadow-2xl p-8 md:p-10 relative overflow-hidden">
           <div className="absolute top-0 right-0 h-40 w-40 bg-primary/5 rounded-full -mr-20 -mt-20 blur-3xl" />
           <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="space-y-3">
                 <div className="flex items-center gap-3">
                    <p className="text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground opacity-60">ID: {ticket.id.slice(-8)}</p>
                    <Badge className={cn(
                      "rounded-lg px-3 py-1 text-[0.55rem] font-black uppercase tracking-widest border-none",
                      ticket.status === "Resolved" ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
                    )}>
                       {ticket.status}
                    </Badge>
                 </div>
                 <h1 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">{ticket.subject}</h1>
                 <p className="text-sm font-bold text-muted-foreground">Logged on {new Date(ticket.dateCreated).toLocaleString()}</p>
              </div>

              <div className="flex flex-wrap gap-3 w-full md:w-auto">
                 {isAdmin && ticket.subject.toLowerCase().includes("profile update") && (
                    <Button
                      onClick={() => window.open(`/manage/users/user/${ticket.userUsername}`, '_blank')}
                      className="h-12 px-6 rounded-xl bg-emerald-500 text-white font-black uppercase tracking-widest text-[0.6rem] shadow-xl shadow-emerald-500/20"
                    >
                       <Icon icon="ph:user-circle-gear-bold" className="mr-2 text-lg" />
                       Perform Update
                    </Button>
                 )}
                 {isAdmin && (
                    <Button
                      onClick={handleToggleStatus}
                      disabled={isUpdatingStatus}
                      variant="outline"
                      className="h-12 px-6 rounded-xl border-border bg-card font-black uppercase tracking-widest text-[0.6rem]"
                    >
                       {isUpdatingStatus ? <Icon icon="ph:spinner-gap-bold" className="animate-spin text-lg" /> : (
                         <Icon icon={ticket.status === "Resolved" ? "ph:clock-bold" : "ph:check-circle-bold"} className="text-lg" />
                       )}
                    </Button>
                 )}
              </div>
           </div>
        </div>

        {/* CHAT INTERFACE */}
        <div className="space-y-6">
           <AnimatePresence initial={false}>
              {commentList.map((msg, idx) => {
                const isMe = msg.userUsername === session?.user?.username;
                return (
                  <motion.div 
                    key={msg.id} 
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={cn("flex flex-col max-w-[85%] md:max-w-[70%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}
                  >
                    <div className="flex items-center gap-2 mb-2 px-2">
                       <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">
                          {isMe ? "You" : `${msg.user.firstName} ${msg.user.lastName}`}
                       </span>
                       <span className="text-[0.5rem] font-bold text-muted-foreground/40">{new Date(msg.dateCreated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    
                    <div className={cn(
                      "p-5 md:p-6 rounded-[2rem] shadow-xl",
                      isMe ? "bg-primary text-white rounded-tr-none" : "bg-card border border-border rounded-tl-none"
                    )}>
                       <p className="text-sm md:text-base font-medium leading-relaxed">{msg.text}</p>
                       
                       {msg.fileUrl && (
                          <div className={cn(
                            "mt-4 p-4 rounded-2xl border flex items-center gap-4 group cursor-pointer transition-all",
                            isMe ? "bg-white/10 border-white/20 hover:bg-white/20" : "bg-muted/50 border-border hover:bg-muted"
                          )} onClick={() => window.open(msg.fileUrl!, '_blank')}>
                             <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center text-xl shrink-0", isMe ? "bg-white/20" : "bg-primary/10 text-primary")}>
                                <Icon icon={msg.fileName?.match(/\.(jpg|jpeg|png|gif)$/i) ? "ph:image-bold" : "ph:file-pdf-bold"} />
                             </div>
                             <div className="flex-1 truncate">
                                <p className="text-[0.6rem] font-black uppercase tracking-widest opacity-60 mb-1">Attachment</p>
                                <p className="text-xs font-black truncate max-w-[150px] md:max-w-none">{msg.fileName}</p>
                             </div>
                             <Icon icon="ph:arrow-square-out-bold" className="opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                       )}
                    </div>
                  </motion.div>
                );
              })}
           </AnimatePresence>
        </div>

        {/* INPUT AREA */}
        <div className="sticky bottom-8 z-50">
           <form onSubmit={handleSubmit} className="relative bg-card/80 backdrop-blur-xl border border-border p-3 rounded-[2.5rem] shadow-2xl">
              <div className="flex items-end gap-3">
                 <div className="flex-1 relative">
                    <Textarea 
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type a message or attach an artifact..."
                      className="min-h-[60px] max-h-[200px] border-none bg-transparent focus-visible:ring-0 text-sm py-4 pl-4 pr-12 resize-none"
                    />
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                    <Button 
                      type="button" 
                      variant="ghost" 
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute right-2 bottom-2 h-10 w-10 rounded-xl hover:bg-muted"
                    >
                       {isUploading ? <Icon icon="ph:spinner-gap-bold" className="animate-spin text-xl" /> : <Icon icon="ph:paperclip-bold" className="text-xl" />}
                    </Button>
                 </div>
                 <Button disabled={isSubmitting || isUploading} className="h-14 w-14 rounded-full bg-primary text-white shadow-xl shadow-primary/20 shrink-0 group">
                    <Icon icon="ph:paper-plane-right-fill" className="text-xl group-hover:rotate-12 transition-transform" />
                 </Button>
              </div>

              <AnimatePresence>
                 {attachedFile && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="mt-3 p-3 bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-between">
                       <div className="flex items-center gap-3">
                          <Icon icon="ph:file-bold" className="text-primary text-xl" />
                          <span className="text-[0.65rem] font-black uppercase tracking-widest text-primary truncate max-w-[200px]">{attachedFile.name}</span>
                       </div>
                       <Button variant="ghost" size="icon" onClick={() => setAttachedFile(null)} className="h-8 w-8 rounded-lg text-primary hover:bg-primary/20">
                          <Icon icon="ph:x-bold" />
                       </Button>
                    </motion.div>
                 )}
              </AnimatePresence>
           </form>
        </div>
      </main>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerSession(context.req, context.res, authOptions);
  if (!session) return { redirect: { destination: "/login", permanent: false } };

  try {
    const ticketId = context.params?.id as string;
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return { notFound: true };

    const messages = await prisma.message.findMany({
      where: { ticketId },
      include: { user: { select: { firstName: true, lastName: true, username: true } } },
      orderBy: { dateCreated: "asc" },
    });

    return { props: { ticket: JSON.parse(JSON.stringify(ticket)), messages: JSON.parse(JSON.stringify(messages)) } };
  } catch (error) {
    return { props: { ticket: null, messages: [] } };
  }
};

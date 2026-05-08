// src/pages/settings/index.tsx
import Head from "next/head";
import Image from "next/image";
import { signOut, getSession } from "next-auth/react";
import { User, Qualification, Experience, ResidentialAddress, PermanentAddress, EmergencyContact, Ticket } from "@prisma/client";
import { useRouter } from "next/router";
import { GetServerSidePropsContext } from "next";
import { prisma } from "@/lib/prisma";
import { Icon } from "@iconify/react";
import { useState, useRef } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { sileo } from "sileo";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

type FullUser = User & {
  qualifications: Qualification[];
  experiences: Experience[];
  residentialAddress: ResidentialAddress | null;
  permanentAddress: PermanentAddress | null;
  emergencyContacts: EmergencyContact[];
};

type Props = {
  user: FullUser;
  pendingRequests: Ticket[];
};

const SectionHeader = ({ icon, title, subtitle }: { icon: string; title: string; subtitle: string }) => (
  <div className="flex items-center gap-4 mb-6 md:mb-8">
    <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-primary/10 flex items-center justify-center text-xl md:text-2xl text-primary border border-primary/20">
      <Icon icon={icon} />
    </div>
    <div>
      <h3 className="text-lg md:text-xl font-black tracking-tighter text-foreground leading-none mb-1">{title}</h3>
      <p className="text-[0.55rem] md:text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest">{subtitle}</p>
    </div>
  </div>
);

const InfoCard = ({ icon, label, value, colorClass = "text-primary" }: { icon: string; label: string; value: string; colorClass?: string }) => (
  <div className="group relative p-5 md:p-6 rounded-2xl md:rounded-[2.5rem] bg-card border border-border/50 hover:border-primary/30 transition-all duration-500 shadow-sm hover:shadow-xl hover:shadow-primary/5">
    <div className="flex items-start gap-4 md:gap-5">
      <div className={cn("h-10 w-10 md:h-14 md:w-14 rounded-xl md:rounded-2xl flex items-center justify-center text-xl md:text-2xl transition-all duration-500 group-hover:scale-110 bg-muted/50", colorClass)}>
        <Icon icon={icon} />
      </div>
      <div className="flex-1 space-y-1">
        <p className="text-[0.55rem] md:text-[0.6rem] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60">{label}</p>
        <p className="text-xs md:text-sm font-black tracking-tight text-foreground/80 leading-relaxed break-words">{value || "Not Disclosed"}</p>
      </div>
    </div>
  </div>
);

export default function Settings({ user, pendingRequests }: Props) {
  const router = useRouter();
  const [profileImage] = useState(user.avatarImageUrl || user.profileImageUrl || "");
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestType, setRequestType] = useState<string>("General Info");
  const [requestDetails, setRequestDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [attachedFile, setAttachedFile] = useState<{ url: string; name: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSignOut = async () => {
    const data = await signOut({ redirect: false, callbackUrl: "/" });
    router.push(data.url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const { data } = await axios.post("/api/upload", formData);
      setAttachedFile({ url: data.url, name: data.filename });
      sileo.success({ title: "File Attached", description: `${data.filename} ready for submission.` });
    } catch (err) {
      sileo.error({ title: "Upload Failed", description: "Could not upload the attachment." });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!requestDetails.trim() && !attachedFile) {
      sileo.error({ title: "Info Required", description: "Please provide details or attach a file for your request." });
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post("/api/tickets/create", {
        subject: `Profile Update: ${requestType}`,
        description: requestDetails || `Request for ${requestType} update.`,
        fileUrl: attachedFile?.url,
        fileName: attachedFile?.name,
      });
      
      sileo.success({ 
        title: "Request Sent", 
        description: "HR has been notified. We'll update your profile soon." 
      });
      setIsRequestModalOpen(false);
      setRequestDetails("");
      setAttachedFile(null);
      router.replace(router.asPath);
    } catch (error) {
      sileo.error({ title: "Error", description: "Could not send request. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatAddress = (addr: any) => {
    if (!addr) return "No Address Registered";
    return [addr.flat, addr.street, addr.city, addr.state, addr.pin].filter(Boolean).join(", ");
  };

  const calculateDuration = (start: string | Date, end?: string | Date | null) => {
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const diff = e.getTime() - s.getTime();
    const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
    const months = Math.floor((diff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24 * 30));
    
    if (years === 0) return `${months} mo`;
    return `${years} yr ${months} mo`;
  };

  const openRequest = (type: string) => {
    setRequestType(type);
    setIsRequestModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <Head>
        <title>Personnel Profile | HPrime EMS</title>
      </Head>

      <main className="max-w-7xl mx-auto px-4 md:px-8 lg:px-12 pt-4 md:pt-8 space-y-8 md:space-y-12">
        
        {/* PREMIUM HERO PROFILE */}
        <section className="relative rounded-3xl md:rounded-[4rem] overflow-hidden bg-card border border-border shadow-2xl">
           <div className="absolute inset-0 h-32 md:h-48 bg-gradient-to-r from-primary via-primary/80 to-accent opacity-10" />
           <div className="absolute inset-0 h-32 md:h-48 bg-[url('/grid.svg')] opacity-5" />
           
           <div className="relative pt-16 md:pt-24 px-6 md:px-10 pb-8 md:pb-10 flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-10 text-center md:text-left">
              <div className="relative group/avatar shrink-0">
                 <div className="h-32 w-32 md:h-48 md:w-48 rounded-[2rem] md:rounded-[3.5rem] border-[4px] md:border-[8px] border-background overflow-hidden shadow-2xl bg-muted flex items-center justify-center relative">
                    {profileImage ? (
                       <Image 
                         src={profileImage} 
                         alt="Profile" 
                         fill 
                         className="object-cover" 
                         priority 
                         sizes="(max-width: 768px) 128px, (max-width: 1200px) 192px, 192px"
                       />
                    ) : (
                       <Icon icon="ph:user-bold" className="text-4xl md:text-7xl text-muted-foreground/20" />
                    )}
                 </div>
                 <button 
                   onClick={() => openRequest("Profile Photo")}
                   className="absolute -bottom-1 -right-1 md:-bottom-2 md:-right-2 h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-primary text-white flex items-center justify-center cursor-pointer shadow-2xl hover:scale-110 transition-all border-[3px] md:border-4 border-background group/btn"
                 >
                    <Icon icon="ph:lock-key-bold" className="text-lg md:text-xl group-hover/btn:hidden" />
                    <Icon icon="ph:pencil-simple-bold" className="text-lg md:text-xl hidden group-hover/btn:block" />
                 </button>
              </div>

              <div className="flex-1 pb-2 space-y-4 w-full">
                 <div className="space-y-1">
                    <div className="flex flex-col md:flex-row items-center gap-2 md:gap-3">
                       <h1 className="text-2xl md:text-5xl font-black tracking-tighter text-foreground leading-none">{user.firstName} {user.lastName}</h1>
                       <Badge variant="outline" className="px-3 md:px-4 py-1 rounded-lg md:rounded-xl border-primary/20 bg-primary/5 text-primary text-[0.55rem] md:text-[0.6rem] font-black uppercase tracking-widest shrink-0">
                          {user.role}
                       </Badge>
                    </div>
                    <p className="text-sm md:text-lg font-medium text-muted-foreground tracking-tight flex items-center justify-center md:justify-start gap-2">
                       <Icon icon="ph:briefcase-bold" className="text-primary shrink-0" />
                       <span className="truncate max-w-[250px] md:max-w-none">{user.position || "Staff Personnel"} • {user.department || "General Registry"}</span>
                    </p>
                 </div>

                 <div className="flex flex-wrap justify-center md:justify-start gap-4 md:gap-6 pt-1 md:pt-2">
                    <div className="flex items-center gap-2 text-muted-foreground text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] opacity-60">
                       <Icon icon="ph:identification-card-bold" />
                       <span>ID: {user.username}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-[0.2em] opacity-60">
                       <Icon icon="ph:calendar-check-bold" />
                       <span>Joined {new Date(user.dateCreated).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
                    </div>
                 </div>
              </div>

              <div className="flex gap-2 md:gap-3 pb-2 md:pb-4 w-full md:w-auto">
                 <Button onClick={() => openRequest("General Info")} className="flex-1 md:flex-none h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl text-[0.6rem] md:text-[0.7rem] font-black uppercase tracking-widest bg-primary text-white shadow-xl shadow-primary/20 hover:scale-105 transition-all">
                    <Icon icon="ph:pencil-circle-bold" className="mr-2 md:mr-3 text-lg" />
                    Update Profile
                 </Button>
                 <Button onClick={handleSignOut} variant="outline" className="h-12 w-12 md:h-14 md:w-14 rounded-xl md:rounded-2xl border-border bg-card text-muted-foreground hover:text-destructive transition-all shadow-sm shrink-0">
                    <Icon icon="ph:sign-out-bold" className="text-lg md:text-xl" />
                 </Button>
              </div>
           </div>
        </section>

        {/* PENDING REQUESTS TRACKER */}
        {pendingRequests.length > 0 && (
           <section className="animate-in fade-in slide-in-from-top-4 duration-700">
              <SectionHeader icon="ph:git-pull-request-bold" title="Open Requests" subtitle="Tracking your recent update submissions" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {pendingRequests.map((req) => (
                    <div key={req.id} className="p-5 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-between group hover:bg-primary/10 transition-colors">
                       <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                             <Icon icon="ph:clock-bold" className="text-xl" />
                          </div>
                          <div>
                             <p className="text-xs font-black tracking-tight">{req.subject}</p>
                             <p className="text-[0.6rem] font-bold text-muted-foreground uppercase tracking-widest">{new Date(req.dateCreated).toLocaleDateString()}</p>
                          </div>
                       </div>
                       <Badge variant="outline" className="rounded-lg bg-white/50 border-primary/20 text-[0.55rem] font-black uppercase tracking-widest">
                          {req.status}
                       </Badge>
                    </div>
                 ))}
              </div>
           </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
           {/* LEFT COLUMN: PRIMARY REGISTRY INFO */}
           <div className="lg:col-span-8 space-y-10 md:space-y-16">
              
              {/* CORE DATA */}
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                 <SectionHeader icon="ph:user-circle-gear-bold" title="Identity Matrix" subtitle="Primary personnel information" />
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                    <InfoCard icon="ph:envelope-simple-bold" label="Email" value={user.email} colorClass="text-blue-500" />
                    <InfoCard icon="ph:phone-bold" label="Mobile" value={user.phoneNumber || ""} colorClass="text-emerald-500" />
                    <InfoCard icon="ph:gender-intersex-bold" label="Gender" value={user.gender || ""} colorClass="text-purple-500" />
                    <InfoCard icon="ph:drop-bold" label="Blood" value={user.bloodGroup || ""} colorClass="text-rose-500" />
                 </div>
              </div>

              {/* LOCATIONS */}
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
                 <SectionHeader icon="ph:map-trifold-bold" title="Locations" subtitle="Residential artifacts" />
                 <div className="grid grid-cols-1 gap-4 md:gap-6">
                    <InfoCard icon="ph:house-line-bold" label="Residential" value={formatAddress(user.residentialAddress)} colorClass="text-sky-500" />
                    <InfoCard icon="ph:map-pin-line-bold" label="Permanent" value={formatAddress(user.permanentAddress)} colorClass="text-indigo-500" />
                 </div>
              </div>

              {/* EMERGENCY CONTACTS */}
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
                 <SectionHeader icon="ph:first-aid-bold" title="Emergency Contacts" subtitle="Verified safety protocols" />
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                    {user.emergencyContacts.length > 0 ? (
                       user.emergencyContacts.map((contact, idx) => (
                          <div key={idx} className="p-5 md:p-6 rounded-2xl md:rounded-[2.5rem] bg-card border border-border/50 space-y-4">
                             <div className="flex items-center gap-3">
                                <div className="h-8 w-8 md:h-10 md:w-10 rounded-lg md:rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                                   <Icon icon="ph:heart-bold" />
                                </div>
                                <span className="text-[0.55rem] md:text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">{contact.relationship || "Contact"}</span>
                             </div>
                             <div>
                                <p className="text-sm font-black tracking-tight">{contact.name}</p>
                                <p className="text-xs font-bold text-muted-foreground">{contact.phoneNumber}</p>
                             </div>
                          </div>
                       ))
                    ) : (
                       <p className="text-[0.6rem] font-bold text-muted-foreground opacity-50 italic px-4">No records found.</p>
                    )}
                 </div>
              </div>
           </div>

           {/* RIGHT COLUMN: PROFESSIONAL SUMMARY */}
           <div className="lg:col-span-4 space-y-10 md:space-y-16">
              
              <div className="animate-in fade-in slide-in-from-right-4 duration-700">
                 <SectionHeader icon="ph:medal-bold" title="Standing" subtitle="Career artifacts" />
                 <div className="space-y-6">
                    
                    {/* QUALIFICATIONS SUMMARY */}
                    <Card className="rounded-2xl md:rounded-[3rem] border-border bg-card shadow-lg overflow-hidden">
                       <CardContent className="p-6 md:p-8 space-y-6">
                          <p className="text-[0.55rem] md:text-[0.6rem] font-black text-primary uppercase tracking-[0.25em]">Education</p>
                          <div className="space-y-4">
                             {user.qualifications.slice(0, 2).map((q, i) => (
                                <div key={i} className="flex gap-3 md:gap-4">
                                   <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                                   <div>
                                      <p className="text-[0.65rem] md:text-[0.7rem] font-black tracking-tight">{q.level}</p>
                                      <p className="text-[0.55rem] md:text-[0.6rem] text-muted-foreground font-bold">{q.institution} • {q.endDate ? new Date(q.endDate).getFullYear() : 'N/A'}</p>
                                   </div>
                                </div>
                             ))}
                             {user.qualifications.length === 0 && <p className="text-[0.6rem] font-bold text-muted-foreground opacity-50 italic">No records found.</p>}
                          </div>
                       </CardContent>
                    </Card>

                    {/* EXPERIENCE SUMMARY */}
                    <Card className="rounded-2xl md:rounded-[3rem] border-border bg-card shadow-lg overflow-hidden">
                       <CardContent className="p-6 md:p-8 space-y-6">
                          <p className="text-[0.55rem] md:text-[0.6rem] font-black text-emerald-500 uppercase tracking-[0.25em]">Work History</p>
                          <div className="space-y-4">
                             {user.experiences.slice(0, 2).map((e, i) => (
                                <div key={i} className="flex gap-3 md:gap-4">
                                   <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                                   <div>
                                      <p className="text-[0.65rem] md:text-[0.7rem] font-black tracking-tight">{e.jobTitle}</p>
                                      <p className="text-[0.55rem] md:text-[0.6rem] text-muted-foreground font-bold">{e.company} • {calculateDuration(e.startDate, e.endDate)}</p>
                                   </div>
                                </div>
                             ))}
                             {user.experiences.length === 0 && <p className="text-[0.6rem] font-bold text-muted-foreground opacity-50 italic">No records found.</p>}
                          </div>
                       </CardContent>
                    </Card>

                    {/* ID CARD CALL TO ACTION */}
                    <div className="p-6 md:p-8 rounded-2xl md:rounded-[3rem] bg-primary text-primary-foreground space-y-6 shadow-2xl shadow-primary/20 relative overflow-hidden group">
                       <Icon icon="ph:identification-card-bold" className="absolute -right-6 md:-right-8 -bottom-6 md:-bottom-8 text-[8rem] md:text-[12rem] opacity-10 group-hover:scale-110 transition-transform duration-700" />
                       <div className="relative z-10 space-y-4">
                          <h4 className="text-lg md:text-xl font-black tracking-tighter">Profile Sync</h4>
                          <p className="text-[0.55rem] md:text-[0.6rem] font-bold text-primary-foreground/70 uppercase tracking-widest leading-relaxed">
                             All changes require HR verification to maintain registry integrity.
                          </p>
                          <Button onClick={() => openRequest("Full Identity Sync")} className="w-full h-11 md:h-12 rounded-xl md:rounded-2xl bg-white text-primary font-black uppercase tracking-widest text-[0.55rem] md:text-[0.6rem] hover:bg-white/90 transition-all">
                             Refine My Data
                          </Button>
                       </div>
                    </div>

                 </div>
              </div>

           </div>
        </div>
      </main>

      {/* REQUEST UPDATE MODAL */}
      <Dialog open={isRequestModalOpen} onOpenChange={setIsRequestModalOpen}>
        <DialogContent className="rounded-[2.5rem] border-border bg-card shadow-2xl p-8 md:p-12 max-w-2xl">
           <DialogHeader className="space-y-4 text-center">
              <div className="h-20 w-20 rounded-[2rem] bg-primary/10 flex items-center justify-center text-primary border border-primary/20 mx-auto mb-2">
                 <Icon icon="ph:pencil-circle-bold" className="text-4xl" />
              </div>
              <DialogTitle className="text-3xl font-black tracking-tighter">Update My Profile</DialogTitle>
              <DialogDescription className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                 Ask HR to update your information.
              </DialogDescription>
           </DialogHeader>

           <div className="space-y-8 mt-8">
              <div className="space-y-4">
                 <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">What do you want to change?</Label>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {[
                      { id: "General Info", label: "My Info" },
                      { id: "Profile Photo", label: "Photo" },
                      { id: "Security", label: "Security" },
                      { id: "Address", label: "Address" },
                      { id: "Education", label: "Education" },
                      { id: "Work History", label: "Experience" }
                    ].map((item) => (
                       <button 
                         key={item.id} 
                         onClick={() => setRequestType(item.id)}
                         className={cn(
                           "h-12 rounded-xl border text-[0.6rem] font-black uppercase tracking-widest transition-all",
                           requestType === item.id ? "bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105" : "bg-muted/10 border-border text-muted-foreground hover:bg-muted/20"
                         )}
                       >
                          {item.label}
                       </button>
                    ))}
                 </div>
              </div>

              <div className="space-y-4">
                 <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Details</Label>
                 <Textarea 
                   value={requestDetails}
                   onChange={(e) => setRequestDetails(e.target.value)}
                   placeholder="Tell us what you want to change..."
                   className="min-h-[150px] rounded-2xl bg-muted/5 border-border p-6 text-sm resize-none focus-visible:ring-primary"
                 />
                 
                 <div className="pt-2">
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full h-14 rounded-2xl border-dashed border-primary/30 bg-primary/5 flex items-center justify-center gap-3 group hover:border-primary transition-all"
                    >
                       {isUploading ? <Icon icon="ph:spinner-gap-bold" className="animate-spin text-xl" /> : (
                         <>
                           <Icon icon="ph:upload-simple-bold" className="text-xl text-primary" />
                           <span className="text-[0.6rem] font-black uppercase tracking-widest text-primary">
                             {attachedFile ? attachedFile.name : "Attach Document / Photo"}
                           </span>
                         </>
                       )}
                    </Button>
                 </div>

                 <p className="text-[0.55rem] font-bold text-muted-foreground uppercase tracking-widest px-2">
                    Note: HR will review and approve your request. All changes are recorded.
                 </p>
              </div>

              <div className="flex gap-4 pt-4">
                 <Button disabled={isSubmitting} variant="ghost" onClick={() => setIsRequestModalOpen(false)} className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest text-[0.65rem] border border-border">Cancel</Button>
                 <Button disabled={isSubmitting || isUploading} onClick={handleSubmitRequest} className="flex-1 h-14 rounded-2xl bg-primary text-white font-black uppercase tracking-widest text-[0.65rem] shadow-xl shadow-primary/20 group">
                    {isSubmitting ? <Icon icon="ph:spinner-gap-bold" className="animate-spin text-xl" /> : (
                      <>
                        <span>Send Request</span>
                        <Icon icon="ph:paper-plane-tilt-bold" className="ml-2 text-lg group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                 </Button>
              </div>
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const session = await getSession(context);

  if (!session) {
    return {
      redirect: { destination: "/login", permanent: false },
    };
  }

  const [user, pendingRequests] = await Promise.all([
    prisma.user.findUnique({
      where: { username: session.user?.username },
      include: {
        qualifications: true,
        experiences: true,
        residentialAddress: true,
        permanentAddress: true,
        emergencyContacts: true,
      },
    }),
    prisma.ticket.findMany({
      where: {
        userUsername: session.user?.username,
        status: "Unresolved"
      },
      orderBy: { dateCreated: "desc" },
      take: 3
    })
  ]);

  if (!user) {
    return {
      redirect: { destination: "/login", permanent: false },
    };
  }

  return {
    props: {
      user: JSON.parse(JSON.stringify(user)),
      pendingRequests: JSON.parse(JSON.stringify(pendingRequests)),
    },
  };
}

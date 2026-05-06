// src/pages/settings/index.tsx
import Head from "next/head";
import Image from "next/image";
import { signOut, getSession } from "next-auth/react";
import { User } from "@prisma/client";
import { useRouter } from "next/router";
import { GetServerSidePropsContext } from "next";
import { prisma } from "@/lib/prisma";
import { Icon } from "@iconify/react";
import { useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { sileo } from "sileo";

type Role = "EMPLOYEE" | "HR" | "ADMIN";

const renderRoleLabel = (role: Role): string => {
  const roleLabels: { [key in Role]: string } = {
    EMPLOYEE: "Strategic Personnel",
    HR: "Human Capital Management",
    ADMIN: "System Administrator",
  };
  return roleLabels[role] || role;
};

interface DetailItemProps {
  icon: string;
  label: string;
  value: string;
  colorClass?: string;
}

const DetailItem: React.FC<DetailItemProps> = ({ icon, label, value, colorClass = "text-primary" }) => (
  <div className="flex items-center gap-4 p-5 rounded-[2rem] bg-muted/5 border border-border/50 hover:border-primary/30 hover:bg-muted/10 transition-all group">
    <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center text-2xl transition-all group-hover:scale-110", colorClass, "bg-muted")}>
      <Icon icon={icon} />
    </div>
    <div className="flex-1">
      <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">{label}</p>
      <p className="text-sm font-bold tracking-tight mt-0.5">{value}</p>
    </div>
  </div>
);

type Props = {
  user: User;
};

export default function Settings({ user }: Props) {
  const router = useRouter();
  const [profileImage, setProfileImage] = useState(
    user.avatarImageUrl || user.profileImageUrl || ""
  );
  const [isUploading, setIsUploading] = useState(false);

  const handleSignOut = async () => {
    const data = await signOut({ redirect: false, callbackUrl: "/" });
    router.push(data.url);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) return;
    const file = event.target.files[0];
    const formData = new FormData();
    formData.append("file", file);
    setIsUploading(true);
    try {
      const response = await axios.post("/api/users/updateProfileImage", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const updatedUser = response.data.user;
      setProfileImage(updatedUser.avatarImageUrl || "");
      sileo.success({
        title: "Dossier Synchronized",
        description: "Your personnel identification avatar has been successfully transmitted and synchronized with the central artifact registry."
      });
    } catch (error) {
      console.error("Error uploading image:", error);
      sileo.error({
        title: "Transmission Failure",
        description: "Failed to transmit the profile identification asset to the central registry. System connection timeout."
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageDelete = async () => {
    const formData = new FormData();
    formData.append("avatarImageUrl", "");
    setIsUploading(true);
    try {
      const response = await axios.post("/api/users/updateProfileImage", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const updatedUser = response.data.user;
      setProfileImage(updatedUser.avatarImageUrl || "");
      sileo.success({
        title: "Identity Asset Purged",
        description: "The personnel profile identification asset has been permanently removed and de-synchronized from the central registry."
      });
    } catch (error) {
      console.error("Error deleting profile image:", error);
      sileo.error({
        title: "Purge Failure",
        description: "Failed to remove the profile asset from server storage."
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen animate-in fade-in duration-700">
      <Head>
        <title>Personnel Profile | EMS</title>
      </Head>

      <main className="max-w-6xl mx-auto py-12 px-6 lg:px-8 space-y-12">
        {/* Profile Hero Section */}
        <div className="relative h-80 rounded-[4rem] overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-accent opacity-90" />
           <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20" />
           
           <div className="absolute top-10 right-10 flex gap-3">
              <Button onClick={() => router.push("/settings/edit")} className="h-12 w-12 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur-md border-white/20 text-white shadow-2xl">
                 <Icon icon="ph:pencil-line-bold" className="text-xl" />
              </Button>
              <Button onClick={handleSignOut} className="h-12 w-12 rounded-2xl bg-destructive/20 hover:bg-destructive/40 backdrop-blur-md border-destructive/20 text-white shadow-2xl">
                 <Icon icon="ph:sign-out-bold" className="text-xl" />
              </Button>
           </div>

            <div className="absolute bottom-10 left-10 flex items-center gap-10">
               <div className="relative group/avatar">
                  <div className="h-44 w-44 rounded-[3.5rem] border-[6px] border-white/30 overflow-hidden shadow-2xl backdrop-blur-xl transition-transform group-hover/avatar:scale-105 duration-500 bg-muted flex items-center justify-center relative">
                    {profileImage ? (
                       <Image src={profileImage} alt="Profile" fill className="object-cover" priority />
                    ) : (
                       <Icon icon="ph:user-bold" className="text-6xl text-white/40" />
                    )}
                    {isUploading && (
                       <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center">
                          <Icon icon="ph:spinner-gap-bold" className="text-4xl text-white animate-spin" />
                       </div>
                    )}
                  </div>
                  <div className="absolute -bottom-2 -right-2 flex flex-col gap-2 opacity-0 group-hover/avatar:opacity-100 transition-all translate-y-2 group-hover/avatar:translate-y-0 duration-300">
                    <label className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center cursor-pointer shadow-xl hover:scale-110 transition-transform">
                       <input type="file" className="hidden" onChange={handleImageUpload} />
                       <Icon icon="ph:camera-bold" />
                    </label>
                    <button onClick={handleImageDelete} className="h-10 w-10 rounded-xl bg-destructive text-white flex items-center justify-center shadow-xl hover:scale-110 transition-transform">
                       <Icon icon="ph:trash-bold" />
                    </button>
                  </div>
               </div>

               <div className="text-white space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                     <h1 className="text-5xl font-black tracking-tighter">{user.firstName} {user.lastName}</h1>
                     <div className="px-4 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[0.65rem] font-black uppercase tracking-widest">
                        {user.username}
                     </div>
                  </div>
                  <p className="text-lg font-medium text-white/70 tracking-tight">{renderRoleLabel(user.role as Role)}</p>
                  <div className="flex gap-6 pt-2">
                     <div className="flex items-center gap-2 text-white/60 text-xs font-bold uppercase tracking-widest">
                        <Icon icon="ph:identification-card-bold" />
                        <span>Emp ID: {user.username}</span>
                     </div>
                     <div className="flex items-center gap-2 text-white/60 text-xs font-bold uppercase tracking-widest">
                        <Icon icon="ph:calendar-check-bold" />
                        <span>Joined {new Date(user.dateCreated).toLocaleDateString()}</span>
                     </div>
                  </div>
            </div>
         </div>
      </div>
        {/* Detailed Information Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
           {/* Primary Details */}
           <div className="lg:col-span-8 space-y-8">
              <Card className="rounded-[3rem] border-border bg-card shadow-xl overflow-hidden">
                 <CardContent className="p-10 space-y-10">
                    <div className="flex items-center gap-3 text-primary">
                       <Icon icon="ph:user-focus-bold" className="text-2xl" />
                       <span className="text-[0.7rem] font-black uppercase tracking-[0.3em]">Identity Matrix</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <DetailItem icon="ph:envelope-simple-bold" label="Corporate Email" value={user.email} colorClass="text-blue-500" />
                       <DetailItem icon="ph:phone-bold" label="Encrypted Terminal" value={user.phoneNumber || "Not Provisioned"} colorClass="text-emerald-500" />
                       <DetailItem icon="ph:buildings-bold" label="Operational Division" value={user.department || "General Corps"} colorClass="text-purple-500" />
                       <DetailItem icon="ph:briefcase-bold" label="Strategic Designation" value={user.position || "Staff Personnel"} colorClass="text-orange-500" />
                    </div>

                    <div className="h-[1px] bg-border/50" />

                    <div className="flex items-center gap-3 text-primary">
                       <Icon icon="ph:gear-six-bold" className="text-2xl" />
                       <span className="text-[0.7rem] font-black uppercase tracking-[0.3em]">Personnel Preferences</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="flex items-center justify-between p-5 rounded-[2rem] bg-muted/5 border border-border/50">
                          <div className="flex items-center gap-4">
                             <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center text-2xl text-blue-500">
                                <Icon icon="ph:moon-bold" />
                             </div>
                             <div>
                                <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">Interface Theme</p>
                                <p className="text-sm font-bold tracking-tight mt-0.5">Quantum Dark</p>
                             </div>
                          </div>
                          <Button variant="ghost" className="h-10 px-4 rounded-xl text-[0.6rem] font-black uppercase tracking-widest border border-border">Change</Button>
                       </div>

                       <div className="flex items-center justify-between p-5 rounded-[2rem] bg-muted/5 border border-border/50">
                          <div className="flex items-center gap-4">
                             <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center text-2xl text-orange-500">
                                <Icon icon="ph:lock-key-bold" />
                             </div>
                             <div>
                                <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">Security Clearance</p>
                                <p className="text-sm font-bold tracking-tight mt-0.5">Level {user.role === 'ADMIN' ? '5 (Alpha)' : '2 (Gamma)'}</p>
                             </div>
                          </div>
                          <Button variant="ghost" className="h-10 px-4 rounded-xl text-[0.6rem] font-black uppercase tracking-widest border border-border">Update Pass</Button>
                       </div>
                    </div>
                 </CardContent>
              </Card>
           </div>

           {/* Secondary/Action Sidebar */}
           <div className="lg:col-span-4 space-y-8">
              <Card className="rounded-[3rem] border-border bg-card shadow-xl overflow-hidden bg-primary/5 border-primary/20">
                 <CardContent className="p-10 text-center space-y-6">
                    <div className="h-20 w-20 rounded-[2rem] bg-primary/20 flex items-center justify-center text-primary mx-auto">
                       <Icon icon="ph:shield-check-bold" className="text-4xl" />
                    </div>
                    <div>
                       <h3 className="text-xl font-black tracking-tighter">Verified Personnel</h3>
                       <p className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest mt-2">Your identity has been cryptographically verified by EMS Admin.</p>
                    </div>
                    <div className="pt-4">
                       <Button className="w-full h-14 rounded-2xl bg-primary text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20">
                          Generate ID Artifact
                       </Button>
                    </div>
                 </CardContent>
              </Card>

              <Card className="rounded-[3rem] border-border bg-card shadow-xl overflow-hidden">
                 <CardContent className="p-8 space-y-6">
                    <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest ml-2">Quick Commands</p>
                    <div className="space-y-3">
                       <button className="w-full p-4 rounded-2xl bg-muted/5 hover:bg-primary/5 border border-border/50 flex items-center justify-between group transition-all">
                          <div className="flex items-center gap-3">
                             <Icon icon="ph:clock-counter-clockwise-bold" className="text-xl text-primary" />
                             <span className="text-[0.7rem] font-bold uppercase tracking-widest">Activity Logs</span>
                          </div>
                          <Icon icon="ph:caret-right-bold" className="group-hover:translate-x-1 transition-transform" />
                       </button>
                       <button className="w-full p-4 rounded-2xl bg-muted/5 hover:bg-primary/5 border border-border/50 flex items-center justify-between group transition-all">
                          <div className="flex items-center gap-3">
                             <Icon icon="ph:file-cloud-bold" className="text-xl text-primary" />
                             <span className="text-[0.7rem] font-bold uppercase tracking-widest">Digilocker Sync</span>
                          </div>
                          <Icon icon="ph:caret-right-bold" className="group-hover:translate-x-1 transition-transform" />
                       </button>
                    </div>
                 </CardContent>
              </Card>
           </div>
        </div>
      </main>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const session = await getSession(context);

  if (!session) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  const user = await prisma.user.findUnique({
    where: { username: session.user?.username },
  });

  if (!user) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  // Serialize dates for Next.js props
  const serializedUser = JSON.parse(JSON.stringify(user));

  return {
    props: {
      user: serializedUser,
    },
  };
}

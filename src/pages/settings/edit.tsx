// src/pages/settings/edit.tsx
"use client";

import Head from "next/head";
import { useRouter } from "next/navigation";
import { useState, FormEvent, useEffect } from "react";
import { prisma } from "@/lib/prisma";
import { GetServerSidePropsContext } from "next";
import { User } from "@prisma/client";
import { getSession, signOut } from "next-auth/react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Props = {
  user: User | null;
};

export default function PasswordUpdate({ user }: Props) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (!password) newErrors.password = "Security key is mandatory.";
    else if (password.length < 8) newErrors.password = "Protocol requires at least 8 characters.";
    else if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])/.test(password)) {
      newErrors.password = "Complexity mismatch: Requires Uppercase, Lowercase, Number & Special Character.";
    }
    if (password !== confirmPassword) newErrors.confirmPassword = "Security keys do not match.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const response = await axios.post("/api/users/updateUserInfo", {
        username: user?.username,
        password,
        email: user?.email,
      });
      if (response.status === 200) {
        setUpdateSuccess(true);
        setTimeout(async () => {
          await signOut({ redirect: false });
          router.push("/auth/signin");
        }, 3000);
      }
    } catch (error) {
      setErrors({ api: "Operational failure during protocol update." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPasswordStrength = () => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[@$!%*?&]/.test(password)) strength++;
    return strength;
  };

  return (
    <div className="min-h-screen bg-muted/5 py-20 px-6 animate-in fade-in duration-1000">
      <Head>
        <title>Security Protocol | EMS</title>
      </Head>

      <AnimatePresence>
        {updateSuccess && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-card border border-border p-12 rounded-[4rem] text-center space-y-6 max-w-lg shadow-2xl">
               <div className="h-24 w-24 rounded-[2.5rem] bg-emerald-500/10 flex items-center justify-center text-emerald-500 mx-auto">
                  <Icon icon="ph:shield-check-bold" className="text-5xl animate-pulse" />
               </div>
               <h2 className="text-3xl font-black tracking-tighter">Protocol Synchronized</h2>
               <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest leading-relaxed">
                  Your security credentials have been updated. Initiating system logout for re-authentication...
               </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-2xl mx-auto space-y-10">
         <Button variant="ghost" onClick={() => router.push("/settings")} className="h-14 px-6 rounded-2xl font-black uppercase tracking-widest text-[0.65rem] group">
            <Icon icon="ph:arrow-left-bold" className="mr-2 text-lg group-hover:-translate-x-1 transition-transform" />
            Abort & Return
         </Button>

         <Card className="rounded-[4rem] border-border bg-card shadow-2xl overflow-hidden relative">
            <div className="absolute top-0 right-0 h-40 w-40 bg-primary/5 blur-3xl -translate-y-1/2 translate-x-1/2" />
            <CardHeader className="p-12 pb-6">
               <div className="flex items-center justify-between">
                  <div className="space-y-1">
                     <CardTitle className="text-4xl font-black tracking-tighter">Security Matrix</CardTitle>
                     <CardDescription className="text-[0.65rem] font-black uppercase tracking-[0.2em]">Credential Rotation Protocol</CardDescription>
                  </div>
                  <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                     <Icon icon="ph:lock-key-bold" className="text-3xl" />
                  </div>
               </div>
            </CardHeader>
            <CardContent className="p-12 pt-0 space-y-10">
               <form onSubmit={handleUpdate} className="space-y-8">
                  <div className="space-y-3">
                     <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Assigned Personnel</Label>
                     <div className="p-5 rounded-[2rem] bg-muted/5 border border-border flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center text-primary font-black uppercase tracking-tighter">
                           {user?.firstName?.[0]}{user?.lastName?.[0]}
                        </div>
                        <div>
                           <p className="text-sm font-bold tracking-tight">{user?.firstName} {user?.lastName}</p>
                           <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">{user?.email}</p>
                        </div>
                     </div>
                  </div>

                  <div className="space-y-4">
                     <div className="space-y-2">
                        <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">New Security Key</Label>
                        <div className="relative">
                           <Input 
                             type={showPassword ? "text" : "password"} 
                             value={password} 
                             onChange={(e) => setPassword(e.target.value)} 
                             className="h-16 rounded-[1.5rem] bg-muted/5 border-border px-6 pr-14" 
                             placeholder="Enter high-entropy key..."
                           />
                           <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-6 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                              <Icon icon={showPassword ? "ph:eye-slash-bold" : "ph:eye-bold"} className="text-xl" />
                           </button>
                        </div>
                        {errors.password && <p className="text-[0.6rem] text-destructive font-black uppercase tracking-widest ml-2">{errors.password}</p>}
                        
                        {/* Strength Indicator */}
                        <div className="flex gap-2 mt-4 px-2">
                           {[1, 2, 3, 4, 5].map((i) => (
                             <div key={i} className={cn("h-1.5 flex-1 rounded-full transition-all duration-500", i <= getPasswordStrength() ? "bg-primary shadow-[0_0_10px_rgba(var(--primary),0.3)]" : "bg-muted")} />
                           ))}
                        </div>
                        <p className="text-[0.55rem] font-black text-muted-foreground uppercase tracking-widest ml-2 mt-2">Entropy Level: {["Insecure", "Weak", "Basic", "Strong", "Optimal", "Maximum"][getPasswordStrength()]}</p>
                     </div>

                     <div className="space-y-2">
                        <Label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Confirm Protocol Key</Label>
                        <Input 
                          type="password" 
                          value={confirmPassword} 
                          onChange={(e) => setConfirmPassword(e.target.value)} 
                          className="h-16 rounded-[1.5rem] bg-muted/5 border-border px-6" 
                          placeholder="Re-enter security key..." 
                        />
                        {errors.confirmPassword && <p className="text-[0.6rem] text-destructive font-black uppercase tracking-widest ml-2">{errors.confirmPassword}</p>}
                     </div>
                  </div>

                  {errors.api && (
                    <div className="p-4 rounded-xl bg-destructive/10 text-destructive flex items-center gap-3">
                       <Icon icon="ph:warning-circle-bold" className="text-lg" />
                       <span className="text-[0.65rem] font-black uppercase tracking-widest">{errors.api}</span>
                    </div>
                  )}

                  <Button disabled={isSubmitting} type="submit" className="w-full h-18 rounded-[2rem] bg-primary text-white font-black uppercase tracking-[0.2em] text-xs shadow-2xl shadow-primary/30 group relative overflow-hidden">
                     <span className="relative z-10 flex items-center gap-3">
                        {isSubmitting ? (
                          <Icon icon="ph:spinner-gap-bold" className="animate-spin text-2xl" />
                        ) : (
                          <>
                             <span>Commit Security Update</span>
                             <Icon icon="ph:shield-plus-bold" className="text-xl group-hover:scale-110 transition-transform" />
                          </>
                        )}
                     </span>
                     <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/90 to-primary/80 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Button>
               </form>
            </CardContent>
         </Card>

         <div className="text-center">
            <p className="text-[0.6rem] font-black text-muted-foreground uppercase tracking-[0.3em]">
               System Security Protocol v4.2.1 • Cryptographic Enforcement Active
            </p>
         </div>
      </div>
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

  return {
    props: {
      user: JSON.parse(JSON.stringify(user)),
    },
  };
}

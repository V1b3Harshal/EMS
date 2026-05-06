// src/pages/auth/reset-password.tsx

import { useState, FormEvent, useEffect } from "react";
import { getSession, signOut } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";
import { Icon } from "@iconify/react";
import { motion } from "framer-motion";

export default function ResetPassword() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  // Ensure the user is authenticated and isFirstTime
  useEffect(() => {
    async function checkSession() {
      const session = await getSession();
      if (!session) {
        router.push("/auth/signin");
      } else if (!session.user.isFirstTime) {
        router.push("/");
      }
    }
    checkSession();
  }, [router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/resset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();
      if (response.ok) {
        await signOut({ redirect: false });
        router.push("/auth/signin");
      } else {
        setError(data.message || "Failed to reset password.");
      }
    } catch (err) {
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Identity Reset • EMS</title>
      </Head>
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0a0a] relative overflow-hidden font-sans">
        {/* Abstract Background Elements */}
        <div className="absolute top-0 right-0 h-[600px] w-[600px] rounded-full bg-primary/10 blur-[150px] -mr-40 -mt-40" />
        <div className="absolute bottom-0 left-0 h-[600px] w-[600px] rounded-full bg-accent/10 blur-[150px] -ml-40 -mb-40" />

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="bg-[#141414]/80 backdrop-blur-3xl rounded-[3rem] border border-white/5 shadow-2xl p-12 space-y-10">
            <div className="space-y-4 text-center">
              <div className="h-20 w-20 rounded-3xl bg-primary mx-auto flex items-center justify-center shadow-2xl shadow-primary/30">
                <Icon icon="ph:shield-star-bold" className="text-4xl text-white" />
              </div>
              <div className="space-y-2">
                <h1 className="text-4xl font-black tracking-tighter text-white">Identity Reset</h1>
                <p className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-muted-foreground">Initialize your secure access matrix</p>
              </div>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-[0.7rem] font-black uppercase tracking-widest flex items-center gap-3"
              >
                 <Icon icon="ph:warning-bold" className="text-lg" />
                 {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="password" title="New Password" className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground ml-2">Secure Passkey</label>
                  <div className="relative">
                    <input
                      type={passwordVisible ? "text" : "password"}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Enter new passkey"
                      className="w-full h-16 rounded-2xl bg-white/5 border border-white/10 px-6 text-white font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all placeholder:text-white/20"
                    />
                    <button 
                      type="button"
                      onClick={() => setPasswordVisible(!passwordVisible)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                    >
                      <Icon icon={passwordVisible ? "ph:eye-slash-bold" : "ph:eye-bold"} className="text-2xl" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="confirmPassword" title="Confirm Password" className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground ml-2">Verify Passkey</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Repeat passkey"
                    className="w-full h-16 rounded-2xl bg-white/5 border border-white/10 px-6 text-white font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all placeholder:text-white/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group relative w-full h-16 rounded-2xl bg-primary text-white text-xs font-black uppercase tracking-[0.3em] overflow-hidden transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <div className="flex items-center justify-center gap-3">
                  {loading ? (
                    <Icon icon="ph:spinner-gap-bold" className="text-2xl animate-spin" />
                  ) : (
                    <>
                      <span>Finalize Identity</span>
                      <Icon icon="ph:arrow-right-bold" className="text-lg" />
                    </>
                  )}
                </div>
              </button>
            </form>
            
            <p className="text-[0.55rem] text-center text-muted-foreground uppercase tracking-widest font-black opacity-40">
              EMS SECURE CORE • END-TO-END ENCRYPTED
            </p>
          </div>
        </motion.div>
      </div>
    </>
  );
}

// src/components/signin.tsx

import { signIn, getSession } from "next-auth/react";
import { FormEvent, useState } from "react";
import Head from "next/head";
import { Icon } from "@iconify/react";
import { useRouter } from "next/router";
import Image from "next/image";
import fdmLogo from "../../public/fdm.svg";
import { ForgotPasswordModal } from "../components/ForgotPasswordModal";

export default function SignIn() {
  const router = useRouter();
  const [incorrectLogin, setIncorrectLogin] = useState(false);
  const [forgotPasswordPopup, setForgotPasswordPopup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const username = formData.get("username")?.toString().trim();
    const password = formData.get("password")?.toString().trim();

    if (!username || !password) {
      setIncorrectLogin(true);
      return;
    }

    setLoading(true);
    try {
      const result = await signIn("credentials", {
        redirect: false,
        username,
        password,
        callbackUrl: "/",
      });
      setLoading(false);

      if (result?.ok && result?.status === 200) {
        setIncorrectLogin(false);
        const session = await getSession();
        if (session?.user.isFirstTime) {
          router.push("/settings/edit");
        } else {
          router.push(result.url || "/attendance");
        }
      } else {
        setIncorrectLogin(true);
      }
    } catch (error) {
      setLoading(false);
      console.error("Sign-In Error:", error);
      setIncorrectLogin(true);
    }
  }

  return (
    <>
      <Head>
        <title>HPrime EMS | Secure Sign In</title>
      </Head>

      <div className="relative min-h-screen flex items-center justify-center p-4 bg-background overflow-hidden font-sans">
        {/* Animated Background Blobs */}
        <div className="absolute top-0 -left-4 w-72 h-72 bg-primary/30 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-secondary/30 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-accent/30 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000" />

        <div className="relative w-full max-w-md z-10">
          <div className="backdrop-blur-2xl bg-card/60 border border-border shadow-2xl rounded-[2.5rem] p-10 space-y-8">

            {/* Header */}
            <div className="text-center space-y-4">
              <div className="inline-flex p-1.5 rounded-3xl bg-primary/10 shadow-inner overflow-hidden">
                <img src="/logo.png" alt="HPrime" width={64} height={64} className="opacity-90 object-cover rounded-xl" />
              </div>
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-foreground italic">HPrime EMS</h1>
                <p className="text-muted-foreground text-sm font-medium tracking-tight">Intelligence Management System</p>
              </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-4">
                {/* Username */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">User Identifier</label>
                  <div className="relative group">
                    <Icon icon="ph:user-circle-bold" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors text-xl" />
                    <input
                      name="username"
                      type="text"
                      placeholder="Enter your User Id"
                      required
                      className="w-full pl-12 pr-4 py-4 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:ring-4 focus:ring-primary/10 outline-none transition-all font-medium placeholder:text-muted-foreground/50"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Secret Key</label>
                  <div className="relative group">
                    <Icon icon="ph:lock-key-bold" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors text-xl" />
                    <input
                      name="password"
                      type={passwordVisible ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      className="w-full pl-12 pr-12 py-4 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:ring-4 focus:ring-primary/10 outline-none transition-all font-medium placeholder:text-muted-foreground/50"
                    />
                    <button
                      type="button"
                      onClick={() => setPasswordVisible(!passwordVisible)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Icon icon={passwordVisible ? "ph:eye-closed-bold" : "ph:eye-bold"} className="text-xl" />
                    </button>
                  </div>
                </div>
              </div>

              {incorrectLogin && (
                <div className="flex items-center space-x-2 text-destructive text-xs font-bold bg-destructive/10 p-3 rounded-xl animate-in fade-in zoom-in duration-300">
                  <Icon icon="ph:warning-circle-bold" className="text-lg" />
                  <span>Authentication failed. Please verify your credentials.</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group relative w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-lg shadow-xl shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:translate-y-0 overflow-hidden"
              >
                {loading ? (
                  <Icon icon="ph:circle-notch-bold" className="animate-spin mx-auto text-2xl" />
                ) : (
                  <div className="flex items-center justify-center">
                    <span>Sign In to Dashboard</span>
                    <Icon icon="ph:arrow-right-bold" className="ml-2 group-hover:translate-x-1 transition-transform" />
                  </div>
                )}
              </button>
            </form>

            <div className="text-center">
              <button
                onClick={() => setForgotPasswordPopup(true)}
                className="text-xs font-bold text-muted-foreground hover:text-primary uppercase tracking-widest transition-colors"
              >
                Trouble accessing account?
              </button>
            </div>
          </div>

          <p className="text-center mt-8 text-xs text-muted-foreground/50 font-medium uppercase tracking-[0.2em]">
            © 2026 EMS Enterprise Solution
          </p>
        </div>
      </div>

      <ForgotPasswordModal
        visible={forgotPasswordPopup}
        onClose={() => setForgotPasswordPopup(false)}
      />
    </>
  );
}

// src/components/layout.tsx
"use client";

import { useSession } from "next-auth/react";
import SignIn from "@/components/signin";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/router";
import { Icon } from "@iconify/react";
import DashboardLayout from "./DashboardLayout";
import { NotificationListener } from "@/components/NotificationListener";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  return (
    <div className="min-h-screen bg-background relative overflow-hidden selection:bg-primary/30">
      {/* Premium Universal Background Design */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Soft Ambient Glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/5 blur-[120px] animate-pulse animation-delay-2000" />
        
        {/* Subtle Mesh/Grid Overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]" 
          style={{ 
            backgroundImage: `radial-gradient(var(--foreground) 1px, transparent 1px)`,
            backgroundSize: '40px 40px' 
          }} 
        />
      </div>

      <div className="relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={status}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ ease: "easeInOut", duration: 0.3 }}
          >
            {/* Loading State */}
            {status === "loading" && (
              <div className="flex min-h-screen items-center justify-center gap-3 bg-background">
                <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
                <p className="text-lg font-black uppercase tracking-widest text-foreground/50">Initializing...</p>
              </div>
            )}

            {/* Authenticated State */}
            {status === "authenticated" && (
              <>
                <NotificationListener />
                <DashboardLayout>
                  <AnimatePresence
                    mode="wait"
                    onExitComplete={() => window.scrollTo(0, 0)}
                  >
                    <motion.div
                      key={router.route}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ ease: "circOut", duration: 0.3 }}
                    >
                      <main className="flex-1 min-h-screen flex flex-col p-0 text-foreground">
                        {children}
                      </main>
                    </motion.div>
                  </AnimatePresence>
                </DashboardLayout>
              </>
            )}

            {/* Unauthenticated State */}
            {status === "unauthenticated" && (
              <div className="min-h-screen">
                <SignIn />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import SEO from "@/components/SEO";

export default function ErrorPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden">
      <SEO title="500 | System Integrity Breach" />
      
      {/* Red Alert Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-destructive/10 rounded-full blur-[120px] pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 text-center space-y-10 max-w-lg"
      >
        <div className="space-y-4">
          <motion.div 
            animate={{ 
              rotate: [0, -5, 5, -5, 0],
              scale: [1, 1.05, 1]
            }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="inline-flex h-24 w-24 items-center justify-center rounded-[2rem] bg-destructive/10 border border-destructive/20 shadow-2xl"
          >
            <Icon icon="ph:warning-octagon-bold" className="text-5xl text-destructive" />
          </motion.div>
          
          <div className="space-y-2">
            <h1 className="text-8xl font-black tracking-tighter text-foreground leading-none">
              5<span className="text-destructive italic">0</span>0
            </h1>
            <p className="text-xl font-black uppercase tracking-[0.3em] text-destructive/60">Integrity Breach</p>
          </div>
        </div>

        <div className="space-y-6">
          <p className="text-lg text-muted-foreground font-medium px-4">
            The enterprise engine encountered a <span className="text-destructive font-bold underline underline-offset-4 decoration-2">fatal exception</span> while processing this personnel request.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              size="lg" 
              variant="destructive"
              className="rounded-2xl h-14 px-8 font-black uppercase tracking-widest text-xs gap-3 shadow-xl shadow-destructive/20"
              onClick={() => router.reload()}
            >
              <Icon icon="ph:arrows-clockwise-bold" className="text-lg" />
              Initialize Retry
            </Button>
            <Button 
              variant="outline"
              size="lg" 
              className="rounded-2xl h-14 px-8 font-black uppercase tracking-widest text-xs gap-3 bg-card"
              onClick={() => router.push("/")}
            >
              <Icon icon="ph:shield-bold" className="text-lg" />
              Safeguard Exit
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Technical Metadata Footer */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-6 text-[0.6rem] font-black uppercase tracking-widest text-destructive/40">
        <span>STATUS_CRITICAL</span>
        <div className="h-1 w-1 rounded-full bg-destructive/20" />
        <span>KERNEL_PANIC: 0x500</span>
        <div className="h-1 w-1 rounded-full bg-destructive/20" />
        <span>HPRIME_EMS_STABLE</span>
      </div>
    </div>
  );
}

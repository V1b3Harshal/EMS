import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import SEO from "@/components/SEO";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden">
      <SEO title="404 | Resource Not Discovered" />
      
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 text-center space-y-10 max-w-lg"
      >
        <div className="space-y-4">
          <motion.div 
            initial={{ y: 20 }}
            animate={{ y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="inline-flex h-24 w-24 items-center justify-center rounded-[2rem] bg-card border border-border shadow-2xl"
          >
            <Icon icon="ph:map-trifold-bold" className="text-5xl text-primary animate-pulse" />
          </motion.div>
          
          <div className="space-y-2">
            <h1 className="text-8xl font-black tracking-tighter text-foreground leading-none">
              4<span className="text-primary italic">0</span>4
            </h1>
            <p className="text-xl font-black uppercase tracking-[0.3em] text-muted-foreground/60">Registry Exception</p>
          </div>
        </div>

        <div className="space-y-6">
          <p className="text-lg text-muted-foreground font-medium">
            The personnel resource or sector you are attempting to access has been <span className="text-foreground font-bold">de-listed</span> or moved to a classified directory.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              size="lg" 
              className="rounded-2xl h-14 px-8 font-black uppercase tracking-widest text-xs gap-3 shadow-xl shadow-primary/20"
              onClick={() => router.push("/")}
            >
              <Icon icon="ph:house-bold" className="text-lg" />
              Return to Base
            </Button>
            <Button 
              variant="outline"
              size="lg" 
              className="rounded-2xl h-14 px-8 font-black uppercase tracking-widest text-xs gap-3 bg-card"
              onClick={() => router.back()}
            >
              <Icon icon="ph:arrow-left-bold" className="text-lg" />
              Go Back
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Technical Metadata Footer */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-6 text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/30">
        <span>ERR_RESOURCE_NOT_FOUND</span>
        <div className="h-1 w-1 rounded-full bg-border" />
        <span>SECTOR_ID: 0x404</span>
        <div className="h-1 w-1 rounded-full bg-border" />
        <span>HPRIME_OS_v1.0</span>
      </div>
    </div>
  );
}

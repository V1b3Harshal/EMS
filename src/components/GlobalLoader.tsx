import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Icon } from "@iconify/react";

export default function GlobalLoader() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleStart = (url: string) => url !== router.asPath && setLoading(true);
    const handleComplete = () => setLoading(false);

    router.events.on("routeChangeStart", handleStart);
    router.events.on("routeChangeComplete", handleComplete);
    router.events.on("routeChangeError", handleComplete);

    return () => {
      router.events.off("routeChangeStart", handleStart);
      router.events.off("routeChangeComplete", handleComplete);
      router.events.off("routeChangeError", handleComplete);
    };
  }, []);

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background/80 backdrop-blur-xl"
        >
          <div className="relative">
            {/* Spinning Ring */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="h-32 w-32 rounded-full border-2 border-primary/10 border-t-primary"
            />
            {/* Pulsing Core */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                className="h-12 w-12 rounded-2xl bg-primary/20 flex items-center justify-center"
              >
                <Icon icon="ph:circles-three-plus-bold" className="text-2xl text-primary" />
              </motion.div>
            </div>
          </div>

          <motion.div 
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mt-8 text-center space-y-1"
          >
            <p className="text-xs font-black uppercase tracking-[0.4em] text-primary">Synchronizing Registry</p>
            <p className="text-[0.6rem] font-bold text-muted-foreground uppercase tracking-widest">Optimizing data streams...</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// src/components/NotificationCard.tsx
"use client"

import { Icon } from "@iconify/react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface NotificationListCardProps {
  title: string
  time: string
  isNew?: boolean
  onClick?: () => void
  onClose?: () => void
}

export function NotificationListCard({
  title,
  time,
  isNew,
  onClick,
  onClose,
}: NotificationListCardProps) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className={cn(
        "cursor-pointer group relative overflow-hidden p-5 rounded-[2rem] border transition-all duration-300",
        isNew 
          ? "bg-primary/5 border-primary/20 shadow-xl shadow-primary/5" 
          : "bg-card border-border hover:border-primary/20 hover:bg-primary/5"
      )}
    >
      <div className="flex items-start gap-4">
        {/* Animated Badge */}
        {isNew && (
          <div className="absolute top-5 right-5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
          </div>
        )}

        <div className={cn(
          "flex-shrink-0 h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:shadow-lg group-hover:shadow-primary/10",
          isNew ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
        )}>
          <Icon icon={isNew ? "ph:bell-ringing-fill" : "ph:bell-bold"} className="text-2xl" />
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <p className={cn(
            "text-[0.9rem] tracking-tight leading-snug transition-colors line-clamp-2",
            isNew ? "font-black text-foreground" : "font-bold text-muted-foreground group-hover:text-foreground"
          )}>
            {title}
          </p>
          <div className="flex items-center gap-2 text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground/50">
             <Icon icon="ph:clock-bold" className="text-xs" />
             <span>{new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
          </div>
        </div>

        {onClose && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
            className="p-2 rounded-xl bg-muted/30 hover:bg-destructive/10 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all"
          >
            <Icon icon="ph:x-bold" className="text-base" />
          </button>
        )}
      </div>
    </motion.div>
  )
}

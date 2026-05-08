// src/components/CommandPalette.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";
import { useRouter } from "next/router";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  url: string;
  category: string;
}

const COMMANDS: CommandItem[] = [
  { id: "dash", title: "Dashboard", description: "View system overview", icon: "ph:chart-pie-slice-bold", url: "/", category: "Navigation" },
  { id: "ann", title: "Announcements", description: "Broadcasts and alerts", icon: "ph:megaphone-bold", url: "/announcements", category: "Navigation" },
  { id: "att", title: "My Attendance", description: "Attendance history", icon: "ph:calendar-check-bold", url: "/attendance", category: "Navigation" },
  { id: "new-emp", title: "Add New Employee", description: "Onboard a new staff member", icon: "ph:user-plus-bold", url: "/add-New-Employee", category: "Quick Actions" },
  { id: "manage-users", title: "User Directory", description: "Manage entire staff registry", icon: "ph:users-three-bold", url: "/manage/users", category: "Admin Tools" },
  { id: "settings", title: "Account Settings", description: "Manage your profile and security", icon: "ph:gear-six-bold", url: "/settings", category: "System" },
  { id: "logs", title: "Activity History", description: "View recent administrative changes", icon: "ph:clock-clockwise-bold", url: "/activity", category: "Admin Settings" },
];

export function CommandPalette({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  const filteredCommands = COMMANDS.filter(cmd => 
    cmd.title.toLowerCase().includes(query.toLowerCase()) ||
    cmd.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = useCallback((url: string) => {
    router.push(url);
    onClose();
    setQuery("");
  }, [router, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onClose(); // This would toggle if I had a toggle, but layout handles trigger
      }
      if (!isOpen) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          handleSelect(filteredCommands[selectedIndex].url);
        }
      } else if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, handleSelect, onClose]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[10vh] md:pt-[15vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl md:rounded-[2.5rem] bg-card/90 backdrop-blur-2xl border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.5)] flex flex-col"
          >
            <div className="flex items-center px-6 md:px-8 h-16 md:h-20 border-b border-border/50">
              <Icon icon="ph:magnifying-glass-bold" className="text-xl md:text-2xl text-primary" />
              <input
                autoFocus
                placeholder="Search commands..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none px-6 text-lg font-bold placeholder:text-muted-foreground/30 text-foreground"
              />
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">
                <Icon icon="ph:command-bold" />
                <span>K</span>
              </div>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 custom-scrollbar">
              {filteredCommands.length === 0 ? (
                 <div className="py-20 text-center space-y-4 opacity-30">
                    <Icon icon="ph:detective-bold" className="text-6xl mx-auto" />
                    <p className="text-sm font-black uppercase tracking-widest">No matching commands found</p>
                 </div>
              ) : (
                <div className="space-y-6 p-4">
                  {Object.entries(
                    filteredCommands.reduce((acc, cmd) => {
                      if (!acc[cmd.category]) acc[cmd.category] = [];
                      acc[cmd.category].push(cmd);
                      return acc;
                    }, {} as Record<string, CommandItem[]>)
                  ).map(([category, items]) => (
                    <div key={category} className="space-y-3">
                      <h3 className="text-[0.6rem] font-black uppercase tracking-[0.3em] text-primary/60 ml-4">{category}</h3>
                      <div className="space-y-1">
                        {items.map((item) => {
                          const isSelected = filteredCommands[selectedIndex]?.id === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => handleSelect(item.url)}
                              onMouseEnter={() => setSelectedIndex(filteredCommands.indexOf(item))}
                              className={cn(
                                "w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300 group",
                                isSelected ? "bg-primary text-white shadow-2xl shadow-primary/20 scale-[1.02]" : "hover:bg-muted/50"
                              )}
                            >
                              <div className="flex items-center gap-5">
                                <div className={cn(
                                  "h-12 w-12 rounded-xl flex items-center justify-center transition-all duration-500",
                                  isSelected ? "bg-white/20" : "bg-muted group-hover:bg-primary/10 text-muted-foreground group-hover:text-primary"
                                )}>
                                  <Icon icon={item.icon} className="text-2xl" />
                                </div>
                                <div className="text-left">
                                  <p className="text-sm font-black tracking-tight">{item.title}</p>
                                  <p className={cn(
                                    "text-[0.65rem] font-medium opacity-60",
                                    isSelected ? "text-white/80" : "text-muted-foreground"
                                  )}>{item.description}</p>
                                </div>
                              </div>
                              {isSelected && (
                                <Icon icon="ph:arrow-right-bold" className="text-xl animate-in slide-in-from-left-2" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="h-14 border-t border-border/50 bg-muted/20 flex items-center justify-between px-8 text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">
               <div className="flex items-center gap-6">
                 <div className="flex items-center gap-2">
                    <Icon icon="ph:arrow-elbow-down-right-bold" className="text-sm" />
                    <span>Select</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <Icon icon="ph:arrows-down-up-bold" className="text-sm" />
                    <span>Navigate</span>
                 </div>
               </div>
               <div className="flex items-center gap-2">
                  <span className="px-2 py-1 rounded bg-muted border border-border">ESC</span>
                  <span>Close</span>
               </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

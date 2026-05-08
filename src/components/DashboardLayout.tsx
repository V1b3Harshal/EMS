// src/components/DashboardLayout.tsx
"use client";

import React, {
  useMemo,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useSession, signOut } from "next-auth/react";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useMediaQuery } from "react-responsive";
import { motion, AnimatePresence } from "framer-motion";

import { ScrollArea } from "@/components/ui/scroll-area";
import { useSidebarNotifications } from "@/hooks/useSidebarNotifications";
import { Badge } from "@/components/ui/badge";
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";
import { CommandPalette } from "@/components/CommandPalette";
import { cn } from "@/lib/utils";

type NavItemType = {
  url: string;
  title: string;
  icon: string;
  unreadCount?: number;
};

type NavCategoryType = {
  category: string;
  items: NavItemType[];
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isMobile = useMediaQuery({ query: "(max-width: 1024px)" });
  const [navbarOpen, setNavbarOpen] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const { notifications, markAllNotificationsAsRead } = useSidebarNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Use SWR for avatar synchronization
  const { data: avatarData } = useSWR("/api/users/user/avatar", defaultFetcher, {
    revalidateOnFocus: false,
  });

  const avatarImage = avatarData?.avatarImageUrl || null;

  const handleSignOut = useCallback(async () => {
    const data = await signOut({ redirect: false, callbackUrl: "/" });
    router.push(data.url);
  }, [router]);

  const navItems = useMemo<NavCategoryType[]>(() => {
    if (!session?.user) return [];

    const baseItems: NavCategoryType[] = [];

    if (session?.user.role === "ADMIN") {
      baseItems.push({
        category: "Admin Settings",
        items: [
          { url: "/add-New-Employee", title: "New Employee", icon: "ph:user-plus-bold" },
          { url: "/manage/users", title: "User Directory", icon: "ph:users-three-bold" },
          { url: "/hr/attendance", title: "Team Attendance", icon: "ph:calendar-plus-bold" },
          { url: "/activity", title: "Activity Logs", icon: "ph:clock-clockwise-bold" },
        ],
      });
    }

    if (session?.user.role === "HR") {
      baseItems.push({
        category: "HR Tools",
        items: [
          { url: "/manage/users", title: "User Directory", icon: "ph:users-three-bold" },
          { url: "/hr/attendance", title: "Team Attendance", icon: "ph:calendar-plus-bold" },
          { url: "/manage/tickets", title: "Resolve Tickets", icon: "ph:ticket-bold" },
          { url: "/hr/documents", title: "Verify Documents", icon: "ph:files-duotone" },
          { url: "/manage/documents", title: "Upload Center", icon: "ph:upload-simple-bold" },
          { url: "/manage/leave", title: "Approve Leaves", icon: "ph:airplane-takeoff-bold" },
        ],
      });
    }

    baseItems.push({
      category: "General",
      items: [
        { url: "/", title: "Dashboard", icon: "ph:chart-pie-slice-bold" },
        { url: "/announcements", title: "Announcements", icon: "ph:megaphone-bold" },
        { url: "/attendance", title: "My Attendance", icon: "ph:calendar-check-bold" },
        { url: "/leave", title: "Leave Requests", icon: "ph:airplane-takeoff-bold" },
        { url: "/documents", title: "My Documents", icon: "ph:file-text-bold" },
        { url: "/hr/submit", title: "Verification", icon: "ph:shield-check-bold" },
        { url: "/help", title: "Support Tickets", icon: "ph:chats-circle-bold" },
        { url: "/settings", title: "Settings", icon: "ph:gear-six-bold" },
      ],
    });

    return baseItems;
  }, [session]);

  const navItemsWithUnread = useMemo<NavCategoryType[]>(() => {
    return navItems.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => 
        item.url === "/announcements" ? { ...item, unreadCount } : item
      ),
    }));
  }, [navItems, unreadCount]);

  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);

  useEffect(() => {
    if (!session?.user) return;
    setExpandedCategories(navItems.map(c => c.category));
  }, [session?.user, navItems]);

  const toggleCategory = useCallback((cat: string) => {
    setExpandedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (navbarOpen && sidebarRef.current && !sidebarRef.current.contains(e.target as Node) && toggleButtonRef.current && !toggleButtonRef.current.contains(e.target as Node)) {
        setNavbarOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [navbarOpen]);

  if (status === "loading") {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
      </div>
    );
  }

  if (!session?.user) return <>{children}</>;

  return (
    <ErrorBoundary fallback={<div className="p-8 text-destructive">Something went wrong.</div>}>
      <div className="flex h-screen bg-background text-foreground overflow-hidden font-sans">
        
        {/* MOBILE OVERLAY */}
        <AnimatePresence>
          {isMobile && navbarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNavbarOpen(false)}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md"
            />
          )}
        </AnimatePresence>

        {/* SIDEBAR */}
        <aside
          ref={sidebarRef}
          className={cn(
            "fixed inset-y-0 left-0 z-[70] w-80 flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] lg:static lg:translate-x-0",
            navbarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {/* BRAND AREA */}
          <div className="h-24 flex items-center px-8 shrink-0">
            <Link href="/" className="flex items-center space-x-4 group">
              <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center shadow-xl shadow-primary/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 overflow-hidden">
                <img src="/logo.png" alt="HPrime" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="font-black text-2xl tracking-tighter leading-none">HPrime</span>
                  <span className="font-black text-2xl tracking-tighter leading-none text-primary/40">EMS</span>
                </div>
                <span className="text-[0.6rem] font-black uppercase tracking-[0.3em] text-primary/60 mt-1">Employee Portal</span>
              </div>
            </Link>
          </div>

          {/* SIDEBAR SEARCH - Desktop Only */}
          <div className="px-6 mb-6 hidden lg:block">
             <button 
               onClick={() => setCommandOpen(true)}
               className="w-full h-11 px-4 rounded-2xl bg-sidebar-accent/50 border border-sidebar-border flex items-center justify-between group hover:border-primary/30 transition-all text-muted-foreground/50 hover:text-primary"
             >
                <div className="flex items-center gap-3">
                   <Icon icon="ph:magnifying-glass-bold" className="text-lg" />
                   <span className="text-xs font-bold uppercase tracking-widest">Search Registry</span>
                </div>
                <div className="flex items-center gap-1.5 px-1.5 py-1 rounded-lg bg-sidebar border border-sidebar-border text-[0.6rem] font-black">
                   <Icon icon="ph:command-bold" />
                   <span>K</span>
                </div>
             </button>
          </div>

          <ScrollArea className="flex-1 px-6 py-2">
            <nav className="space-y-8">
              {navItemsWithUnread.map((category) => (
                <div key={category.category} className="space-y-2">
                  <button
                    onClick={() => toggleCategory(category.category)}
                    className="flex items-center justify-between w-full px-4 py-1.5
                                text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground/50
                                hover:text-primary transition-all group"
                  >
                    <span>{category.category}</span>
                    <Icon
                      icon="ph:caret-down-bold"
                      className={cn("w-3 h-3 transition-transform duration-300", 
                        expandedCategories.includes(category.category) ? "" : "-rotate-90"
                      )}
                    />
                  </button>
                  
                  <div className={cn("space-y-1", expandedCategories.includes(category.category) ? "block" : "hidden")}>
                    {category.items.map((item) => {
                      const isActive = router.pathname === item.url;
                      return (
                        <Link
                          key={item.url}
                          href={item.url}
                          onClick={async () => {
                            if (item.url === "/announcements" && (item.unreadCount ?? 0) > 0) {
                              await markAllNotificationsAsRead();
                            }
                            if (isMobile) setNavbarOpen(false);
                          }}
                          className={cn(
                            "group flex items-center justify-between px-4 py-3 rounded-2xl text-[0.85rem] font-bold transition-all duration-300 relative",
                            isActive 
                              ? "bg-primary text-primary-foreground shadow-2xl shadow-primary/30" 
                              : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-primary"
                          )}
                        >
                          <div className="flex items-center space-x-4">
                            <Icon icon={item.icon} className={cn("text-2xl transition-transform duration-300 group-hover:scale-110", isActive ? "text-primary-foreground" : "group-hover:text-primary")} />
                            <span>{item.title}</span>
                          </div>
                          {(item.unreadCount ?? 0) > 0 && (
                            <Badge className={cn("h-5 min-w-[1.25rem] px-1 justify-center rounded-full text-[0.6rem] font-black border-none", 
                              isActive ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground")}>
                              {item.unreadCount}
                            </Badge>
                          )}
                          {isActive && (
                            <motion.div layoutId="activeNav" className="absolute left-1 h-6 w-1 rounded-full bg-primary-foreground/50" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </ScrollArea>

          {/* USER FOOTER - Desktop Only */}
          <div className="p-6 mt-auto hidden lg:block">
            <div className="bg-sidebar-accent/50 rounded-[2rem] p-6 border border-sidebar-border backdrop-blur-md group hover:border-primary/20 transition-all duration-500">
              <div className="flex items-center space-x-4">
                <div className="relative h-14 w-14 shrink-0 flex items-center justify-center bg-sidebar-accent rounded-2xl ring-2 ring-primary/10 shadow-lg group-hover:scale-105 transition-transform duration-500 overflow-hidden">
                  {avatarImage ? (
                    <img src={avatarImage} alt="User" className="h-full w-full object-cover" />
                  ) : (
                    <Icon icon="ph:user-bold" className="text-2xl text-primary/40" />
                  )}
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-green-500 border-4 border-sidebar" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black truncate leading-none mb-1.5 capitalize">{session.user.firstName} {session.user.lastName}</p>
                  <p className="text-[0.6rem] text-primary/70 truncate uppercase tracking-widest font-black">{session.user.role}</p>
                </div>
              </div>
              <button 
                onClick={handleSignOut}
                className="mt-6 w-full flex items-center justify-center px-4 py-3 rounded-2xl bg-destructive/5 hover:bg-destructive text-destructive hover:text-destructive-foreground text-[0.65rem] font-black uppercase tracking-widest transition-all duration-300 border border-destructive/10"
              >
                <Icon icon="ph:sign-out-bold" className="mr-2 text-lg" />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
          
          {/* HEADER - Mobile Only */}
          <header className="h-24 shrink-0 flex items-center justify-between px-8 bg-background/60 backdrop-blur-2xl border-b border-border/50 z-50 lg:hidden">
            <div className="flex items-center space-x-6">
              <button
                ref={toggleButtonRef}
                onClick={() => setNavbarOpen(!navbarOpen)}
                className="p-3 rounded-2xl bg-muted/50 text-foreground border border-border hover:bg-muted transition-all active:scale-95"
              >
                <Icon icon="ph:list-bold" className="text-2xl" />
              </button>
              
              <div className="flex flex-col">
                <h2 className="text-xl font-black tracking-tighter capitalize leading-none mb-1">
                  {router.pathname === "/" ? "Dashboard" : router.pathname.split('/').pop()?.replace(/-/g, ' ')}
                </h2>
                <p className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest">
                  Live Hub
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 md:space-x-3">
               <button onClick={() => setCommandOpen(true)} className="h-10 w-10 rounded-xl bg-muted/50 flex items-center justify-center text-muted-foreground border border-border active:scale-95 transition-all">
                  <Icon icon="ph:magnifying-glass-bold" className="text-xl" />
               </button>
               <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center overflow-hidden ring-2 ring-primary/20">
                  {avatarImage ? (
                     <img src={avatarImage} alt="User" className="h-full w-full object-cover" />
                  ) : (
                     <Icon icon="ph:user-bold" className="text-lg text-primary/40" />
                  )}
               </div>
               <button 
                 onClick={handleSignOut}
                 className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center text-destructive border border-destructive/20 active:scale-95 transition-all"
                 title="Sign Out"
               >
                 <Icon icon="ph:sign-out-bold" className="text-xl" />
               </button>
            </div>
          </header>

          {/* PAGE CONTENT */}
          <main className="flex-1 overflow-y-auto p-8 lg:p-14 scroll-smooth">
            <div className="w-full h-full max-w-[1600px] mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={router.pathname}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          {/* Ambient Background Glows */}
          <div className="fixed top-0 right-0 -z-10 h-[500px] w-[500px] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
          <div className="fixed bottom-0 left-0 -z-10 h-[500px] w-[500px] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />
        </div>
      </div>
      <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} />
    </ErrorBoundary>
  );
}

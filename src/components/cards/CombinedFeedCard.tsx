// src/components/cards/CombinedFeedCard.tsx
"use client";

import React, { useState, useMemo } from "react";
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { ExtendedAnnouncement } from "@/types/ExtendedAnnouncement";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@iconify/react";
import { useSidebarNotifications } from "@/hooks/useSidebarNotifications";
import { NotificationListCard } from "@/components/NotificationCard";
import { cn } from "@/lib/utils";

type FeedTab = "announcements" | "notifications";

function stripHTML(html: string): string {
  if (typeof window !== "undefined") {
    const div = document.createElement("div");
    div.innerHTML = html;
    return div.textContent || div.innerText || "";
  }
  return html.replace(/<[^>]+>/g, "");
}

const CombinedFeedCard: React.FC = () => {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<FeedTab>("notifications");

  // Fetch Announcements
  const { data: announcementData, isLoading: announcementsLoading } = useSWR("/api/announcements", defaultFetcher, {
    refreshInterval: 60000,
  });
  const announcements: ExtendedAnnouncement[] = Array.isArray(announcementData) 
    ? announcementData 
    : (announcementData?.announcements || []);
  
  const recentAnnouncements = announcements
    .filter(a => !a.archived)
    .slice(0, 4);

  // Fetch Notifications
  const { notifications, markNotificationAsRead, loading: notificationsLoading } = useSidebarNotifications();
  const recentNotifications = useMemo(() => {
    return [...notifications]
      .sort((a, b) => new Date(b.createdAt).valueOf() - new Date(a.createdAt).valueOf())
      .slice(0, 5);
  }, [notifications]);

  async function handleClickNotification(notif: any) {
    if (!notif.isRead) {
      await markNotificationAsRead(notif.id);
    }
    if (notif.targetUrl) {
      window.location.href = notif.targetUrl;
    }
  }

  return (
    <Card className="overflow-hidden border border-border bg-card/40 backdrop-blur-xl rounded-3xl md:rounded-[2.5rem] shadow-2xl flex flex-col min-h-[550px] md:min-h-[600px] transition-all duration-500">
      {/* Header with Custom Tabs */}
      <div className="p-6 md:p-8 pb-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6 mb-6 md:mb-8">
          <div className="space-y-1">
            <h2 className="text-2xl md:text-3xl font-black tracking-tighter">Live Feed</h2>
            <p className="text-[0.65rem] font-black text-muted-foreground uppercase tracking-[0.3em]">
              {activeTab === "notifications" ? "Your daily activity stream" : "Official company broadcasts"}
            </p>
          </div>
          
          <div className="flex p-1 rounded-xl md:rounded-2xl bg-muted/40 border border-border/50 h-12 md:h-14 items-center relative">
            <button
              onClick={() => setActiveTab("notifications")}
              className={cn(
                "relative z-10 px-4 md:px-6 h-full rounded-lg md:rounded-xl text-[0.65rem] md:text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2",
                activeTab === "notifications" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon icon="ph:bell-simple-bold" className="text-lg" />
              Notifications
              {notifications.filter(n => !n.isRead).length > 0 && (
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              )}
              {activeTab === "notifications" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-card rounded-xl border border-border/50 shadow-lg shadow-primary/5 -z-10"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </button>
            <button
              onClick={() => setActiveTab("announcements")}
              className={cn(
                "relative z-10 px-4 md:px-6 h-full rounded-lg md:rounded-xl text-[0.65rem] md:text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2",
                activeTab === "announcements" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon icon="ph:megaphone-simple-bold" className="text-lg" />
              Announcements
              {activeTab === "announcements" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-card rounded-xl border border-border/50 shadow-lg shadow-primary/5 -z-10"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </button>
          </div>
        </div>
      </div>

      <CardContent className="flex-1 p-6 md:p-8 pt-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
            className="h-full"
          >
            {activeTab === "notifications" ? (
              <div className="space-y-4">
                {notificationsLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-2xl" />
                  ))
                ) : recentNotifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/30">
                    <Icon icon="ph:notification-bold" className="text-6xl mb-4" />
                    <span className="text-[0.7rem] font-black uppercase tracking-[0.3em]">No New Updates</span>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {recentNotifications.map((notif) => (
                      <NotificationListCard
                        key={notif.id}
                        title={notif.message}
                        time={notif.createdAt}
                        isNew={!notif.isRead}
                        onClick={() => handleClickNotification(notif)}
                      />
                    ))}
                    <div className="pt-4">
                      <Link href="/announcements?tab=notifications">
                        <Button variant="ghost" className="w-full h-12 md:h-14 rounded-xl md:rounded-2xl border border-dashed border-border hover:border-primary/50 hover:bg-primary/5 text-[0.6rem] md:text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-all">
                          View All Notifications
                          <Icon icon="ph:arrow-right-bold" className="ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {announcementsLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-2xl" />
                  ))
                ) : recentAnnouncements.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/30">
                    <Icon icon="ph:megaphone-slash-bold" className="text-6xl mb-4" />
                    <span className="text-[0.7rem] font-black uppercase tracking-[0.3em]">No Announcements</span>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {recentAnnouncements.map((a) => (
                      <Link key={a.id} href={`/announcements/${a.id}`}>
                        <div className="group p-6 rounded-[2rem] border border-border bg-muted/20 hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 relative overflow-hidden">
                          {a.pinned && (
                             <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
                          )}
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-black text-sm tracking-tight group-hover:text-primary transition-colors">{a.title}</h4>
                            <span className="text-[0.6rem] font-bold text-muted-foreground uppercase">{new Date(a.dateCreated).toLocaleDateString()}</span>
                          </div>
                          <p className="text-xs text-muted-foreground font-medium leading-relaxed line-clamp-1">
                            {stripHTML(a.text)}
                          </p>
                        </div>
                      </Link>
                    ))}
                    <div className="pt-4">
                      <Link href="/announcements">
                        <Button variant="ghost" className="w-full h-12 md:h-14 rounded-xl md:rounded-2xl border border-dashed border-border hover:border-primary/50 hover:bg-primary/5 text-[0.6rem] md:text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-all">
                          View All Announcements
                          <Icon icon="ph:arrow-square-out-bold" className="ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </CardContent>
    </Card>
  );
};

export default CombinedFeedCard;

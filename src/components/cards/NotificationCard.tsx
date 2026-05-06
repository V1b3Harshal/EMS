// src/components/cards/NotificationCard.tsx
"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useSidebarNotifications } from "@/hooks/useSidebarNotifications";
import { NotificationListCard } from "@/components/NotificationCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@iconify/react";

export default function NotificationCard() {
  const { notifications, markNotificationAsRead, loading } = useSidebarNotifications();

  const recentNotifications = [...notifications]
    .sort((a, b) => new Date(b.createdAt).valueOf() - new Date(a.createdAt).valueOf())
    .slice(0, 5);

  async function handleClickNotification(notif: any) {
    if (!notif.isRead) {
      await markNotificationAsRead(notif.id);
    }
    if (notif.targetUrl) {
      window.location.href = notif.targetUrl;
    }
  }

  return (
    <Card className="overflow-hidden border border-border bg-card/50 backdrop-blur-md rounded-[2.5rem] shadow-xl min-h-[500px] flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between p-8 pb-4">
        <div className="space-y-1">
          <CardTitle className="text-xl font-black tracking-tight text-foreground">Notifications</CardTitle>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">Your daily activity feed</p>
        </div>
        <Link href="/announcements?tab=notifications">
          <Button variant="ghost" size="icon" className="rounded-2xl hover:bg-primary/5 text-primary">
            <Icon icon="ph:arrow-square-out-bold" className="text-2xl" />
          </Button>
        </Link>
      </CardHeader>
      
      <CardContent className="flex-1 p-8 pt-4 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-muted/20 border border-border/50">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : recentNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground opacity-50">
             <Icon icon="ph:notification-bold" className="text-5xl mb-4" />
             <p className="text-sm font-bold uppercase tracking-widest">Inbox Zero</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentNotifications.map((notif) => (
              <NotificationListCard
                key={notif.id}
                title={notif.message}
                time={notif.createdAt}
                isNew={!notif.isRead}
                onClick={() => handleClickNotification(notif)}
              />
            ))}
          </div>
        )}
      </CardContent>

      <div className="p-8 pt-0 mt-auto">
         <Link href="/announcements?tab=notifications" className="block">
            <Button variant="secondary" className="w-full rounded-2xl h-12 text-xs font-black uppercase tracking-[0.2em] bg-muted/50 hover:bg-primary hover:text-primary-foreground transition-all">
              View All History
            </Button>
         </Link>
      </div>
    </Card>
  );
}

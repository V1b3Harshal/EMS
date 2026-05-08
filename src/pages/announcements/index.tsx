
import Head from "next/head";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { sileo } from "sileo";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/router";
import { Icon } from "@iconify/react";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
  useSidebarNotifications,
  NotificationItem,
} from "@/hooks/useSidebarNotifications";
import { NotificationListCard } from "@/components/NotificationCard";
import { SearchBarAndFilter } from "@/components/SearchBarAndFilter";
import { ExtendedAnnouncement } from "@/types/ExtendedAnnouncement";
import { AnnouncementsGrid } from "@/components/AnnouncementsGrid";

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerSession(context.req, context.res, authOptions);
  if (!session) {
    return { redirect: { destination: "/404", permanent: false } };
  }

  const userRole = session.user.role;
  const announcements = await prisma.announcement.findMany({
    where: {
      OR: [{ roleTargets: { has: userRole } }, { roleTargets: { equals: [] } }],
    },
    orderBy: [{ pinned: "desc" }, { dateCreated: "desc" }],
  });

  return {
    props: {
      initialAnnouncements: JSON.parse(JSON.stringify(announcements)) as ExtendedAnnouncement[],
    },
  };
};

export default function AnnouncementsIndex({
  initialAnnouncements,
}: {
  initialAnnouncements: ExtendedAnnouncement[];
}) {
  const { data: session } = useSession();
  const router = useRouter();
  const [announcements, setAnnouncements] = useState<ExtendedAnnouncement[]>(initialAnnouncements);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  const { notifications, markNotificationAsRead } = useSidebarNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = useCallback(async () => {
    try {
      await fetch("/api/notifications/markAllRead", { method: "PATCH" });
      notifications.forEach((n) => { if (!n.isRead) markNotificationAsRead(n.id); });
      sileo.success({
        title: "Notifications Updated",
        description: "All pending notifications have been marked as read."
      });
    } catch (error) {
      sileo.error({
        title: "Update Failed",
        description: "Unable to sync notification status with the server."
      });
    }
  }, [notifications, markNotificationAsRead]);

  const filteredAnnouncements = announcements.filter((a) => {
    const matchesSearch = a.title.toLowerCase().includes(searchTerm.toLowerCase()) || a.text.toLowerCase().includes(searchTerm.toLowerCase());
    if (showPinnedOnly && !a.pinned) return false;
    if (!showArchived && a.archived) return false;
    return matchesSearch;
  });

  async function handlePinToggle(a: ExtendedAnnouncement) {
    try {
      setLoading(true);
      await fetch("/api/announcements/pin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: a.id, pinned: !a.pinned }),
      });
      setAnnouncements((prev) => prev.map((ann) => (ann.id === a.id ? { ...ann, pinned: !ann.pinned } : ann)));
    } finally { setLoading(false); }
  }

  async function handleDeleteAnnouncement(id: string) {
    try {
      setLoading(true);
      await fetch("/api/announcements/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcementID: id }),
      });
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } finally { setLoading(false); }
  }

  const [selectedTab, setSelectedTab] = useState("announcements");
  useEffect(() => {
    if (router.query.tab && typeof router.query.tab === "string") setSelectedTab(router.query.tab);
  }, [router.query.tab]);

  const userRole = session?.user.role || "";

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Head>
        <title>EMS | Communications</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter">Announcements & Notifications</h1>
          <p className="text-sm md:text-base text-muted-foreground font-medium">Internal company broadcasts and system activity.</p>
        </div>
        {(userRole === "HR" || userRole === "ADMIN") && (
          <Link href="/announcements/new">
            <Button size="lg" className="rounded-2xl font-black uppercase tracking-widest text-xs h-12 shadow-lg shadow-primary/20">
              <Icon icon="ph:plus-bold" className="mr-2" />
              Create Update
            </Button>
          </Link>
        )}
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-8">
        <TabsList className="bg-muted/50 p-1 md:p-1.5 rounded-2xl border border-border flex h-auto w-fit max-w-full overflow-x-auto no-scrollbar">
          <TabsTrigger value="announcements" className="rounded-xl px-4 md:px-6 py-2 md:py-2.5 text-[0.65rem] md:text-sm font-black uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all">
            Announcements
          </TabsTrigger>
          <TabsTrigger value="notifications" className="rounded-xl px-4 md:px-6 py-2 md:py-2.5 text-[0.65rem] md:text-sm font-black uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all flex items-center gap-2">
            Notifications
            {unreadCount > 0 && <Badge className="h-5 min-w-[1.25rem] px-1 justify-center bg-accent text-accent-foreground border-none font-black text-[0.6rem]">{unreadCount}</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="announcements" className="space-y-8 mt-0 focus-visible:outline-none">
          <div className="bg-card border border-border p-6 md:p-8 rounded-3xl md:rounded-[2.5rem] shadow-xl space-y-6">
            <SearchBarAndFilter
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              showPinnedOnly={showPinnedOnly}
              setShowPinnedOnly={setShowPinnedOnly}
              showArchived={showArchived}
              setShowArchived={setShowArchived}
              onClearAll={undefined}
              isLoading={loading}
              className="border-none p-0"
            />
          </div>

          <div className="min-h-[400px]">
            {filteredAnnouncements.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 md:p-20 bg-muted/20 rounded-3xl md:rounded-[2.5rem] border-2 border-dashed border-border">
                <Icon icon="ph:megaphone-simple-dashed-bold" className="text-6xl text-muted-foreground/30 mb-4" />
                <h3 className="text-xl font-black tracking-tight">No updates found</h3>
                <p className="text-muted-foreground font-medium">Try adjusting your filters or search term.</p>
              </div>
            ) : (
              <AnnouncementsGrid
                announcements={filteredAnnouncements}
                onPinToggle={(userRole === "HR" || userRole === "ADMIN") ? handlePinToggle : undefined}
                onDelete={(userRole === "HR" || userRole === "ADMIN") ? handleDeleteAnnouncement : undefined}
                loading={loading}
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="mt-0 focus-visible:outline-none">
          <div className="bg-card border border-border rounded-3xl md:rounded-[2.5rem] shadow-xl overflow-hidden">
            <div className="p-6 md:p-8 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                    <Icon icon="ph:bell-simple-bold" className="text-2xl" />
                 </div>
                 <h3 className="text-xl font-black tracking-tight">Recent Notifications</h3>
              </div>
              {unreadCount > 0 && (
                <Button variant="ghost" onClick={handleMarkAllRead} className="rounded-xl font-black uppercase tracking-widest text-[0.65rem] text-primary hover:bg-primary/10">
                  Mark all as read
                </Button>
              )}
            </div>

            <div className="divide-y divide-border">
              {notifications.length === 0 ? (
                <div className="p-20 text-center text-muted-foreground">
                  <p className="font-bold">No notifications to display.</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <NotificationListCard
                    key={notif.id}
                    title={notif.message}
                    time={notif.createdAt}
                    isNew={!notif.isRead}
                    onClick={() => {
                      markNotificationAsRead(notif.id);
                      if (notif.targetUrl) router.push(notif.targetUrl);
                    }}
                  />
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

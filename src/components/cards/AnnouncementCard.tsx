// src/components/cards/AnnouncementCard.tsx
"use client";

import React, { useState } from "react";
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import CustomPagination from "@/components/ui/Paginationn";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { ExtendedAnnouncement } from "@/types/ExtendedAnnouncement";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@iconify/react";

type TabType = "latest" | "pinned" | "archived";

const ITEMS_PER_PAGE = 3;

function stripHTML(html: string): string {
  if (typeof window !== "undefined") {
    const div = document.createElement("div");
    div.innerHTML = html;
    return div.textContent || div.innerText || "";
  }
  return html.replace(/<[^>]+>/g, "");
}

const AnnouncementCard: React.FC = () => {
  const { data: session } = useSession();
  const userRole = session?.user?.role || "";

  const { data, isLoading, mutate } = useSWR("/api/announcements", defaultFetcher, {
    refreshInterval: 60000, // Poll every 60s, SWR handles background updates
  });

  const announcements: ExtendedAnnouncement[] = Array.isArray(data) 
    ? data 
    : (data?.announcements || []);

  const [selectedTab, setSelectedTab] = useState<TabType>("latest");
  const [latestPage, setLatestPage] = useState<number>(1);
  const [pinnedPage, setPinnedPage] = useState<number>(1);
  const [archivedPage, setArchivedPage] = useState<number>(1);

  const getAnnouncementsForTab = (tab: TabType) => {
    if (tab === "latest") return announcements.filter((a) => !a.archived && !a.pinned);
    if (tab === "pinned") return announcements.filter((a) => a.pinned && !a.archived);
    if (tab === "archived") return announcements.filter((a) => a.archived);
    return [];
  };

  const latestData = getAnnouncementsForTab("latest");
  const totalLatestPages = Math.ceil(latestData.length / ITEMS_PER_PAGE);
  const paginatedLatestData = latestData.slice((latestPage - 1) * ITEMS_PER_PAGE, latestPage * ITEMS_PER_PAGE);

  const pinnedData = getAnnouncementsForTab("pinned");
  const totalPinnedPages = Math.ceil(pinnedData.length / ITEMS_PER_PAGE);
  const paginatedPinnedData = pinnedData.slice((pinnedPage - 1) * ITEMS_PER_PAGE, pinnedPage * ITEMS_PER_PAGE);

  const archivedData = getAnnouncementsForTab("archived");
  const totalArchivedPages = Math.ceil(archivedData.length / ITEMS_PER_PAGE);
  const paginatedArchivedData = archivedData.slice((archivedPage - 1) * ITEMS_PER_PAGE, archivedPage * ITEMS_PER_PAGE);

  const handlePinToggle = async (announcement: ExtendedAnnouncement) => {
    // Optimistic UI update
    const updatedAnnouncements = announcements.map(a => 
      a.id === announcement.id ? { ...a, pinned: !a.pinned } : a
    );
    mutate({ announcements: updatedAnnouncements }, false);

    try {
      const res = await fetch("/api/announcements/pin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: announcement.id, pinned: !announcement.pinned }),
      });
      if (!res.ok) throw new Error("Failed to update pin state");
      mutate();
    } catch (error) {
      console.error(error);
      mutate();
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    // Optimistic UI update
    const updatedAnnouncements = announcements.filter(a => a.id !== id);
    mutate({ announcements: updatedAnnouncements }, false);

    try {
      const res = await fetch("/api/announcements/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcementID: id }),
      });
      if (!res.ok) throw new Error("Failed to delete announcement");
      mutate();
    } catch (error) {
      console.error(error);
      mutate();
    }
  };

  const renderAnnouncementItem = (a: ExtendedAnnouncement) => {
    const plainText = stripHTML(a.text);
    
    return (
      <motion.div
        key={a.id}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 10 }}
        className="group p-6 rounded-3xl border border-border bg-card hover:border-primary/20 hover:bg-primary/5 transition-all duration-300 relative overflow-hidden"
      >
        {a.pinned && (
           <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
        )}

        <div className="flex justify-between items-start mb-2">
          <div className="space-y-1">
             <h3 className="font-bold text-sm tracking-tight text-foreground group-hover:text-primary transition-colors">{a.title}</h3>
             <div className="flex items-center space-x-2 text-[0.6rem] font-black text-muted-foreground uppercase tracking-widest">
                <Icon icon="ph:calendar-blank-bold" />
                <span>{new Date(a.dateCreated).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
             </div>
          </div>
          {(userRole === "HR" || userRole === "ADMIN") && (
            <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="icon" onClick={() => handlePinToggle(a)} className="h-8 w-8 rounded-xl hover:bg-primary/10 text-primary">
                <Icon icon={a.pinned ? "ph:push-pin-fill" : "ph:push-pin-bold"} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleDeleteAnnouncement(a.id)} className="h-8 w-8 rounded-xl hover:bg-destructive/10 text-destructive">
                <Icon icon="ph:trash-bold" />
              </Button>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground font-medium leading-relaxed line-clamp-2 mb-4">
          {plainText}
        </p>

        <div className="flex justify-end">
          <Link href={`/announcements/${a.id}`}>
            <Button variant="link" className="h-auto p-0 text-xs font-bold uppercase tracking-widest text-primary hover:no-underline hover:translate-x-1 transition-all">
              Details <Icon icon="ph:arrow-right-bold" className="ml-1" />
            </Button>
          </Link>
        </div>
      </motion.div>
    );
  };

  return (
    <Card className="overflow-hidden border border-border bg-card/50 backdrop-blur-md rounded-[2.5rem] shadow-xl flex flex-col min-h-[500px]">
      <CardHeader className="p-8 pb-4">
        <div className="space-y-1 mb-6">
          <CardTitle className="text-xl font-black tracking-tight text-foreground">Announcements</CardTitle>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">Official communications</p>
        </div>
        
        <Tabs value={selectedTab} onValueChange={(val) => setSelectedTab(val as TabType)} className="w-full">
          <TabsList className="grid w-full grid-cols-3 p-1 rounded-2xl bg-muted/50 border border-border h-12">
            <TabsTrigger value="latest" className="rounded-xl text-[0.65rem] font-black uppercase tracking-widest data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm">Latest</TabsTrigger>
            <TabsTrigger value="pinned" className="rounded-xl text-[0.65rem] font-black uppercase tracking-widest data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm">Pinned</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-xl text-[0.65rem] font-black uppercase tracking-widest data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm">Archived</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      
      <CardContent className="flex-1 p-8 pt-4">
        <div className="min-h-[280px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-[2rem]" />
                ))
              ) : getAnnouncementsForTab(selectedTab).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/50">
                   <Icon icon="ph:envelope-open-bold" className="text-5xl mb-4" />
                   <p className="text-sm font-bold uppercase tracking-widest">Nothing to show</p>
                </div>
              ) : (
                (selectedTab === "latest" ? paginatedLatestData : 
                 selectedTab === "pinned" ? paginatedPinnedData : 
                 paginatedArchivedData).map(renderAnnouncementItem)
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex flex-col space-y-6">
          <div className="flex justify-center">
            {selectedTab === "latest" && totalLatestPages > 1 && (
              <CustomPagination currentPage={latestPage} totalPages={totalLatestPages} onPageChange={setLatestPage} />
            )}
            {selectedTab === "pinned" && totalPinnedPages > 1 && (
              <CustomPagination currentPage={pinnedPage} totalPages={totalPinnedPages} onPageChange={setPinnedPage} />
            )}
            {selectedTab === "archived" && totalArchivedPages > 1 && (
              <CustomPagination currentPage={archivedPage} totalPages={totalArchivedPages} onPageChange={setArchivedPage} />
            )}
          </div>

          <Link href="/announcements" className="block">
            <Button variant="secondary" className="w-full rounded-2xl h-12 text-xs font-black uppercase tracking-[0.2em] bg-muted/50 hover:bg-primary hover:text-primary-foreground transition-all">
              Enter Bulletin Board
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default AnnouncementCard;

// src/components/NotificationListener.tsx
"use client";

import { useEffect, useRef } from "react";
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";
import { sileo } from "sileo";
import { useRouter } from "next/router";

interface NotificationItem {
  id: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  targetUrl?: string;
}

export function NotificationListener() {
  const router = useRouter();
  const seenIds = useRef<Set<string>>(new Set());

  const { data } = useSWR("/api/notifications?onlyUnread=true", defaultFetcher, {
    refreshInterval: 15000,
  });

  const notifications: NotificationItem[] = data?.notifications || [];

  useEffect(() => {
    notifications.forEach((notif) => {
      if (!seenIds.current.has(notif.id)) {
        seenIds.current.add(notif.id);
        showToast(notif);
      }
    });
  }, [notifications]);

  async function markNotificationAsRead(notificationId: string) {
    try {
      await fetch(`/api/notifications/${notificationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true }),
      });
    } catch (err) {
      console.error("Error marking notification as read:", err);
    }
  }

  function showToast(notif: NotificationItem) {
    const toastId = sileo.action({
      title: "New Notification",
      description: notif.message,
      button: notif.targetUrl ? {
        title: "View",
        onClick: () => {
          markNotificationAsRead(notif.id);
          router.push(notif.targetUrl!);
          sileo.dismiss(toastId);
        },
      } : {
        title: "Dismiss",
        onClick: () => {
          markNotificationAsRead(notif.id);
          sileo.dismiss(toastId);
        },
      }
    });
  }

  return null;
}

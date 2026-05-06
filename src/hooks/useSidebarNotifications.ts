// src/hooks/useSidebarNotifications.ts
import useSWR from "swr";
import { defaultFetcher } from "@/lib/fetcher";

export interface NotificationItem {
  id: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  targetUrl?: string;
}

interface NotificationResponse {
  notifications: NotificationItem[];
}

export function useSidebarNotifications() {
  // Use SWR for automatic polling (if needed), deduplication, and caching
  const { data, error, mutate, isLoading } = useSWR<NotificationResponse>(
    "/api/notifications?onlyUnread=false",
    defaultFetcher,
    {
      refreshInterval: 30000, // Poll every 30s instead of 10s (saves network)
      revalidateOnFocus: true,
      dedupingInterval: 2000,
    }
  );

  const notifications = data?.notifications || [];

  // Mark a single notification as read with Optimistic UI update
  async function markNotificationAsRead(userNotificationId: string) {
    if (!data) return;

    // Optimistic Update
    const updatedNotifications = notifications.map((n) =>
      n.id === userNotificationId ? { ...n, isRead: true } : n
    );
    
    mutate({ ...data, notifications: updatedNotifications }, false);

    try {
      const res = await fetch(`/api/notifications/${userNotificationId}`, {
        method: "PATCH",
      });
      if (!res.ok) throw new Error("Failed to mark notification as read");
      
      // Final revalidation
      mutate();
    } catch (err) {
      console.error("Error marking notification as read:", err);
      // Rollback on error
      mutate();
    }
  }

  // Mark all as read with Optimistic UI update
  async function markAllNotificationsAsRead() {
    if (!data) return;

    // Optimistic Update
    const updatedNotifications = notifications.map((n) => ({ ...n, isRead: true }));
    mutate({ ...data, notifications: updatedNotifications }, false);

    try {
      const res = await fetch("/api/notifications/markAllRead", {
        method: "PATCH",
      });
      if (!res.ok) throw new Error("Failed to mark all as read");
      
      mutate();
    } catch (err) {
      console.error("Error marking all as read:", err);
      mutate();
    }
  }

  return {
    notifications,
    loading: isLoading,
    error,
    fetchNotifications: mutate,
    markNotificationAsRead,
    markAllNotificationsAsRead,
  };
}

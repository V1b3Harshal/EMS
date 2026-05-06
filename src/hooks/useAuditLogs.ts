// src/hooks/useAuditLogs.ts

import { useCallback, useState } from "react";

/** Adjust this interface to match your actual audit log fields */
export interface AuditLogEntry {
  id: string;
  action: string;
  performedBy: string;
  userUsername: string;
  targetUsername: string;
  datePerformed: string;
  details: string;
  user: {
    username: string;
    firstName: string;
    lastName: string;
  };
}

interface UseAuditLogsReturn {
  /** Stored audit logs in local state */
  auditLogs: AuditLogEntry[];

  /** Whether logs are currently being fetched from the server */
  isLoading: boolean;

  /** Any error messages from the fetch operation */
  error: string | null;

  /** Total number of logs available in registry */
  totalLogs: number;

  /** Function to fetch audit logs with pagination support */
  fetchAuditLogs: (username: string, page?: number, limit?: number) => Promise<void>;
}

/**
 * Custom hook to handle fetching audit logs for a particular user with pagination support.
 */
export function useAuditLogs(): UseAuditLogsReturn {
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [totalLogs, setTotalLogs] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchAuditLogs = useCallback(async (username: string, page: number = 1, limit: number = 10) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/users/user/${username}/auditLogs?page=${page}&limit=${limit}`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch audit logs from registry protocol");
      }

      const data = await response.json();
      
      // Assuming API returns { data: AuditLogEntry[], total: number }
      setAuditLogs(data.data || []);
      setTotalLogs(data.total || 0);
    } catch (err: any) {
      setError(err.message || "Error synchronizing audit artifacts");
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    auditLogs,
    totalLogs,
    isLoading,
    error,
    fetchAuditLogs,
  };
}

// hooks/useAttendanceMarking.ts
import { useState, useMemo } from 'react';
import useSWR from 'swr';
import { formatToIST } from '@/lib/timezone';
import { sileo } from 'sileo';
import { defaultFetcher } from '@/lib/fetcher';

interface AttendanceStatus {
  checkedIn: boolean;
  checkedOut: boolean;
  checkInTime: string | null;
  checkOutTime: string | null;
}

export const useAttendanceMarking = (username: string, onAttendanceMarked?: () => void) => {
  const [loading, setLoading] = useState(false);

  // 1. Unified Status Fetching
  const { data, mutate } = useSWR(
    username ? `/api/attendance/status?username=${username}` : null,
    defaultFetcher,
    {
      refreshInterval: 10000, // Keep status fresh every 10s
      revalidateOnFocus: true,
    }
  );

  const attendanceStatus: AttendanceStatus = useMemo(() => {
    return {
      checkedIn: !!data?.checkedIn,
      checkedOut: !!data?.checkedOut,
      checkInTime: data?.checkInTime || null,
      checkOutTime: data?.checkOutTime || null,
    };
  }, [data]);

  // 2. High-Speed Location Acquisition
  const getCurrentLocation = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation protocol not supported by this node."));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos),
        (err) => reject(new Error(`Location synchronization failed: ${err.message}`)),
        {
          enableHighAccuracy: true,
          timeout: 15000, // Increased to 15s for high-fidelity signal lock
          maximumAge: 10000, // Allow 10s old cache for faster response
        }
      );
    });
  };

  // 3. Mark Attendance Execution
  const markAttendance = async (action: 'checkin' | 'checkout') => {
    if (!username) return;
    setLoading(true);

    const protocolExecution = (async () => {
      try {
        const position = await getCurrentLocation();
        const { latitude, longitude, accuracy } = position.coords;

        const response = await fetch(`/api/attendance/${action}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            date: new Date().toISOString().split('T')[0],
            [action === 'checkin' ? 'checkInTime' : 'checkOutTime']: formatToIST(new Date()),
            [action === 'checkin' ? 'checkInLatitude' : 'checkOutLatitude']: latitude,
            [action === 'checkin' ? 'checkInLongitude' : 'checkOutLongitude']: longitude,
            [action === 'checkin' ? 'checkInAccuracy' : 'checkOutAccuracy']: accuracy,
          }),
        });

        const result = await response.json();
        
        if (!response.ok) {
          throw new Error(result.message || `Registry synchronization failed.`);
        }

        // Revalidate local status immediately
        await mutate();
        if (onAttendanceMarked) onAttendanceMarked();
        
        return result;
      } catch (err: any) {
        throw err;
      } finally {
        setLoading(false);
      }
    })();

    sileo.promise(protocolExecution, {
      loading: {
        title: "Synchronizing Presence",
        description: `Authenticating identity artifacts for ${action} protocol...`
      },
      success: {
        title: "Registry Updated",
        description: `Your ${action} timestamp has been securely archived.`
      },
      error: (err: any) => ({
        title: "Protocol Error",
        description: err.message
      })
    });
  };

  // 4. Reset Session (Testing Only)
  const resetAttendance = async () => {
    if (!username) return;
    setLoading(true);

    const protocolExecution = (async () => {
      try {
        const response = await fetch('/api/attendance/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username }),
        });

        if (!response.ok) throw new Error("Failed to clear session artifacts.");

        await mutate();
        if (onAttendanceMarked) onAttendanceMarked();
        return await response.json();
      } catch (err: any) {
        throw err;
      } finally {
        setLoading(false);
      }
    })();

    sileo.promise(protocolExecution, {
      loading: {
        title: "Clearing Registry",
        description: "Purging daily session artifacts for protocol re-testing..."
      },
      success: {
        title: "System Reset",
        description: "Registry cleared. You may now re-initiate the shift protocol."
      },
      error: (err: any) => ({
        title: "Reset Failure",
        description: err.message
      })
    });
  };

  return {
    markAttendance,
    resetAttendance,
    loading,
    attendanceStatus,
    revalidate: mutate,
  };
};

// src/lib/fetcher.ts
import axios from 'axios';

export const fetcher = (url: string) => axios.get(url).then((res) => res.data);

/**
 * Standard fetcher for SWR that uses the native fetch API
 */
export const defaultFetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error('An error occurred while fetching the data.');
    // Attach extra info to the error object.
    (error as any).info = await res.json();
    (error as any).status = res.status;
    throw error;
  }
  return res.json();
};

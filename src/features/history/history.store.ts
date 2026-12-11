import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { ssrSafeAsyncStorage } from '@/utils/ssr-storage';

export type ConversionJobStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface RecentJobRecord {
  jobId: string;
  toolId: string;
  toolName: string;
  formatPair: string;
  originalFilename: string;
  outputFilename?: string;
  outputExtension?: string;
  outputSizeBytes?: number;
  localFileUri?: string;
  status: ConversionJobStatus;
  createdAt: string;
  expiresAt?: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface HistoryState {
  recentJobs: RecentJobRecord[];
  toolUsageCounts: Record<string, number>;
  upsertJob: (job: RecentJobRecord) => void;
  removeJob: (jobId: string) => void;
  removeJobsByIds: (jobIds: readonly string[]) => void;
  clearLocalFileUri: (jobId: string) => void;
  clearAllLocalFiles: () => void;
  clearHistory: () => void;
  recordToolUsage: (toolId: string) => void;
}

export const HISTORY_STORE_STORAGE_KEY = 'convera-history-v1';

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      recentJobs: [],
      toolUsageCounts: {},
      upsertJob: (job) =>
        set((state) => {
          const filtered = state.recentJobs.filter((item) => item.jobId !== job.jobId);
          return {
            recentJobs: [job, ...filtered].slice(0, 100),
          };
        }),
      removeJob: (jobId) =>
        set((state) => ({
          recentJobs: state.recentJobs.filter((item) => item.jobId !== jobId),
        })),
      removeJobsByIds: (jobIds) =>
        set((state) => {
          if (jobIds.length === 0) return state;
          const idSet = new Set(jobIds);
          return {
            recentJobs: state.recentJobs.filter((item) => !idSet.has(item.jobId)),
          };
        }),
      clearLocalFileUri: (jobId) =>
        set((state) => ({
          recentJobs: state.recentJobs.map((item) =>
            item.jobId === jobId ? { ...item, localFileUri: undefined } : item,
          ),
        })),
      clearAllLocalFiles: () =>
        set((state) => ({
          recentJobs: state.recentJobs.map((item) => ({
            ...item,
            localFileUri: undefined,
          })),
        })),
      clearHistory: () => set({ recentJobs: [] }),
      recordToolUsage: (toolId) =>
        set((state) => ({
          toolUsageCounts: {
            ...state.toolUsageCounts,
            [toolId]: (state.toolUsageCounts[toolId] ?? 0) + 1,
          },
        })),
    }),
    {
      name: HISTORY_STORE_STORAGE_KEY,
      storage: createJSONStorage(() => ssrSafeAsyncStorage),
    },
  ),
);

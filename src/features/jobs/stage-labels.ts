import type { BackendJobStage } from '@/types/api';

export interface StageMilestone {
  key: string;
  title: string;
}

export const JOB_MILESTONES: readonly StageMilestone[] = [
  { key: 'queued', title: 'Queued' },
  { key: 'processing', title: 'Processing' },
  { key: 'saving', title: 'Saving Output' },
  { key: 'ready', title: 'Ready' },
] as const;

export function getStagePresentation(stage: BackendJobStage): {
  label: string;
  milestoneIndex: number;
} {
  switch (stage) {
    case 'queued':
      return { label: 'Starting...', milestoneIndex: 0 };
    case 'preparing':
      return { label: 'Preparing file...', milestoneIndex: 1 };
    case 'processing':
      return { label: 'Converting...', milestoneIndex: 1 };
    case 'converting':
      return { label: 'Converting pages...', milestoneIndex: 1 };
    case 'compressing':
      return { label: 'Optimizing PDF...', milestoneIndex: 1 };
    case 'finalizing':
      return { label: 'Finishing up...', milestoneIndex: 2 };
    case 'uploading_result':
      return { label: 'Saving file...', milestoneIndex: 2 };
    case 'completed':
      return { label: 'Done', milestoneIndex: 3 };
    case 'failed':
      return { label: 'Failed', milestoneIndex: 1 };
    case 'cancelled':
      return { label: 'Cancelled', milestoneIndex: 0 };
  }
}

export function getStageProgressBand(stage: BackendJobStage): {
  floor: number;
  ceiling: number;
} {
  switch (stage) {
    case 'queued':
      return { floor: 1, ceiling: 12 };
    case 'preparing':
      return { floor: 8, ceiling: 20 };
    case 'processing':
      return { floor: 18, ceiling: 72 };
    case 'converting':
    case 'compressing':
      return { floor: 24, ceiling: 86 };
    case 'finalizing':
      return { floor: 87, ceiling: 92 };
    case 'uploading_result':
      return { floor: 93, ceiling: 98 };
    case 'completed':
      return { floor: 100, ceiling: 100 };
    case 'failed':
    case 'cancelled':
      return { floor: 1, ceiling: 99 };
  }
}

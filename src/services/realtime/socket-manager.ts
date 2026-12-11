import { io, type Socket } from 'socket.io-client';

import { AppConfig } from '@/constants/env';
import { ensureDeviceRegistered } from '@/services/api/api-client';
import { signCanonicalRequest } from '@/services/api/hmac';
import { getOrCreateDeviceIdentity } from '@/services/storage/device-identity';
import type { BackendJobStage } from '@/types/api';

export type SocketConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface JobStageEventPayload {
  jobId: string;
  stage: BackendJobStage;
  message?: string;
  progress?: number;
  timestamp?: string;
}

export interface JobCompletedEventPayload {
  jobId: string;
  stage: 'completed';
  outputFilename?: string;
  outputSizeBytes?: number;
  processingDurationMs?: number;
  expiresAt?: string;
}

export interface JobFailedEventPayload {
  jobId: string;
  stage: 'failed';
  errorCode?: string;
  errorMessage?: string;
  retryable?: boolean;
}

export interface JobCancelledEventPayload {
  jobId: string;
  stage: 'cancelled';
  timestamp?: string;
}

export interface JobSocketHandlers {
  onStage?: (payload: JobStageEventPayload) => void;
  onCompleted?: (payload: JobCompletedEventPayload) => void;
  onFailed?: (payload: JobFailedEventPayload) => void;
  onCancelled?: (payload: JobCancelledEventPayload) => void;
}

class JobSocketManager {
  private socket: Socket | null = null;
  private status: SocketConnectionStatus = 'disconnected';
  private readonly statusListeners = new Set<(status: SocketConnectionStatus) => void>();
  private readonly jobSubscribers = new Map<string, Set<JobSocketHandlers>>();

  getStatus(): SocketConnectionStatus {
    return this.status;
  }

  onStatusChange(listener: (status: SocketConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private setStatus(next: SocketConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const listener of this.statusListeners) {
      listener(next);
    }
  }

  private ensureSocket(): Socket {
    if (this.socket) {
      return this.socket;
    }

    const url = `${AppConfig.apiOrigin}${AppConfig.socketNamespace}`;
    const socket = io(url, {
      transports: ['websocket'],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 10_000,
      auth: (cb) => {
        void (async () => {
          try {
            await ensureDeviceRegistered();
            const identity = await getOrCreateDeviceIdentity();
            const timestamp = String(Date.now());
            const signature = signCanonicalRequest({
              method: 'WS',
              path: '/jobs',
              timestamp,
              rawBody: '',
              signingKey: identity.secretHash,
            });
            cb({
              deviceId: identity.deviceId,
              timestamp,
              signature,
            });
          } catch {
            cb({});
          }
        })();
      },
    });

    socket.on('connect', () => {
      this.setStatus('connected');
      for (const jobId of this.jobSubscribers.keys()) {
        socket.emit('job:subscribe', { jobId });
      }
    });

    socket.on('disconnect', () => {
      this.setStatus('disconnected');
    });

    socket.on('connect_error', () => {
      this.setStatus('disconnected');
    });

    socket.io.on('reconnect_attempt', () => {
      this.setStatus('connecting');
    });

    socket.on('job:stage', (payload: JobStageEventPayload) => {
      if (!payload?.jobId) return;
      for (const handler of this.jobSubscribers.get(payload.jobId) ?? []) {
        handler.onStage?.(payload);
      }
    });

    socket.on('job:completed', (payload: JobCompletedEventPayload) => {
      if (!payload?.jobId) return;
      for (const handler of this.jobSubscribers.get(payload.jobId) ?? []) {
        handler.onCompleted?.(payload);
      }
    });

    socket.on('job:failed', (payload: JobFailedEventPayload) => {
      if (!payload?.jobId) return;
      for (const handler of this.jobSubscribers.get(payload.jobId) ?? []) {
        handler.onFailed?.(payload);
      }
    });

    socket.on('job:cancelled', (payload: JobCancelledEventPayload) => {
      if (!payload?.jobId) return;
      for (const handler of this.jobSubscribers.get(payload.jobId) ?? []) {
        handler.onCancelled?.(payload);
      }
    });

    this.socket = socket;
    return socket;
  }

  subscribeToJob(jobId: string, handlers: JobSocketHandlers): () => void {
    let set = this.jobSubscribers.get(jobId);
    const isNewJobRoom = !set;
    if (!set) {
      set = new Set();
      this.jobSubscribers.set(jobId, set);
    }
    set.add(handlers);

    const socket = this.ensureSocket();
    if (!socket.connected) {
      this.setStatus('connecting');
      socket.connect();
    } else if (isNewJobRoom) {
      socket.emit('job:subscribe', { jobId });
    }

    return () => {
      const current = this.jobSubscribers.get(jobId);
      if (!current) return;
      current.delete(handlers);
      if (current.size === 0) {
        this.jobSubscribers.delete(jobId);
        if (this.socket?.connected) {
          this.socket.emit('job:unsubscribe', { jobId });
        }
      }
      if (this.jobSubscribers.size === 0 && this.socket) {
        this.socket.disconnect();
        this.setStatus('disconnected');
      }
    };
  }

  resubscribeJob(jobId: string): void {
    if (!this.jobSubscribers.has(jobId)) return;
    const socket = this.ensureSocket();
    if (socket.connected) {
      socket.emit('job:subscribe', { jobId });
    } else {
      this.setStatus('connecting');
      socket.connect();
    }
  }
}

export const jobSocketManager = new JobSocketManager();

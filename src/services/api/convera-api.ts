import { apiRequest } from '@/services/api/api-client';
import type {
  BackendJobStatus,
  CancelJobResponseDto,
  CreateJobRequestDto,
  CreateJobResponseDto,
  DeleteJobResponseDto,
  DownloadInfoDto,
  JobDetailDto,
  JobListResponseDto,
  JobPreviewDto,
  ToolCatalogDto,
} from '@/types/api';

export const ConveraApi = {
  getToolCatalog(signal?: AbortSignal) {
    return apiRequest<ToolCatalogDto>('/tools', {
      method: 'GET',
      requiresAuth: false,
      signal,
    });
  },

  createJob(dto: CreateJobRequestDto, idempotencyKey?: string, signal?: AbortSignal) {
    return apiRequest<CreateJobResponseDto>('/jobs', {
      method: 'POST',
      body: dto,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      timeoutMs: 45_000,
      signal,
    });
  },

  getJob(jobId: string, signal?: AbortSignal) {
    return apiRequest<JobDetailDto>(`/jobs/${jobId}`, {
      method: 'GET',
      signal,
    });
  },

  listJobs(
    params?: { limit?: number; cursor?: string; status?: BackendJobStatus },
    signal?: AbortSignal,
  ) {
    const queryParts: string[] = [];
    if (params?.limit) queryParts.push(`limit=${params.limit}`);
    if (params?.cursor) queryParts.push(`cursor=${encodeURIComponent(params.cursor)}`);
    if (params?.status) queryParts.push(`status=${encodeURIComponent(params.status)}`);
    const suffix = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return apiRequest<JobListResponseDto>(`/jobs${suffix}`, {
      method: 'GET',
      signal,
    });
  },

  getDownloadInfo(jobId: string) {
    return apiRequest<DownloadInfoDto>(`/jobs/${jobId}/download`, {
      method: 'GET',
    });
  },

  getJobPreview(
    jobId: string,
    passwordOrOptions?:
      | string
      | { password?: string; fromPage?: number; toPage?: number; upto?: number; signal?: AbortSignal },
    signal?: AbortSignal,
  ) {
    const opts =
      typeof passwordOrOptions === 'string'
        ? { password: passwordOrOptions, signal }
        : { ...(passwordOrOptions ?? {}), signal: passwordOrOptions?.signal ?? signal };

    const fromPage = typeof opts.fromPage === 'number' ? opts.fromPage : 1;
    const toPage =
      typeof opts.toPage === 'number'
        ? opts.toPage
        : typeof opts.upto === 'number'
          ? opts.upto
          : 10;

    if (opts.password && opts.password.length > 0) {
      return apiRequest<JobPreviewDto>(`/jobs/${jobId}/preview`, {
        method: 'POST',
        body: { password: opts.password, from: fromPage, to: toPage, upto: toPage },
        timeoutMs: 45_000,
        signal: opts.signal,
      });
    }
    return apiRequest<JobPreviewDto>(`/jobs/${jobId}/preview?from=${fromPage}&to=${toPage}`, {
      method: 'GET',
      timeoutMs: 45_000,
      signal: opts.signal,
    });
  },

  cancelJob(jobId: string) {
    return apiRequest<CancelJobResponseDto>(`/jobs/${jobId}/cancel`, {
      method: 'POST',
    });
  },

  retryJob(jobId: string) {
    return apiRequest<CreateJobResponseDto>(`/jobs/${jobId}/retry`, {
      method: 'POST',
    });
  },

  deleteJob(jobId: string) {
    return apiRequest<DeleteJobResponseDto>(`/jobs/${jobId}`, {
      method: 'DELETE',
    });
  },
};

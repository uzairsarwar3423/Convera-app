export interface ApiResponseMeta {
  requestId: string;
  timestamp: string;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta: ApiResponseMeta;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

export interface ApiErrorEnvelope {
  success: false;
  error: ApiErrorPayload;
  meta: ApiResponseMeta;
}

export type BackendErrorCode =
  | 'INVALID_SIGNATURE'
  | 'TIMESTAMP_EXPIRED'
  | 'DEVICE_BLOCKED'
  | 'DEVICE_CONFLICT'
  | 'DEVICE_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'VALIDATION_ERROR'
  | 'TOOL_NOT_FOUND'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FORMAT'
  | 'INVALID_FILE_FORMAT'
  | 'STORAGE_ERROR'
  | 'DATABASE_UNAVAILABLE'
  | 'JOB_NOT_FOUND'
  | 'JOB_FORBIDDEN'
  | 'JOB_STATE_CONFLICT'
  | 'INPUT_EXPIRED'
  | 'OUTPUT_EXPIRED'
  | 'RETRY_NOT_ALLOWED'
  | 'QUEUE_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'CORRUPT_INPUT'
  | 'ENCRYPTED_INPUT_UNSUPPORTED'
  | 'PAGE_LIMIT_EXCEEDED'
  | 'NO_TABLES_DETECTED'
  | 'PROCESSING_TIMEOUT'
  | 'CONVERSION_FAILED';

export interface BackendToolSpecDto {
  id: string;
  name: string;
  category: string;
  description: string;
  acceptedExtensions: string[];
  acceptedMimeTypes: string[];
  outputExtension: string;
  minFiles: number;
  maxFiles: number;
  maxPages?: number;
  ocrMaxPages?: number;
  qualityNote?: string;
}

export interface ToolCatalogDto {
  maxFileSizeBytes: number;
  retentionHours: number;
  tools: BackendToolSpecDto[];
}

export interface RegisterDeviceRequestDto {
  deviceId: string;
  secretHash: string;
  platform: 'ios' | 'android' | 'unknown';
  appVersion: string;
}

export interface RegisterDeviceResponseDto {
  deviceId: string;
  registeredAt: string;
  isNew: boolean;
}

export interface UploadedAssetDto {
  fileId: string;
  originalFilename: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  pageCount?: number | null;
  expiresAt: string;
}

export interface CreateJobRequestDto {
  toolId: string;
  inputFileIds: string[];
  options?: Record<string, unknown>;
}

export type BackendJobStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

export type BackendJobStage =
  | 'queued'
  | 'preparing'
  | 'processing'
  | 'converting'
  | 'compressing'
  | 'finalizing'
  | 'uploading_result'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface CreateJobResponseDto {
  jobId: string;
  toolId: string;
  status: BackendJobStatus;
  currentStage: BackendJobStage;
  queuedAt: string;
}

export interface JobDetailDto {
  jobId: string;
  toolId: string;
  status: BackendJobStatus;
  currentStage: BackendJobStage;
  progress?: number | null;
  originalFilename: string;
  inputSizeBytes: number;
  outputFilename?: string | null;
  outputSizeBytes?: number | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  retryCount: number;
  processingDurationMs?: number | null;
  createdAt: string;
  completedAt?: string | null;
  expiresAt: string;
  isExpired: boolean;
}

export interface JobListResponseDto {
  items: JobDetailDto[];
  nextCursor: string | null;
}

export interface DownloadInfoDto {
  downloadUrl: string;
  outputFilename: string;
  mimeType: string;
  sizeBytes: number;
  expiresAt: string;
}

export interface CancelJobResponseDto {
  jobId: string;
  status: 'cancelled' | 'cancelling';
}

export interface DeleteJobResponseDto {
  jobId: string;
  deleted: boolean;
}

export interface PreviewPageDto {
  pageNumber: number;
  url: string;
  path?: string;
  width: number | null;
  height: number | null;
}

export interface JobPreviewDto {
  jobId: string;
  outputFilename: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'pages';
  pageCount: number;
  totalPages: number;
  hasMore?: boolean;
  truncated: boolean;
  pages: PreviewPageDto[];
  expiresAt: string;
}

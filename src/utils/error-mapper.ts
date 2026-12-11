export class ApiClientError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly details?: unknown;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(params: {
    code: string;
    message: string;
    statusCode: number;
    details?: unknown;
    isNetworkError?: boolean;
    isTimeout?: boolean;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.details = params.details;
    this.isNetworkError = Boolean(params.isNetworkError);
    this.isTimeout = Boolean(params.isTimeout);
  }
}

const USER_FRIENDLY_BY_CODE: Record<string, string> = {
  FILE_TOO_LARGE: 'This file exceeds the server upload size limit.',
  UNSUPPORTED_FORMAT: 'This file format is not supported by the selected tool.',
  INVALID_FILE_FORMAT: 'The file content does not match its extension or appears corrupted.',
  CORRUPT_INPUT: 'The uploaded file appears damaged and could not be opened.',
  ENCRYPTED_INPUT_UNSUPPORTED: 'This PDF is password-protected. Unlock it before running this tool.',
  PAGE_LIMIT_EXCEEDED: 'This document has more pages than allowed for this conversion.',
  NO_TABLES_DETECTED: 'No extractable tables were found inside this PDF.',
  RATE_LIMITED: 'Too many requests in a short window. Please wait a moment and try again.',
  TIMESTAMP_EXPIRED: 'Device clock mismatch detected. Check your device date & time settings.',
  INVALID_SIGNATURE: 'Device security signature failed. Try refreshing your request.',
  DEVICE_BLOCKED: 'This device is temporarily restricted from running jobs.',
  INPUT_EXPIRED: 'Source files expired after 24 hours. Please pick and upload your file again.',
  OUTPUT_EXPIRED: 'Converted file expired and was removed after 24 hours.',
  RETRY_NOT_ALLOWED: 'Protect PDF passwords are never saved. Start a new job and re-enter the password.',
  JOB_STATE_CONFLICT: 'This job has already changed state and cannot perform that action.',
  PROCESSING_TIMEOUT: 'Conversion timed out because the document was too complex to finish in 3 minutes.',
  CONVERSION_FAILED: 'Conversion could not be completed cleanly for this document.',
  QUEUE_UNAVAILABLE: 'Conversion workers are temporarily busy. Please retry shortly.',
  STORAGE_ERROR: 'Temporary file storage encountered an error. Please try again.',
  NETWORK_ERROR: 'Unable to reach Convera servers. Check your internet connection and retry.',
  TIMEOUT_ERROR: 'Request timed out. Check your connection and try again.',
};

/**
 * Converts unknown errors or backend error codes into calm, actionable user copy.
 */
export function mapErrorToUserMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiClientError) {
    if (error.isTimeout) {
      return USER_FRIENDLY_BY_CODE.TIMEOUT_ERROR;
    }
    if (error.isNetworkError) {
      return USER_FRIENDLY_BY_CODE.NETWORK_ERROR;
    }
    if (USER_FRIENDLY_BY_CODE[error.code]) {
      return error.code === 'VALIDATION_ERROR' && error.message
        ? error.message
        : USER_FRIENDLY_BY_CODE[error.code];
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

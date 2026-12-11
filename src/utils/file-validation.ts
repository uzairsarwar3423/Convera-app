import type { ToolMetadata } from '@/features/tools/registry';
import { formatFileSize } from '@/utils/formatters';

export const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB baseline limit

export interface PickedLocalFile {
  id: string;
  uri: string;
  name: string;
  extension: string;
  mimeType: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
}

export interface FileValidationResult {
  validFiles: PickedLocalFile[];
  errors: string[];
}

export function extractFileExtension(filename: string): string {
  const clean = filename.split('?')[0] ?? filename;
  const dotIdx = clean.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === clean.length - 1) {
    return '';
  }
  return clean.slice(dotIdx).toLowerCase();
}

export function normalizeMimeType(mime?: string | null): string {
  return (mime ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
}

export function isSupportedFileForTool(
  file: Pick<PickedLocalFile, 'extension' | 'mimeType'>,
  tool: ToolMetadata,
): boolean {
  const ext = file.extension.toLowerCase();
  const mime = normalizeMimeType(file.mimeType);

  if (ext && tool.acceptedExtensions.includes(ext)) {
    return true;
  }

  // Fallback for Android SAF / gallery URIs lacking extension when MIME matches
  if (!ext && mime && tool.acceptedMimeTypes.includes(mime)) {
    return true;
  }

  return false;
}

export function inferExtensionFromMime(mimeType: string): string {
  const normalized = normalizeMimeType(mimeType);
  const map: Record<string, string> = {
    'application/pdf': '.pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
    'application/vnd.ms-powerpoint': '.ppt',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'application/vnd.ms-excel': '.xls',
    'text/csv': '.csv',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/heic': '.heic',
    'image/heif': '.heic',
  };
  return map[normalized] ?? '';
}

/**
 * Validates newly selected files against tool format rules, size caps, duplicates, and max file count.
 */
export function validateSelectedFiles(
  incoming: readonly PickedLocalFile[],
  existing: readonly PickedLocalFile[],
  tool: ToolMetadata,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
): FileValidationResult {
  const validFiles: PickedLocalFile[] = [];
  const errors: string[] = [];

  const maxAllowed = tool.maxFiles;
  const seenKeys = new Set(existing.map((f) => `${f.name.toLowerCase()}::${f.sizeBytes}::${f.uri}`));

  for (const candidate of incoming) {
    if (!candidate.uri) {
      errors.push(`"${candidate.name || 'Selected item'}" could not be read from device storage.`);
      continue;
    }

    if (!isSupportedFileForTool(candidate, tool)) {
      errors.push(
        `"${candidate.name}" has an unsupported format. Accepted: ${tool.acceptedExtensions.join(', ')}.`,
      );
      continue;
    }

    if (typeof candidate.sizeBytes === 'number' && candidate.sizeBytes <= 0) {
      errors.push(`"${candidate.name}" appears empty or corrupted (0 bytes).`);
      continue;
    }

    if (typeof candidate.sizeBytes === 'number' && candidate.sizeBytes > maxFileSizeBytes) {
      errors.push(
        `"${candidate.name}" (${formatFileSize(candidate.sizeBytes)}) exceeds the ${formatFileSize(maxFileSizeBytes)} limit.`,
      );
      continue;
    }

    const dedupeKey = `${candidate.name.toLowerCase()}::${candidate.sizeBytes ?? 'unknown'}::${candidate.uri}`;
    if (seenKeys.has(dedupeKey)) {
      errors.push(`"${candidate.name}" is already selected.`);
      continue;
    }

    if (maxAllowed > 1 && existing.length + validFiles.length >= maxAllowed) {
      errors.push(
        `Maximum of ${maxAllowed} files reached for ${tool.name}.`,
      );
      break;
    }

    seenKeys.add(dedupeKey);
    validFiles.push(candidate);
  }

  return { validFiles, errors };
}

/**
 * Normalizes whitespace and typographic dashes in a user-entered page range.
 */
export function normalizePageRangeString(raw: string): string {
  return raw
    .replace(/[\u2012-\u2015\u2212]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s*,\s*/g, ', ')
    .replace(/^[\s,]+|[\s,]+$/g, '');
}

/**
 * Validates PDF page ranges like "1-3, 5, 8-10" ensuring start <= end and pages >= 1.
 */
export function validatePageRangeString(raw: string): string | null {
  const trimmed = normalizePageRangeString(raw);
  if (!trimmed) {
    return 'Enter at least one page number or range (e.g. 1-3, 5).';
  }
  const RANGE_SYNTAX = /^\d+(-\d+)?(\s*,\s*\d+(-\d+)?)*$/;
  if (!RANGE_SYNTAX.test(trimmed)) {
    return 'Use numbers or ranges separated by commas (e.g. 1-3, 5).';
  }

  for (const segment of trimmed.split(',')) {
    const part = segment.trim();
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1) {
        return 'Page numbers must start at 1 or higher.';
      }
      if (start > end) {
        return `Invalid range "${part}": start page cannot exceed end page.`;
      }
    } else if (Number(part) < 1) {
      return 'Page numbers must start at 1 or higher.';
    }
  }

  return null;
}

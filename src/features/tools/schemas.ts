import { z } from 'zod';

import { normalizePageRangeString, validatePageRangeString } from '@/utils/file-validation';

const safeOutputName = z
  .string()
  .trim()
  .max(120, 'Output filename must be 120 characters or fewer.')
  .refine(
    (val) => val.length === 0 || /^[^/\\:*?"<>|]+$/.test(val),
    'Filename cannot contain / \\ : * ? " < > |',
  );

const optionalPageRange = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    if (!val) return;
    const err = validatePageRangeString(val);
    if (err) {
      ctx.addIssue({ code: 'custom', message: err });
    }
  });

export const toolOptionSchemas = {
  'pdf-to-word': z.object({
    ocrMode: z.enum(['auto', 'force', 'off']),
    outputFilename: safeOutputName,
  }),
  'word-to-pdf': z.object({
    outputFilename: safeOutputName,
  }),
  'pdf-to-ppt': z.object({
    mode: z.enum(['editable', 'images']),
    outputFilename: safeOutputName,
  }),
  'ppt-to-pdf': z.object({
    includeNotes: z.boolean(),
    outputFilename: safeOutputName,
  }),
  'word-to-ppt': z.object({
    splitBy: z.enum(['headings', 'sections']),
    theme: z.enum(['light', 'dark']),
    outputFilename: safeOutputName,
  }),
  'ppt-to-word': z.object({
    includeNotes: z.boolean(),
    includeThumbnails: z.boolean(),
    outputFilename: safeOutputName,
  }),
  'image-to-pdf': z.object({
    pageSize: z.enum(['fit', 'a4', 'letter']),
    orientation: z.enum(['auto', 'portrait', 'landscape']),
    margin: z.enum(['none', 'small', 'medium']),
    outputFilename: safeOutputName,
  }),
  'pdf-to-image': z.object({
    format: z.enum(['png', 'jpg']),
    dpi: z.union([z.literal(150), z.literal(300)]),
    pageRange: optionalPageRange,
    outputFilename: safeOutputName,
  }),
  'excel-to-pdf': z.object({
    orientation: z.enum(['auto', 'portrait', 'landscape']),
    fitToPage: z.boolean(),
    showGridlines: z.boolean(),
    outputFilename: safeOutputName,
  }),
  'pdf-to-excel': z.object({
    structure: z.enum(['per_table', 'single_sheet']),
    ocrMode: z.enum(['auto', 'force']),
    outputFilename: safeOutputName,
  }),
  'split-pdf': z.object({
    pageRange: z
      .string()
      .trim()
      .superRefine((val, ctx) => {
        const err = validatePageRangeString(val);
        if (err) {
          ctx.addIssue({
            code: 'custom',
            message: err,
          });
        }
      }),
  }),
  'merge-pdf': z.object({
    outputFilename: safeOutputName,
  }),
  'compress-pdf': z.object({
    preset: z.enum(['low', 'balanced', 'maximum']),
    outputFilename: safeOutputName,
  }),
  'protect-pdf': z
    .object({
      userPassword: z
        .string()
        .min(6, 'Password must be at least 6 characters.')
        .max(64, 'Password must be 64 characters or fewer.'),
      confirmPassword: z.string().min(1, 'Please confirm your password.'),
      allowPrinting: z.boolean(),
      allowCopying: z.boolean(),
      outputFilename: safeOutputName,
    })
    .superRefine((val, ctx) => {
      if (val.userPassword !== val.confirmPassword) {
        ctx.addIssue({
          code: 'custom',
          path: ['confirmPassword'],
          message: 'Passwords do not match.',
        });
      }
    }),
} as const;

export type ToolSchemaId = keyof typeof toolOptionSchemas;

export interface ToolFormValues {
  outputFilename: string;
  ocrMode: 'auto' | 'force' | 'off';
  mode: 'editable' | 'images' | 'range' | 'all';
  includeNotes: boolean;
  includeThumbnails: boolean;
  splitBy: 'headings' | 'sections';
  theme: 'light' | 'dark';
  pageSize: 'fit' | 'a4' | 'letter';
  orientation: 'auto' | 'portrait' | 'landscape';
  margin: 'none' | 'small' | 'medium';
  format: 'png' | 'jpg';
  dpi: 150 | 300;
  pageRange: string;
  fitToPage: boolean;
  showGridlines: boolean;
  structure: 'per_table' | 'single_sheet';
  preset: 'low' | 'balanced' | 'maximum';
  userPassword: string;
  confirmPassword: string;
  allowPrinting: boolean;
  allowCopying: boolean;
}

export function getDefaultToolOptions(toolId: string): Partial<ToolFormValues> {
  switch (toolId) {
    case 'pdf-to-word':
      return { ocrMode: 'auto', outputFilename: '' };
    case 'pdf-to-ppt':
      return { mode: 'editable', outputFilename: '' };
    case 'ppt-to-pdf':
      return { includeNotes: false, outputFilename: '' };
    case 'word-to-ppt':
      return { splitBy: 'headings', theme: 'light', outputFilename: '' };
    case 'ppt-to-word':
      return { includeNotes: true, includeThumbnails: false, outputFilename: '' };
    case 'image-to-pdf':
      return { pageSize: 'fit', orientation: 'auto', margin: 'none', outputFilename: '' };
    case 'pdf-to-image':
      return { format: 'png', dpi: 150, pageRange: '', outputFilename: '' };
    case 'excel-to-pdf':
      return { orientation: 'auto', fitToPage: true, showGridlines: true, outputFilename: '' };
    case 'pdf-to-excel':
      return { structure: 'per_table', ocrMode: 'auto', outputFilename: '' };
    case 'split-pdf':
      return { pageRange: '' };
    case 'compress-pdf':
      return { preset: 'balanced', outputFilename: '' };
    case 'protect-pdf':
      return {
        userPassword: '',
        confirmPassword: '',
        allowPrinting: true,
        allowCopying: false,
        outputFilename: '',
      };
    default:
      return { outputFilename: '' };
  }
}

export function getToolSchema(toolId: string) {
  return toolOptionSchemas[toolId as ToolSchemaId] ?? z.object({ outputFilename: safeOutputName });
}

/**
 * Strips client-only confirmation fields and blank option strings before backend job submission.
 */
export function toBackendJobOptions(
  toolId: string,
  rawValues: Record<string, unknown>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = { ...rawValues };
  delete payload.confirmPassword;

  if (typeof payload.outputFilename === 'string') {
    const trimmed = payload.outputFilename.trim();
    if (trimmed) {
      payload.outputFilename = trimmed;
    } else {
      delete payload.outputFilename;
    }
  }

  if (typeof payload.pageRange === 'string') {
    const normalized = normalizePageRangeString(payload.pageRange);
    if (toolId === 'split-pdf') {
      payload.mode = 'range';
      if (normalized) {
        payload.pageRange = normalized;
      } else {
        delete payload.pageRange;
      }
    } else if (normalized) {
      payload.pageRange = normalized;
    } else {
      delete payload.pageRange;
    }
  } else if (toolId === 'split-pdf') {
    payload.mode = 'range';
  }

  return payload;
}

export function getToolPrimaryCtaLabel(toolId: string): string {
  switch (toolId) {
    case 'merge-pdf':
      return 'Merge PDFs';
    case 'split-pdf':
      return 'Split PDF';
    case 'compress-pdf':
      return 'Compress PDF';
    case 'protect-pdf':
      return 'Protect PDF';
    case 'image-to-pdf':
      return 'Create PDF';
    default:
      return 'Convert';
  }
}

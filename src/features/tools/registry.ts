export type ToolCategory = 'document' | 'image' | 'spreadsheet' | 'pdf_management';

export interface ToolMetadata {
  id: string;
  name: string;
  category: ToolCategory;
  formatPair: string;
  shortBenefit: string;
  description: string;
  acceptedExtensions: readonly string[];
  acceptedMimeTypes: readonly string[];
  outputExtension: string;
  minFiles: number;
  maxFiles: number;
  maxPages?: number;
  ocrMaxPages?: number;
  qualityNote?: string;
  featured?: boolean;
  quickAccess?: boolean;
}

export interface ToolCategoryInfo {
  id: ToolCategory;
  title: string;
  shortLabel: string;
  description: string;
}

export const TOOL_CATEGORIES: readonly ToolCategoryInfo[] = [
  {
    id: 'document',
    title: 'Document Conversion',
    shortLabel: 'Documents',
    description: 'PDF, Word, and PowerPoint conversions.',
  },
  {
    id: 'image',
    title: 'Image Conversion',
    shortLabel: 'Images',
    description: 'Convert photos to PDF or render PDF pages.',
  },
  {
    id: 'spreadsheet',
    title: 'Spreadsheet Conversion',
    shortLabel: 'Spreadsheets',
    description: 'Export workbooks to PDF or extract tables.',
  },
  {
    id: 'pdf_management',
    title: 'PDF Management',
    shortLabel: 'PDF Tools',
    description: 'Split, merge, compress, and lock PDFs.',
  },
] as const;

/**
 * Canonical client catalog matching all 14 backend tools in D:\Convera-backend.
 */
export const CONVERA_TOOLS: readonly ToolMetadata[] = [
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    category: 'document',
    formatPair: 'PDF → DOCX',
    shortBenefit: 'Turn PDFs into editable Word documents with optional OCR.',
    description: 'Convert digital or scanned PDF documents into editable Word (.docx) files.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.docx',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 200,
    ocrMaxPages: 30,
    qualityNote:
      'Complex multi-column layouts or overlapping graphics may shift slightly during reconstruction.',
    featured: true,
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    category: 'document',
    formatPair: 'DOCX → PDF',
    shortBenefit: 'Create clean, portable PDFs from Word files.',
    description: 'Convert Word documents (.docx, .doc) into portable, layout-preserved PDFs.',
    acceptedExtensions: ['.docx', '.doc'],
    acceptedMimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 1,
    qualityNote: 'Proprietary Windows fonts substitute to metric-compatible open fonts.',
    quickAccess: true,
  },
  {
    id: 'pdf-to-ppt',
    name: 'PDF to PowerPoint',
    category: 'document',
    formatPair: 'PDF → PPTX',
    shortBenefit: 'Convert PDF decks into PowerPoint slides.',
    description: 'Convert PDF pages into editable or slide-image PowerPoint (.pptx) decks.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.pptx',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 100,
    qualityNote:
      'Complex vector illustrations and diagrams cannot be reconstructed as native SmartArt shapes.',
  },
  {
    id: 'ppt-to-pdf',
    name: 'PowerPoint to PDF',
    category: 'document',
    formatPair: 'PPTX → PDF',
    shortBenefit: 'Lock slide decks into static shareable PDFs.',
    description: 'Export PowerPoint presentations (.pptx, .ppt) into static PDF documents.',
    acceptedExtensions: ['.pptx', '.ppt'],
    acceptedMimeTypes: [
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-powerpoint',
    ],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 1,
    qualityNote: 'Slide transitions, animations, and embedded media flatten to static slide pages.',
  },
  {
    id: 'word-to-ppt',
    name: 'Word to PowerPoint',
    category: 'document',
    formatPair: 'DOCX → PPTX',
    shortBenefit: 'Outline Word sections directly into slides.',
    description: 'Transform structured Word documents into organized PowerPoint slide decks.',
    acceptedExtensions: ['.docx'],
    acceptedMimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    outputExtension: '.pptx',
    minFiles: 1,
    maxFiles: 1,
    qualityNote: 'Works best on documents structured with Heading 1 and Heading 2 sections.',
  },
  {
    id: 'ppt-to-word',
    name: 'PowerPoint to Word',
    category: 'document',
    formatPair: 'PPTX → DOCX',
    shortBenefit: 'Extract slide text, tables, and speaker notes.',
    description: 'Extract slide text, tables, images, and speaker notes into a Word document.',
    acceptedExtensions: ['.pptx'],
    acceptedMimeTypes: [
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ],
    outputExtension: '.docx',
    minFiles: 1,
    maxFiles: 1,
    qualityNote: 'Grouped vector shapes may extract text differently from their visual arrangement.',
  },
  {
    id: 'image-to-pdf',
    name: 'Image to PDF',
    category: 'image',
    formatPair: 'IMG → PDF',
    shortBenefit: 'Combine ordered photos or scans into one PDF.',
    description: 'Combine one or more ordered images into a single clean PDF document.',
    acceptedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tif', '.tiff', '.heic', '.heif'],
    acceptedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/bmp',
      'image/tiff',
      'image/heic',
      'image/heif',
    ],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 30,
    featured: true,
  },
  {
    id: 'pdf-to-image',
    name: 'PDF to Image',
    category: 'image',
    formatPair: 'PDF → IMG',
    shortBenefit: 'Render pages as sharp PNG or JPG images.',
    description: 'Render PDF pages into high-clarity PNG or JPG images (or ZIP for multi-page).',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.png',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 100,
  },
  {
    id: 'excel-to-pdf',
    name: 'Excel to PDF',
    category: 'spreadsheet',
    formatPair: 'XLSX → PDF',
    shortBenefit: 'Format sheets cleanly into paginated PDFs.',
    description: 'Render Excel workbooks and CSV spreadsheets into paginated PDFs.',
    acceptedExtensions: ['.xlsx', '.xls', '.csv'],
    acceptedMimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 1,
    qualityNote: 'Wide spreadsheets scaled to fit one page horizontally may reduce font size.',
  },
  {
    id: 'pdf-to-excel',
    name: 'PDF to Excel',
    category: 'spreadsheet',
    formatPair: 'PDF → XLSX',
    shortBenefit: 'Extract tables from statements into spreadsheets.',
    description: 'Extract tabular data from digital or scanned PDFs into Excel (.xlsx) sheets.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.xlsx',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 100,
    ocrMaxPages: 30,
    qualityNote: 'Borderless, merged, or skewed scanned tables may require manual review.',
    quickAccess: true,
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    category: 'pdf_management',
    formatPair: 'PDF → Split',
    shortBenefit: 'Extract exact page ranges or individual pages.',
    description: 'Extract specific page ranges or split every page into separate PDF files.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 200,
    quickAccess: true,
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    category: 'pdf_management',
    formatPair: 'PDFs → PDF',
    shortBenefit: 'Combine 2 to 20 ordered PDFs into one file.',
    description: 'Combine 2 to 20 ordered PDF files into a single document.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.pdf',
    minFiles: 2,
    maxFiles: 20,
    featured: true,
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    category: 'pdf_management',
    formatPair: 'PDF → Smaller',
    shortBenefit: 'Shrink PDF size with quality preset controls.',
    description: 'Reduce PDF file size using selectable compression quality presets.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 200,
    qualityNote: 'Text-only PDFs shrink modestly; scanned or image PDFs compress significantly.',
    featured: true,
  },
  {
    id: 'protect-pdf',
    name: 'Protect PDF',
    category: 'pdf_management',
    formatPair: 'PDF → Locked',
    shortBenefit: 'Encrypt a PDF with an AES-256 password.',
    description: 'Encrypt a PDF document with AES-256 password protection and permission controls.',
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    outputExtension: '.pdf',
    minFiles: 1,
    maxFiles: 1,
    maxPages: 200,
    quickAccess: true,
  },
] as const;

export function getToolById(toolId: string | undefined): ToolMetadata | undefined {
  if (!toolId) return undefined;
  return CONVERA_TOOLS.find((t) => t.id === toolId);
}

export function getToolsByCategory(category: ToolCategory): ToolMetadata[] {
  return CONVERA_TOOLS.filter((t) => t.category === category);
}

export function getFeaturedTools(): ToolMetadata[] {
  return CONVERA_TOOLS.filter((t) => t.featured);
}

export function getQuickAccessTools(usageCounts?: Record<string, number>): ToolMetadata[] {
  if (usageCounts) {
    const ranked = CONVERA_TOOLS.filter((t) => (usageCounts[t.id] ?? 0) > 0).sort(
      (a, b) => (usageCounts[b.id] ?? 0) - (usageCounts[a.id] ?? 0),
    );
    if (ranked.length >= 2) {
      return ranked.slice(0, 4);
    }
  }
  return CONVERA_TOOLS.filter((t) => t.quickAccess);
}

export function searchTools(query: string): ToolMetadata[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...CONVERA_TOOLS];
  return CONVERA_TOOLS.filter(
    (tool) =>
      tool.name.toLowerCase().includes(normalized) ||
      tool.formatPair.toLowerCase().includes(normalized) ||
      tool.description.toLowerCase().includes(normalized) ||
      tool.acceptedExtensions.some((ext) => ext.includes(normalized)),
  );
}

import { CONVERA_TOOLS, getToolById } from '@/features/tools/registry';
import {
  getDefaultToolOptions,
  getToolSchema,
  toBackendJobOptions,
} from '@/features/tools/schemas';
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  normalizePageRangeString,
  validatePageRangeString,
  validateSelectedFiles,
  type PickedLocalFile,
} from '@/utils/file-validation';

describe('Phase 5 Client File Validation & Option Schemas', () => {
  it('validates file extension, zero-byte files, oversized files, duplicates, and maxFiles cap', () => {
    const mergeTool = getToolById('merge-pdf')!;
    const existing: PickedLocalFile[] = [
      {
        id: 'f1',
        uri: 'file:///a.pdf',
        name: 'a.pdf',
        extension: '.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      },
    ];

    const res = validateSelectedFiles(
      [
        existing[0], // duplicate
        {
          id: 'bad-ext',
          uri: 'file:///note.docx',
          name: 'note.docx',
          extension: '.docx',
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          sizeBytes: 1024,
        },
        {
          id: 'empty',
          uri: 'file:///empty.pdf',
          name: 'empty.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 0,
        },
        {
          id: 'huge',
          uri: 'file:///huge.pdf',
          name: 'huge.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES + 1,
        },
        {
          id: 'good',
          uri: 'file:///b.pdf',
          name: 'b.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2048,
        },
      ],
      existing,
      mergeTool,
    );

    expect(res.validFiles.map((f) => f.id)).toEqual(['good']);
    expect(res.errors).toHaveLength(4);
  });

  it('validates and normalizes PDF page range strings accurately', () => {
    expect(validatePageRangeString('1-3, 5, 8-10')).toBeNull();
    expect(validatePageRangeString(' 1 \u2013 3 , 5 , ')).toBeNull();
    expect(normalizePageRangeString(' 1 \u2013 3 , 5 , ')).toBe('1-3, 5');
    expect(validatePageRangeString('')).not.toBeNull();
    expect(validatePageRangeString('5-2')).toContain('start page cannot exceed end page');
    expect(validatePageRangeString('0-3')).toContain('start at 1');
    expect(validatePageRangeString('abc')).not.toBeNull();
  });

  it('validates default options for non-input tools and enforces Protect/Split constraints', () => {
    for (const tool of CONVERA_TOOLS) {
      if (tool.id === 'protect-pdf' || tool.id === 'split-pdf') continue;
      const parsed = getToolSchema(tool.id).safeParse(getDefaultToolOptions(tool.id));
      expect(parsed.success).toBe(true);
    }

    const splitSchema = getToolSchema('split-pdf');
    expect(splitSchema.safeParse({ pageRange: '' }).success).toBe(false);
    expect(splitSchema.safeParse({ pageRange: '1-3, 5' }).success).toBe(true);
    expect(toBackendJobOptions('split-pdf', { pageRange: ' 1 \u2013 3 , 5 ' })).toEqual({
      mode: 'range',
      pageRange: '1-3, 5',
    });

    const protectSchema = getToolSchema('protect-pdf');
    expect(
      protectSchema.safeParse({
        userPassword: 'Secret#123',
        confirmPassword: 'Different#123',
        allowPrinting: true,
        allowCopying: false,
        outputFilename: '',
      }).success,
    ).toBe(false);

    const backendProtect = toBackendJobOptions('protect-pdf', {
      userPassword: 'Secret#123',
      confirmPassword: 'Secret#123',
      allowPrinting: true,
      allowCopying: false,
      outputFilename: '  ',
    });
    expect(backendProtect).toEqual({
      userPassword: 'Secret#123',
      allowPrinting: true,
      allowCopying: false,
    });
  });
});

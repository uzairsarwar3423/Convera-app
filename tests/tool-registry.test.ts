import {
  CONVERA_TOOLS,
  TOOL_CATEGORIES,
  getFeaturedTools,
  getQuickAccessTools,
  getToolById,
  getToolsByCategory,
  searchTools,
} from '@/features/tools/registry';

describe('Canonical 14-Tool Mobile Registry', () => {
  it('registers all 14 tools matching Convera backend categories cleanly', () => {
    expect(CONVERA_TOOLS).toHaveLength(14);
    expect(TOOL_CATEGORIES).toHaveLength(4);
    expect(getToolsByCategory('document')).toHaveLength(6);
    expect(getToolsByCategory('image')).toHaveLength(2);
    expect(getToolsByCategory('spreadsheet')).toHaveLength(2);
    expect(getToolsByCategory('pdf_management')).toHaveLength(4);

    const uniqueIds = new Set(CONVERA_TOOLS.map((t) => t.id));
    expect(uniqueIds.size).toBe(14);
  });

  it('provides featured tools, quick-access defaults, and usage-ranked ordering', () => {
    expect(getFeaturedTools().length).toBeGreaterThanOrEqual(4);
    expect(getQuickAccessTools().length).toBeGreaterThanOrEqual(4);

    const ranked = getQuickAccessTools({
      'protect-pdf': 5,
      'word-to-pdf': 9,
      'split-pdf': 2,
    });
    expect(ranked.map((t) => t.id)).toEqual(['word-to-pdf', 'protect-pdf', 'split-pdf']);
  });

  it('filters tools accurately by name, extension, and format pair', () => {
    expect(searchTools('excel').map((t) => t.id)).toEqual(['excel-to-pdf', 'pdf-to-excel']);
    expect(searchTools('.heic').map((t) => t.id)).toEqual(['image-to-pdf']);
    expect(searchTools('nonexistent-xyz')).toHaveLength(0);
    expect(getToolById('merge-pdf')?.minFiles).toBe(2);
  });
});

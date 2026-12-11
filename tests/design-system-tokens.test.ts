import {
  ACCENT_GOLD,
  ACCENT_GOLD_INK,
  ACCENT_GOLD_PRESSED,
  DarkColors,
  LayoutConstants,
  LightColors,
  Radius,
  SpacingScale,
  Typography,
  getContrastRatio,
} from '@/design-system';

describe('Convera Design System Tokens', () => {
  it('enforces exact grayscale palettes and single #F6BE00 accent', () => {
    expect(LightColors.canvas).toBe('#FFFFFF');
    expect(LightColors.surfaceSecondary).toBe('#F8F8F8');
    expect(LightColors.surfaceElevated).toBe('#F1F1F1');
    expect(LightColors.border).toBe('#E4E4E7');
    expect(LightColors.textPrimary).toBe('#09090B');
    expect(LightColors.textSecondary).toBe('#52525B');
    expect(LightColors.textMuted).toBe('#A1A1AA');

    expect(DarkColors.canvas).toBe('#09090B');
    expect(DarkColors.surface).toBe('#18181B');
    expect(DarkColors.surfaceSecondary).toBe('#202024');
    expect(DarkColors.surfaceElevated).toBe('#27272A');
    expect(DarkColors.border).toBe('#303036');
    expect(DarkColors.textPrimary).toBe('#FAFAFA');
    expect(DarkColors.textSecondary).toBe('#A1A1AA');
    expect(DarkColors.textMuted).toBe('#71717A');

    expect(ACCENT_GOLD).toBe('#F6BE00');
    expect(LightColors.accent).toBe('#F6BE00');
    expect(DarkColors.accent).toBe('#F6BE00');
  });

  it('meets WCAG AA/AAA contrast ratios for Light, Dark, and #F6BE00 primary CTA ink', () => {
    expect(getContrastRatio(ACCENT_GOLD_INK, ACCENT_GOLD)).toBeGreaterThanOrEqual(7.0);
    expect(getContrastRatio(ACCENT_GOLD_INK, ACCENT_GOLD_PRESSED)).toBeGreaterThanOrEqual(7.0);

    expect(getContrastRatio(LightColors.textPrimary, LightColors.canvas)).toBeGreaterThanOrEqual(15.0);
    expect(getContrastRatio(LightColors.textSecondary, LightColors.surfaceSecondary)).toBeGreaterThanOrEqual(6.5);

    expect(getContrastRatio(DarkColors.textPrimary, DarkColors.canvas)).toBeGreaterThanOrEqual(15.0);
    expect(getContrastRatio(DarkColors.textSecondary, DarkColors.surface)).toBeGreaterThanOrEqual(6.0);
    expect(getContrastRatio(DarkColors.accentBorder, DarkColors.canvas)).toBeGreaterThanOrEqual(10.0);
    expect(getContrastRatio(LightColors.accentBorder, LightColors.canvas)).toBeGreaterThanOrEqual(3.0);
  });

  it('defines coherent spacing, radius, and typography hierarchy', () => {
    expect(SpacingScale.xs).toBe(4);
    expect(SpacingScale.lg).toBe(16);
    expect(LayoutConstants.minTouchTarget).toBeGreaterThanOrEqual(48);
    expect(Radius.md).toBe(12);
    expect((Typography.displayHero.fontSize ?? 0)).toBeGreaterThan(Typography.headingXl.fontSize ?? 0);
    expect((Typography.headingXl.fontSize ?? 0)).toBeGreaterThan(Typography.bodyMd.fontSize ?? 0);
  });
});

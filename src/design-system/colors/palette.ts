export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedColorScheme = 'light' | 'dark';

export interface DesignColors {
  scheme: ResolvedColorScheme;
  canvas: string;
  surface: string;
  surfaceSecondary: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentPressed: string;
  onAccent: string;
  accentBorder: string;
  accentSubtle: string;
  success: string;
  successSubtle: string;
  warning: string;
  warningSubtle: string;
  error: string;
  errorSubtle: string;
  tabBarBackground: string;
  overlayScrim: string;
}

export const ACCENT_GOLD = '#F6BE00';
export const ACCENT_GOLD_PRESSED = '#D9A700';
export const ACCENT_GOLD_INK = '#09090B';

export const LightColors: DesignColors = {
  scheme: 'light',
  canvas: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSecondary: '#F8F8F8',
  surfaceElevated: '#F1F1F1',
  border: '#E4E4E7',
  borderStrong: '#D4D4D8',
  textPrimary: '#09090B',
  textSecondary: '#52525B',
  textMuted: '#A1A1AA',
  accent: ACCENT_GOLD,
  accentPressed: ACCENT_GOLD_PRESSED,
  onAccent: ACCENT_GOLD_INK,
  accentBorder: '#B48400',
  accentSubtle: 'rgba(246, 190, 0, 0.14)',
  success: '#16A34A',
  successSubtle: 'rgba(22, 163, 74, 0.10)',
  warning: '#B45309',
  warningSubtle: 'rgba(217, 119, 6, 0.12)',
  error: '#DC2626',
  errorSubtle: 'rgba(220, 38, 38, 0.10)',
  tabBarBackground: '#FFFFFF',
  overlayScrim: 'rgba(9, 9, 11, 0.42)',
};

export const DarkColors: DesignColors = {
  scheme: 'dark',
  canvas: '#09090B',
  surface: '#18181B',
  surfaceSecondary: '#202024',
  surfaceElevated: '#27272A',
  border: '#303036',
  borderStrong: '#3F3F46',
  textPrimary: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  accent: ACCENT_GOLD,
  accentPressed: ACCENT_GOLD_PRESSED,
  onAccent: ACCENT_GOLD_INK,
  accentBorder: ACCENT_GOLD,
  accentSubtle: 'rgba(246, 190, 0, 0.16)',
  success: '#22C55E',
  successSubtle: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningSubtle: 'rgba(245, 158, 11, 0.14)',
  error: '#EF4444',
  errorSubtle: 'rgba(239, 68, 68, 0.14)',
  tabBarBackground: '#18181B',
  overlayScrim: 'rgba(0, 0, 0, 0.68)',
};

function channelLuminance(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Compute WCAG 2.1 relative luminance for a 6-digit hex color.
 */
export function getRelativeLuminance(hex: string): number {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

/**
 * Compute WCAG 2.1 contrast ratio between two hex colors.
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lA = getRelativeLuminance(hexA);
  const lB = getRelativeLuminance(hexB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

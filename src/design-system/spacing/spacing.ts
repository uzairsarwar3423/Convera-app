export const SpacingScale = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const LayoutConstants = {
  screenPaddingHorizontal: SpacingScale.lg,
  sectionGap: SpacingScale.xl,
  cardPadding: SpacingScale.lg,
  gridGap: SpacingScale.md,
  maxContentWidth: 720,
  minTouchTarget: 48,
  tabBarHeight: 62,
  buttonHeightPrimary: 52,
  buttonHeightSecondary: 48,
  buttonHeightCompact: 40,
  inputHeight: 48,
} as const;

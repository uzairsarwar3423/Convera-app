import { Platform, type ViewStyle } from 'react-native';

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Motion = {
  durationFast: 150,
  durationNormal: 220,
  durationSlow: 320,
  spring: {
    damping: 20,
    stiffness: 220,
  },
  pressScale: 0.985,
} as const;

export const Elevation: {
  none: ViewStyle;
  floatingLight: ViewStyle;
} = {
  none: {},
  floatingLight: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#09090B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }),
};

import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isSmallPhone: boolean;
  isTablet: boolean;
  horizontalPadding: number;
  gridColumns: 2 | 3;
  featuredCardWidth: number;
}

/**
 * Provides breakpoint-aware spacing, column counts, and card widths across 320dp–1024dp+ viewports.
 */
export function useResponsiveLayout(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const safeWidth = width > 0 ? width : 390;
    const isSmallPhone = safeWidth < 375;
    const isTablet = safeWidth >= 680;
    const horizontalPadding = isTablet ? 24 : isSmallPhone ? 14 : 16;
    const gridColumns: 2 | 3 = isTablet ? 3 : 2;
    const featuredCardWidth = isTablet
      ? 248
      : Math.max(196, Math.min(244, Math.round(safeWidth * 0.63)));

    return {
      width: safeWidth,
      height,
      isSmallPhone,
      isTablet,
      horizontalPadding,
      gridColumns,
      featuredCardWidth,
    };
  }, [width, height]);
}

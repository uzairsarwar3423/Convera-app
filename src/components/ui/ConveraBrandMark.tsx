import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useDesignTheme } from '@/design-system';

export interface ConveraBrandMarkProps {
  size?: number;
  borderRadius?: number;
}

/**
 * Minimalist geometric 'C' and precision dot mark matching Convera app icon & splash assets.
 */
export function ConveraBrandMark({
  size = 36,
  borderRadius = 11,
}: ConveraBrandMarkProps) {
  const { theme } = useDesignTheme();
  const glyphSize = Math.round(size * 0.64);

  return (
    <View
      accessible={false}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: theme.colors.textPrimary,
        },
      ]}>
      <Svg width={glyphSize} height={glyphSize} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15.4 7.4A6.2 6.2 0 1 0 15.4 16.6"
          stroke={theme.colors.canvas}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Circle cx={18.8} cy={16.5} r={1.85} fill={theme.colors.accent} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

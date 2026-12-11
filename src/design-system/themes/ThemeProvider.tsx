import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import {
  DarkColors,
  LightColors,
  type DesignColors,
  type ResolvedColorScheme,
  type ThemeMode,
} from '../colors/palette';
import { LayoutConstants, SpacingScale } from '../spacing/spacing';
import { Elevation, Motion, Radius } from '../tokens/tokens';
import { FontFamilies, Typography } from '../typography/typography';

export interface ConveraTheme {
  colors: DesignColors;
  typography: typeof Typography;
  fonts: typeof FontFamilies;
  spacing: typeof SpacingScale;
  layout: typeof LayoutConstants;
  radius: typeof Radius;
  elevation: typeof Elevation;
  motion: typeof Motion;
}

export interface ThemeContextValue {
  mode: ThemeMode;
  resolvedScheme: ResolvedColorScheme;
  isDark: boolean;
  theme: ConveraTheme;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface DesignThemeProviderProps {
  children: React.ReactNode;
  initialMode?: ThemeMode;
  controlledMode?: ThemeMode;
  onModeChange?: (mode: ThemeMode) => void;
}

/**
 * Provides resolved Light/Dark Convera design tokens and theme switching.
 */
export function DesignThemeProvider({
  children,
  initialMode = 'system',
  controlledMode,
  onModeChange,
}: DesignThemeProviderProps) {
  const osScheme = useColorScheme();
  const [internalMode, setInternalMode] = useState<ThemeMode>(initialMode);

  const mode = controlledMode ?? internalMode;

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      if (controlledMode === undefined) {
        setInternalMode(nextMode);
      }
      onModeChange?.(nextMode);
    },
    [controlledMode, onModeChange],
  );

  const resolvedScheme: ResolvedColorScheme = useMemo(() => {
    if (mode === 'light' || mode === 'dark') {
      return mode;
    }
    return osScheme === 'dark' ? 'dark' : 'light';
  }, [mode, osScheme]);

  const value = useMemo<ThemeContextValue>(() => {
    const colors = resolvedScheme === 'dark' ? DarkColors : LightColors;
    return {
      mode,
      resolvedScheme,
      isDark: resolvedScheme === 'dark',
      setMode,
      theme: {
        colors,
        typography: Typography,
        fonts: FontFamilies,
        spacing: SpacingScale,
        layout: LayoutConstants,
        radius: Radius,
        elevation: Elevation,
        motion: Motion,
      },
    };
  }, [mode, resolvedScheme, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Returns the active Convera design theme context with safe fallback to Light theme.
 */
export function useDesignTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (ctx) {
    return ctx;
  }

  return {
    mode: 'light',
    resolvedScheme: 'light',
    isDark: false,
    setMode: () => undefined,
    theme: {
      colors: LightColors,
      typography: Typography,
      fonts: FontFamilies,
      spacing: SpacingScale,
      layout: LayoutConstants,
      radius: Radius,
      elevation: Elevation,
      motion: Motion,
    },
  };
}

import type { ConfigContext, ExpoConfig } from 'expo/config';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2']);

function resolveBuildTimeApiUrl(appEnv: string, rawUrl: string | undefined): string {
  const trimmed = (rawUrl ?? '').trim().replace(/\/+$/, '');
  const isStrict = appEnv === 'production' || appEnv === 'staging';

  if (!trimmed) {
    if (isStrict) {
      throw new Error(
        `EXPO_PUBLIC_API_BASE_URL must be configured for EXPO_PUBLIC_APP_ENV="${appEnv}".`,
      );
    }
    return 'http://localhost:3023';
  }

  const parsed = new URL(trimmed);
  if (isStrict) {
    if (parsed.protocol !== 'https:') {
      throw new Error(
        `EXPO_PUBLIC_API_BASE_URL must use https:// for "${appEnv}" builds.`,
      );
    }
    if (LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase())) {
      throw new Error(
        `EXPO_PUBLIC_API_BASE_URL cannot point to "${parsed.hostname}" in "${appEnv}".`,
      );
    }
  }
  return trimmed;
}

function readEnv(key: string): string | undefined {
  return process.env[key];
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv = (readEnv('EXPO_PUBLIC_APP_ENV') ?? 'development').trim().toLowerCase();
  const apiBaseUrl = resolveBuildTimeApiUrl(appEnv, readEnv('EXPO_PUBLIC_API_BASE_URL'));

  return {
    ...config,
    name: 'Convera',
    slug: 'convera',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'convera',
    userInterfaceStyle: 'automatic',
    ios: {
      bundleIdentifier: 'com.convera.app',
      supportsTablet: true,
      icon: './assets/images/icon.png',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: 'com.convera.app',
      adaptiveIcon: {
        backgroundColor: '#09090B',
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      permissions: ['android.permission.INTERNET'],
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
      predictiveBackGestureEnabled: false,
    },
    web: {
      output: 'single',
      bundler: 'metro',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#FFFFFF',
          image: './assets/images/splash-icon.png',
          imageWidth: 96,
          dark: {
            backgroundColor: '#09090B',
            image: './assets/images/splash-icon-dark.png',
          },
        },
      ],
      'expo-sharing',
      'expo-secure-store',
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      appEnv,
      apiBaseUrl,
    },
  };
};

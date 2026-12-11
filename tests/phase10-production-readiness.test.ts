import type { ConfigContext } from 'expo/config';

import loadAppConfig from '../app.config';
import easConfig from '../eas.json';
import {
  parseAppEnv,
  resolveApiOrigin,
  validateApiBaseUrl,
} from '@/constants/env';

const TEST_CONTEXT: ConfigContext = {
  projectRoot: '.',
  staticConfigPath: './app.json',
  packageJsonPath: './package.json',
  config: {},
};

describe('Phase 10 — Production Readiness & Release Configuration', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('resolves local dev origins safely and enforces HTTPS + non-local URLs in staging/production', () => {
    expect(parseAppEnv('PRODUCTION')).toBe('production');
    expect(parseAppEnv(undefined)).toBe('development');

    expect(
      resolveApiOrigin({ rawEnv: 'development', rawUrl: '', platformOS: 'ios', isDev: true }),
    ).toBe('http://localhost:3023');
    expect(
      resolveApiOrigin({ rawEnv: 'development', rawUrl: '', platformOS: 'android', isDev: true }),
    ).toBe('http://10.0.2.2:3023');

    expect(validateApiBaseUrl('https://api.convera.app/api/v1/', 'production')).toBe(
      'https://api.convera.app',
    );

    expect(() => validateApiBaseUrl('', 'production')).toThrow(/required/);
    expect(() => validateApiBaseUrl('http://api.convera.app', 'production')).toThrow(/https:\/\//);
    expect(() => validateApiBaseUrl('https://localhost:3023', 'staging')).toThrow(/loopback/);
    expect(() => validateApiBaseUrl('not-a-url', 'development')).toThrow(/Invalid/);
  });

  it('configures Convera identity, scoped Android permissions, custom brand assets, and build-time env validation', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'production';
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.convera.app';

    const config = loadAppConfig(TEST_CONTEXT);

    expect(config.name).toBe('Convera');
    expect(config.slug).toBe('convera');
    expect(config.scheme).toBe('convera');
    expect(config.ios?.bundleIdentifier).toBe('com.convera.app');
    expect(config.android?.package).toBe('com.convera.app');
    expect(config.android?.blockedPermissions).toEqual([
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]);
    expect(config.web?.output).toBe('single');
    expect(config.extra?.apiBaseUrl).toBe('https://api.convera.app');

    expect(config.icon).toBe('./assets/images/icon.png');
    expect(config.android?.adaptiveIcon?.foregroundImage).toBe(
      './assets/images/android-icon-foreground.png',
    );
    expect(config.android?.adaptiveIcon?.backgroundImage).toBe(
      './assets/images/android-icon-background.png',
    );
    expect(config.android?.adaptiveIcon?.monochromeImage).toBe(
      './assets/images/android-icon-monochrome.png',
    );
    expect(config.web?.favicon).toBe('./assets/images/favicon.png');

    expect(require('../assets/images/icon.png')).toBeDefined();
    expect(require('../assets/images/splash-icon.png')).toBeDefined();
    expect(require('../assets/images/splash-icon-dark.png')).toBeDefined();
    expect(require('../assets/images/android-icon-foreground.png')).toBeDefined();
    expect(require('../assets/images/android-icon-background.png')).toBeDefined();
    expect(require('../assets/images/android-icon-monochrome.png')).toBeDefined();
    expect(require('../assets/images/favicon.png')).toBeDefined();

    const splashPlugin = config.plugins?.find(
      (p) => Array.isArray(p) && p[0] === 'expo-splash-screen',
    ) as [
      string,
      {
        backgroundColor: string;
        image: string;
        dark: { backgroundColor: string; image: string };
      },
    ];

    expect(splashPlugin[1].backgroundColor).toBe('#FFFFFF');
    expect(splashPlugin[1].image).toBe('./assets/images/splash-icon.png');
    expect(splashPlugin[1].dark.backgroundColor).toBe('#09090B');
    expect(splashPlugin[1].dark.image).toBe('./assets/images/splash-icon-dark.png');

    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://localhost:3023';
    expect(() => loadAppConfig(TEST_CONTEXT)).toThrow(/https:\/\//);
  });

  it('defines EAS build profiles for development, preview, and production', () => {
    expect(easConfig.build.development.env.EXPO_PUBLIC_APP_ENV).toBe('development');
    expect(easConfig.build.preview.android.buildType).toBe('apk');
    expect(easConfig.build.production.android.buildType).toBe('app-bundle');
    expect(easConfig.build.production.env.EXPO_PUBLIC_APP_ENV).toBe('production');
  });
});

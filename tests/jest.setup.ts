jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: {
      View: React.forwardRef(function MockAnimatedView(props: Record<string, unknown>, ref: unknown) {
        return React.createElement(View, { ...props, ref });
      }),
    },
    useSharedValue: (initial: number) => ({ value: initial }),
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    useReducedMotion: () => true,
    Easing: {
      out: (fn: unknown) => fn,
      cubic: (v: number) => v,
    },
    withRepeat: (val: unknown) => val,
    withTiming: (val: unknown) => val,
    withSpring: (val: unknown) => val,
  };
});

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'Light', Medium: 'Medium', Heavy: 'Heavy' },
  NotificationFeedbackType: { Success: 'Success', Warning: 'Warning', Error: 'Error' },
}));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

jest.mock('expo-crypto', () => {
  const nodeCrypto = require('node:crypto');
  return {
    randomUUID: jest.fn(() => nodeCrypto.randomUUID()),
    getRandomBytes: jest.fn((count: number) => new Uint8Array(nodeCrypto.randomBytes(count))),
  };
});

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-file-system', () => {
  const mockUploadAsync = jest.fn().mockResolvedValue({
    status: 201,
    body: JSON.stringify({ success: true, data: { fileId: 'file-1' } }),
    headers: {},
  });
  return {
    Paths: { document: { uri: 'file:///docs' } },
    Directory: class MockDir {
      exists = false;
      uri = 'file:///docs/convera/outputs';
      create = jest.fn();
      list = jest.fn(() => []);
      delete = jest.fn();
    },
    File: class MockFile {
      uri: string;
      static downloadFileAsync: jest.Mock<Promise<{ uri: string }>> = jest.fn(async () => ({
        uri: 'file:///docs/convera/outputs/out.pdf',
      }));
      constructor(...parts: unknown[]) {
        this.uri = String(parts[0] ?? 'file:///mock');
      }
    },
    UploadType: { MULTIPART: 1, BINARY_CONTENT: 0 },
    UploadTask: jest.fn().mockImplementation(() => ({
      uploadAsync: mockUploadAsync,
      cancel: jest.fn(),
    })),
  };
});

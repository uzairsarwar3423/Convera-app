import * as SecureStore from 'expo-secure-store';

interface NodeCryptoShim {
  createHash: (alg: string) => { update: (data: string) => { digest: (enc: 'hex') => string } };
  createHmac: (
    alg: string,
    key: string,
  ) => { update: (data: string) => { digest: (enc: 'hex') => string } };
}

const nodeCrypto = jest.requireActual('crypto') as NodeCryptoShim;

import {
  apiRequest,
  resetRegistrationStateForTest,
} from '@/services/api/api-client';
import {
  hmacSha256Hex,
  sha256Hex,
  signCanonicalRequest,
} from '@/services/api/hmac';
import {
  getOrCreateDeviceIdentity,
  resetInMemoryIdentityForTest,
} from '@/services/storage/device-identity';
import { ApiClientError, mapErrorToUserMessage } from '@/utils/error-mapper';

describe('Phase 6 Cryptography, Device Identity & API Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetInMemoryIdentityForTest();
    resetRegistrationStateForTest();
  });

  it('matches official RFC 4231 / Node crypto SHA-256 and HMAC-SHA256 bit-for-bit across JSON, empty multipart, and WS', () => {
    // Official FIPS 180-4 & RFC 4231 test vectors
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(hmacSha256Hex('Jefe', 'what do ya want for nothing?')).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    );

    const samples = ['', '{"toolId":"protect-pdf","name":"Report_Ünicode_📄.pdf"}'];
    for (const sample of samples) {
      expect(sha256Hex(sample)).toBe(nodeCrypto.createHash('sha256').update(sample).digest('hex'));
    }

    const secretHash = nodeCrypto.createHash('sha256').update('test-seed').digest('hex');
    const ts = '1733500000000';
    const rawBody = JSON.stringify({ toolId: 'merge-pdf', inputFileIds: ['a', 'b'] });

    const mobileSig = signCanonicalRequest({
      method: 'POST',
      path: '/api/v1/jobs',
      timestamp: ts,
      rawBody,
      signingKey: secretHash,
    });
    const nodeCanonical = `POST\n/api/v1/jobs\n${ts}\n${nodeCrypto.createHash('sha256').update(rawBody).digest('hex')}`;
    const nodeSig = nodeCrypto.createHmac('sha256', secretHash).update(nodeCanonical).digest('hex');
    expect(mobileSig).toBe(nodeSig);

    // Multipart upload uses empty body hash
    const uploadSig = signCanonicalRequest({
      method: 'POST',
      path: '/api/v1/uploads',
      timestamp: ts,
      rawBody: '',
      signingKey: secretHash,
    });
    const wsSig = signCanonicalRequest({
      method: 'WS',
      path: '/jobs',
      timestamp: ts,
      rawBody: '',
      signingKey: secretHash,
    });
    expect(uploadSig).toBe(
      hmacSha256Hex(
        secretHash,
        `POST\n/api/v1/uploads\n${ts}\n${nodeCrypto.createHash('sha256').update('').digest('hex')}`,
      ),
    );
    expect(wsSig).toBe(
      nodeCrypto
        .createHmac(
          'sha256',
          secretHash,
        )
        .update(`WS\n/jobs\n${ts}\n${nodeCrypto.createHash('sha256').update('').digest('hex')}`)
        .digest('hex'),
    );
  });

  it('creates and reuses anonymous device credentials in SecureStore', async () => {
    const first = await getOrCreateDeviceIdentity();
    expect(first.deviceId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(first.secretHash).toMatch(/^[0-9a-f]{64}$/);
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(2);

    resetInMemoryIdentityForTest();
    const second = await getOrCreateDeviceIdentity();
    expect(second).toEqual(first);
  });

  it('registers once, signs protected API requests, recovers from 401, and maps error codes', async () => {
    const fetchMock = jest
      .fn()
      // 1) Initial register
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { deviceId: 'dev-1', registeredAt: '2026-12-06T00:00:00.000Z', isNew: true },
            meta: { requestId: 'r1', timestamp: '2026-12-06T00:00:00.000Z' },
          }),
          { status: 201 },
        ),
      )
      // 2) First POST /jobs receives 401
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: 'INVALID_SIGNATURE', message: 'Unknown device', statusCode: 401 },
            meta: { requestId: 'r2', timestamp: '2026-12-06T00:00:00.000Z' },
          }),
          { status: 401 },
        ),
      )
      // 3) Auto re-register
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { deviceId: 'dev-1', registeredAt: '2026-12-06T00:00:00.000Z', isNew: true },
            meta: { requestId: 'r3', timestamp: '2026-12-06T00:00:00.000Z' },
          }),
          { status: 201 },
        ),
      )
      // 4) Retry POST /jobs succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              jobId: 'job-99',
              toolId: 'split-pdf',
              status: 'queued',
              currentStage: 'queued',
              queuedAt: '2026-12-06T00:00:01.000Z',
            },
            meta: { requestId: 'r4', timestamp: '2026-12-06T00:00:01.000Z' },
          }),
          { status: 202 },
        ),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await apiRequest<{ jobId: string }>('/jobs', {
      method: 'POST',
      body: { toolId: 'split-pdf', inputFileIds: ['f1'], options: { mode: 'all' } },
      headers: { 'Idempotency-Key': 'idem-1' },
    });

    expect(result.jobId).toBe('job-99');
    expect(fetchMock).toHaveBeenCalledTimes(4);

    const lastCallHeaders = fetchMock.mock.calls[3]?.[1]?.headers as Record<string, string>;
    expect(lastCallHeaders['X-Device-Id']).toBeTruthy();
    expect(lastCallHeaders['X-Device-Signature']).toMatch(/^[0-9a-f]{64}$/);
    expect(lastCallHeaders['Idempotency-Key']).toBe('idem-1');

    expect(
      mapErrorToUserMessage(
        new ApiClientError({ code: 'FILE_TOO_LARGE', message: 'too big', statusCode: 413 }),
      ),
    ).toContain('exceeds the server upload size limit');
    expect(
      mapErrorToUserMessage(
        new ApiClientError({
          code: 'NETWORK_ERROR',
          message: 'offline',
          statusCode: 0,
          isNetworkError: true,
        }),
      ),
    ).toContain('internet connection');
  });
});

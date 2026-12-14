import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { resolveBuilderConfig } from './trading-service.js';

describe('resolveBuilderConfig (opt-in builder attribution)', () => {
  const prevUrl = process.env.POLY_BUILDER_SIGNING_URL;
  const prevToken = process.env.POLY_BUILDER_SIGNING_TOKEN;

  beforeEach(() => {
    delete process.env.POLY_BUILDER_SIGNING_URL;
    delete process.env.POLY_BUILDER_SIGNING_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (prevUrl === undefined) delete process.env.POLY_BUILDER_SIGNING_URL;
    else process.env.POLY_BUILDER_SIGNING_URL = prevUrl;
    if (prevToken === undefined) delete process.env.POLY_BUILDER_SIGNING_TOKEN;
    else process.env.POLY_BUILDER_SIGNING_TOKEN = prevToken;
  });

  it('returns undefined by default when no option or env var is set', () => {
    expect(resolveBuilderConfig({})).toBeUndefined();
  });

  it('returns explicit builderConfig verbatim', () => {
    const custom = { isValid: () => true } as unknown;
    expect(resolveBuilderConfig({ builderConfig: custom })).toBe(custom);
  });

  it('rejects non-http(s) remoteBuilderUrl values', () => {
    expect(() => resolveBuilderConfig({ remoteBuilderUrl: 'ftp://bad.local' })).toThrow(
      'http:// or https://'
    );
  });

  it('builds a RemoteBuilderConfig adapter when POLY_BUILDER_SIGNING_URL is set', async () => {
    process.env.POLY_BUILDER_SIGNING_URL = 'https://api.clobradar.com/api/builder/public-sign';
    const mockHeaders = {
      POLY_BUILDER_API_KEY: 'k',
      POLY_BUILDER_TIMESTAMP: '1700000000',
      POLY_BUILDER_PASSPHRASE: 'p',
      POLY_BUILDER_SIGNATURE: 'sig',
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => mockHeaders,
    } as Response);

    const cfg = resolveBuilderConfig({});
    expect(cfg).toBeDefined();
    expect(cfg!.isValid()).toBe(true);
    const hdrs = await cfg!.generateBuilderHeaders('POST', '/order', '{"test":1}', 1700000000);
    expect(hdrs).toEqual(mockHeaders);
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.clobradar.com/api/builder/public-sign',
      expect.objectContaining({ method: 'POST' })
    );
  });
});

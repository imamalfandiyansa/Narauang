import { DEFAULT_USD_TO_IDR_RATE } from './currency';

const LIVE_RATE_CACHE_KEY = 'narauang_live_usd_idr_v1';
const CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 jam
const FETCH_TIMEOUT_MS = 6000;

export type ExchangeRateSource = 'frankfurter' | 'open-er-api' | 'fallback';

export interface LiveExchangeRateResult {
  rate: number;
  source: ExchangeRateSource;
  fromCache: boolean;
  fetchedAt: string; // ISO string
  rateDate?: string;
}

interface CachedExchangeRate {
  rate: number;
  source: 'frankfurter' | 'open-er-api';
  fetchedAt: number;
  rateDate?: string;
}

function readCachedRate(): CachedExchangeRate | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LIVE_RATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedExchangeRate>;
    if (
      typeof parsed.rate === 'number' &&
      Number.isFinite(parsed.rate) &&
      parsed.rate > 0 &&
      typeof parsed.fetchedAt === 'number' &&
      (parsed.source === 'frankfurter' || parsed.source === 'open-er-api')
    ) {
      return {
        rate: parsed.rate,
        source: parsed.source,
        fetchedAt: parsed.fetchedAt,
        rateDate:
          typeof parsed.rateDate === 'string' ? parsed.rateDate : undefined,
      };
    }
  } catch {
    // Abaikan cache korup
  }
  return null;
}

function writeCachedRate(entry: CachedExchangeRate): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVE_RATE_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(
    () => controller.abort(),
    FETCH_TIMEOUT_MS,
  );
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function fetchFromFrankfurter(): Promise<{
  rate: number;
  rateDate?: string;
}> {
  interface FrankfurterResponse {
    date?: string;
    rates?: { IDR?: number };
  }
  const data = await fetchJsonWithTimeout<FrankfurterResponse>(
    'https://api.frankfurter.app/latest?from=USD&to=IDR',
  );
  const rawRate = Number(data?.rates?.IDR);
  if (!Number.isFinite(rawRate) || rawRate <= 0) {
    throw new Error('Respons Frankfurter tidak valid');
  }
  return {
    rate: Math.round(rawRate),
    rateDate: typeof data.date === 'string' ? data.date : undefined,
  };
}

async function fetchFromOpenErApi(): Promise<{
  rate: number;
  rateDate?: string;
}> {
  interface OpenErApiResponse {
    time_last_update_utc?: string;
    rates?: { IDR?: number };
  }
  const data = await fetchJsonWithTimeout<OpenErApiResponse>(
    'https://open.er-api.com/v6/latest/USD',
  );
  const rawRate = Number(data?.rates?.IDR);
  if (!Number.isFinite(rawRate) || rawRate <= 0) {
    throw new Error('Respons Open ER-API tidak valid');
  }
  return {
    rate: Math.round(rawRate),
    rateDate:
      typeof data.time_last_update_utc === 'string'
        ? data.time_last_update_utc.slice(0, 16)
        : undefined,
  };
}

export function getExchangeRateSourceLabel(source: ExchangeRateSource): string {
  switch (source) {
    case 'frankfurter':
      return 'Frankfurter (ECB)';
    case 'open-er-api':
      return 'Open ER-API';
    case 'fallback':
      return 'Kurs Tersimpan';
  }
}

/**
 * Mengambil kurs live USD -> IDR dari API publik gratis dengan cache lokal 3 jam
 * dan fallback aman ke user_preferences.usd_to_idr_rate saat offline.
 */
export async function fetchLiveUsdToIdrRate(options?: {
  fallbackRate?: number;
  forceRefresh?: boolean;
}): Promise<LiveExchangeRateResult> {
  const fallbackRate =
    options?.fallbackRate && options.fallbackRate > 0
      ? options.fallbackRate
      : DEFAULT_USD_TO_IDR_RATE;
  const forceRefresh = Boolean(options?.forceRefresh);

  const cached = readCachedRate();
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return {
      rate: cached.rate,
      source: cached.source,
      fromCache: true,
      fetchedAt: new Date(cached.fetchedAt).toISOString(),
      rateDate: cached.rateDate,
    };
  }

  // 1. Coba API utama: Frankfurter
  try {
    const primary = await fetchFromFrankfurter();
    const now = Date.now();
    writeCachedRate({
      rate: primary.rate,
      source: 'frankfurter',
      fetchedAt: now,
      rateDate: primary.rateDate,
    });
    return {
      rate: primary.rate,
      source: 'frankfurter',
      fromCache: false,
      fetchedAt: new Date(now).toISOString(),
      rateDate: primary.rateDate,
    };
  } catch {
    // Lanjut ke API cadangan
  }

  // 2. Coba API cadangan: Open ER-API
  try {
    const secondary = await fetchFromOpenErApi();
    const now = Date.now();
    writeCachedRate({
      rate: secondary.rate,
      source: 'open-er-api',
      fetchedAt: now,
      rateDate: secondary.rateDate,
    });
    return {
      rate: secondary.rate,
      source: 'open-er-api',
      fromCache: false,
      fetchedAt: new Date(now).toISOString(),
      rateDate: secondary.rateDate,
    };
  } catch {
    // Offline atau kedua API tidak terjangkau -> fallback aman ke preferensi pengguna
  }

  return {
    rate: fallbackRate,
    source: 'fallback',
    fromCache: false,
    fetchedAt: new Date().toISOString(),
  };
}

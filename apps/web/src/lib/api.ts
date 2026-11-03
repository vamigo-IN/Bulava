/**
 * Browser API client. All calls go to the same origin (/api/v1/*), which
 * Next rewrites to the API, so auth cookies stay first-party and httpOnly.
 */

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: unknown };
}

let refreshing: Promise<boolean> | null = null;

// A lost local API connection otherwise leaves React Query and the UI waiting
// for the browser's long network timeout. Keep interactive navigation
// responsive and surface the normal error state instead.
const API_TIMEOUT_MS = 8_000;

async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/v1/auth/refresh', {
    method: 'POST',
    headers: { 'x-bulava-csrf': '1' },
    credentials: 'same-origin',
  })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}

export async function api<T>(path: string, options: { method?: Method; body?: unknown; headers?: Record<string, string> } = {}, retry = true): Promise<T> {
  const method = options.method ?? 'GET';
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      ...options.headers,
      ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}),
      'x-bulava-csrf': '1',
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: 'same-origin',
    cache: 'no-store',
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  const json = (await response.json().catch(() => null)) as Envelope<T> | null;

  // Only a missing or expired session means "sign in again". Other 401s answer a code (PIN, OTP,
  // two-step, a team invitation's code) and must never bounce anyone to the login page.
  const code = json?.error?.code;
  const sessionLost = response.status === 401 && (!code || code === 'UNAUTHENTICATED' || code === 'SESSION_EXPIRED');
  if (sessionLost && retry && !path.startsWith('/auth/') && !path.startsWith('/public/')) {
    if (await refreshSession()) return api<T>(path, options, false);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      // The whole address, query included: a checkout's plan or a template survives signing in again.
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
  }
  if (!response.ok || !json?.success) {
    // A plan limit: the dashboard offers to unlock more (lib/plan-limits).
    if ((code === 'PLAN_LIMIT_REACHED' || code === 'PLAN_UPGRADE_REQUIRED') && typeof window !== 'undefined') {
      const details = (json?.error?.details ?? {}) as { feature?: string; limit?: number | null };
      window.dispatchEvent(new CustomEvent('bulava:plan-limit', { detail: { code, feature: details.feature, limit: details.limit } }));
    }
    throw new ApiError(
      json?.error?.code ?? (response.status === 403 ? 'FORBIDDEN' : response.status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR'),
      json?.error?.message ?? 'Something went wrong.',
      response.status,
      json?.error?.details,
    );
  }
  return json.data as T;
}

export const apiGet = <T>(path: string) => api<T>(path);
export const apiPost = <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body: body ?? {} });
export const apiPut = <T>(path: string, body: unknown) => api<T>(path, { method: 'PUT', body });
export const apiPatch = <T>(path: string, body: unknown) => api<T>(path, { method: 'PATCH', body });
export const apiDelete = <T>(path: string) => api<T>(path, { method: 'DELETE' });

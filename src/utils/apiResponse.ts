export interface ParsedApiResponse<T = any> {
  ok: boolean;
  status: number;
  isJson: boolean;
  isHtml: boolean;
  /**
   * True when a static SPA host (like Firebase Hosting `** -> /index.html`)
   * intercepts an `/api/*` request and returns HTML instead of a backend response.
   */
  isStaticSpaFallback: boolean;
  contentType: string;
  data: T | null;
  error: string | null;
}

// Track within the current browser session if the deployment is static-only (e.g. Firebase Hosting without Express)
let backendApiStatus: 'unknown' | 'available' | 'static' = 'unknown';

export function isBackendApiMarkedStatic(): boolean {
  return backendApiStatus === 'static';
}

export function markBackendApiStatic(): void {
  backendApiStatus = 'static';
}

export function markBackendApiAvailable(): void {
  backendApiStatus = 'available';
}

/**
 * Safely parses a Fetch Response while verifying Content-Type.
 * Prevents raw `SyntaxError: Unexpected token '<', "<!doctype "...` crashes
 * when a server, proxy, or static host returns HTML instead of JSON.
 */
export async function parseJsonResponse<T = any>(
  res: Response,
  endpointLabel = 'API'
): Promise<ParsedApiResponse<T>> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const isJson = contentType.includes('application/json') || contentType.includes('+json');

  let rawText = '';
  try {
    rawText = await res.text();
  } catch (readErr) {
    console.error(`[${endpointLabel}] Failed to read response body:`, readErr);
    return {
      ok: false,
      status: res.status,
      isJson: false,
      isHtml: false,
      isStaticSpaFallback: false,
      contentType,
      data: null,
      error: 'সার্ভারের রেসপন্স পড়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
    };
  }

  const trimmed = rawText.trim();
  const isHtml =
    contentType.includes('text/html') ||
    trimmed.toLowerCase().startsWith('<!doctype') ||
    trimmed.toLowerCase().startsWith('<html');

  // Firebase Hosting / static SPA hosts rewrite missing /api/* paths to index.html (200/404/405).
  // Genuine backend server crashes (500/502/503) are NOT treated as static fallback.
  const isStaticSpaFallback = isHtml && (res.status === 200 || res.status === 404 || res.status === 405);

  if (isStaticSpaFallback) {
    markBackendApiStatic();
    console.warn(`[${endpointLabel}] Static hosting detected (HTML returned with Status ${res.status}); using Firestore verification fallback.`);
    return {
      ok: false,
      status: res.status,
      isJson: false,
      isHtml: true,
      isStaticSpaFallback: true,
      contentType,
      data: null,
      error: 'Static hosting detected; backend verification API is not deployed.',
    };
  }

  if (!isJson || isHtml) {
    console.error(`[${endpointLabel}] Expected JSON but received non-JSON response`, {
      status: res.status,
      url: res.url,
      contentType: contentType || '(missing)',
      preview: trimmed.slice(0, 160),
    });

    return {
      ok: false,
      status: res.status,
      isJson: false,
      isHtml,
      isStaticSpaFallback: false,
      contentType,
      data: null,
      error: isHtml
        ? `সার্ভার ভেরিফিকেশন API (Status ${res.status}) JSON-এর বদলে HTML পেজ পাঠিয়েছে। অনুগ্রহ করে ব্যাকএন্ড সার্ভার বা API রাউটিং যাচাই করুন।`
        : `সার্ভার ভেরিফিকেশন API (Status ${res.status}) থেকে অবৈধ রেসপন্স পাওয়া গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।`,
    };
  }

  if (!trimmed) {
    markBackendApiAvailable();
    return {
      ok: res.ok,
      status: res.status,
      isJson: true,
      isHtml: false,
      isStaticSpaFallback: false,
      contentType,
      data: null,
      error: res.ok ? null : `সার্ভার থেকে খালি রেসপন্স পাওয়া গেছে (Status ${res.status})।`,
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as T;
    markBackendApiAvailable();
    return {
      ok: res.ok,
      status: res.status,
      isJson: true,
      isHtml: false,
      isStaticSpaFallback: false,
      contentType,
      data: parsed,
      error: res.ok ? null : (parsed as any)?.error || `সার্ভার এরর (Status ${res.status})।`,
    };
  } catch (parseErr) {
    console.error(`[${endpointLabel}] Invalid JSON payload received`, {
      status: res.status,
      url: res.url,
      contentType,
      preview: trimmed.slice(0, 160),
      parseErr,
    });
    return {
      ok: false,
      status: res.status,
      isJson: false,
      isHtml: false,
      isStaticSpaFallback: false,
      contentType,
      data: null,
      error: `সার্ভার ভেরিফিকেশন API (Status ${res.status}) থেকে সঠিক JSON পাওয়া যায়নি।`,
    };
  }
}

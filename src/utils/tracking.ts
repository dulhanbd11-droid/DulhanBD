import { parseJsonResponse, isBackendApiMarkedStatic } from './apiResponse';

export interface TrackingUserData {
  phone?: string;
  email?: string;
  name?: string;
  country?: string;
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift();
  }
  return undefined;
}

function getFbcFromUrlOrCookie(): string | undefined {
  const existingFbc = getCookie('_fbc');
  if (existingFbc) return existingFbc;

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fbclid = params.get('fbclid');
    if (fbclid) {
      return `fb.1.${Date.now()}.${fbclid}`;
    }
  }
  return undefined;
}

export function generateEventId(prefix = 'evt'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export const trackPixelEvent = (
  eventName: string,
  data: Record<string, any> = {},
  userData?: TrackingUserData
) => {
  if (typeof window === 'undefined') return;

  const eventId = generateEventId(eventName.toLowerCase());

  if ((window as any).fbq) {
    try {
      (window as any).fbq('track', eventName, data, { eventID: eventId });
    } catch (err) {
      console.warn('fbq track error:', err);
    }
  }

  if (isBackendApiMarkedStatic()) return;

  const fbp = getCookie('_fbp');
  const fbc = getFbcFromUrlOrCookie();

  fetch('/api/capi', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      eventName,
      eventId,
      data,
      userData,
      fbp,
      fbc,
      sourceUrl: window.location.href,
    }),
  })
    .then((res) => parseJsonResponse(res, 'POST /api/capi'))
    .catch((err) => {
      console.warn('CAPI dispatch warning:', err);
    });
};

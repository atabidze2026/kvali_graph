const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

export interface GoogleUserProfile {
  email: string;
  fullName: string;
  avatarUrl?: string;
  emailVerified: boolean;
}

export type GoogleSignInErrorCode =
  | 'NOT_CONFIGURED'
  | 'SCRIPT_LOAD_FAILED'
  | 'POPUP_CLOSED'
  | 'ACCESS_DENIED'
  | 'PROFILE_FETCH_FAILED'
  | 'EMAIL_NOT_VERIFIED'
  | 'UNKNOWN';

export type GoogleSignInResult =
  | { ok: true; profile: GoogleUserProfile }
  | { ok: false; code: GoogleSignInErrorCode; message?: string };

let gisScriptPromise: Promise<void> | null = null;

export function getGoogleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
}

export function isGoogleAuthConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) {
    return gisScriptPromise;
  }

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      if (window.google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisScriptPromise = null;
          reject(new Error('Failed to load Google Identity Services script'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error('Failed to load Google Identity Services script'));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export async function signInWithGooglePopup(): Promise<GoogleSignInResult> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    return { ok: false, code: 'NOT_CONFIGURED' };
  }

  try {
    await loadGoogleIdentityScript();
  } catch (err) {
    return {
      ok: false,
      code: 'SCRIPT_LOAD_FAILED',
      message: err instanceof Error ? err.message : undefined,
    };
  }

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    return { ok: false, code: 'SCRIPT_LOAD_FAILED' };
  }

  const tokenResult = await new Promise<
    { ok: true; accessToken: string } | { ok: false; code: GoogleSignInErrorCode; message?: string }
  >((resolve) => {
    let settled = false;
    const finish = (
      result:
        | { ok: true; accessToken: string }
        | { ok: false; code: GoogleSignInErrorCode; message?: string }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    try {
      const client = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: (response) => {
          if (response.error) {
            finish({
              ok: false,
              code: response.error === 'access_denied' ? 'ACCESS_DENIED' : 'UNKNOWN',
              message: response.error_description || response.error,
            });
            return;
          }
          if (!response.access_token) {
            finish({ ok: false, code: 'UNKNOWN', message: 'Missing access token' });
            return;
          }
          finish({ ok: true, accessToken: response.access_token });
        },
        error_callback: (err) => {
          if (err?.type === 'popup_closed') {
            finish({ ok: false, code: 'POPUP_CLOSED' });
            return;
          }
          finish({
            ok: false,
            code: 'UNKNOWN',
            message: err?.message || err?.type,
          });
        },
      });

      client.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      finish({
        ok: false,
        code: 'UNKNOWN',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  });

  if (!tokenResult.ok) {
    return tokenResult;
  }

  try {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
      },
    });
    if (!res.ok) {
      return { ok: false, code: 'PROFILE_FETCH_FAILED' };
    }
    const data = (await res.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      given_name?: string;
      picture?: string;
    };

    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    if (!email) {
      return { ok: false, code: 'PROFILE_FETCH_FAILED' };
    }
    if (!data.email_verified) {
      return { ok: false, code: 'EMAIL_NOT_VERIFIED' };
    }

    const fallbackName = email.split('@')[0] || 'Google User';
    const fullName =
      (typeof data.name === 'string' && data.name.trim()) ||
      (typeof data.given_name === 'string' && data.given_name.trim()) ||
      fallbackName;

    return {
      ok: true,
      profile: {
        email,
        fullName,
        avatarUrl: typeof data.picture === 'string' ? data.picture : undefined,
        emailVerified: true,
      },
    };
  } catch (err) {
    return {
      ok: false,
      code: 'PROFILE_FETCH_FAILED',
      message: err instanceof Error ? err.message : undefined,
    };
  }
}

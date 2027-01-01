import type { AuthProvider, SafeUserView, UserRole } from './authStore';
import type { Language } from '../types/graph';

const ANALYTICS_STORAGE_KEY = 'kvali_graph_analytics_v1';

export type ToolKey =
  | 'tab:canvas'
  | 'tab:timeline'
  | 'tab:matrix'
  | 'tab:templates'
  | 'tab:export'
  | 'modal:add_entity'
  | 'modal:paste_text'
  | 'modal:report'
  | 'modal:opsec'
  | 'modal:admin';

export interface UserAnalyticsRecord {
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  authProvider: AuthProvider;
  registeredAt: string;
  lastLoginAt: string | null;
  loginCount: number;
  totalTimeSeconds: number;
  lastSource: string;
  lastDevice: string;
  lastTimezone: string;
  toolUsage: Partial<Record<ToolKey, number>>;
}

export const TOOL_LABELS: Record<ToolKey, { ka: string; en: string }> = {
  'tab:canvas': { ka: 'გრაფის კანვასი', en: 'Graph Canvas' },
  'tab:timeline': { ka: 'ტაიმლაინი', en: 'Timeline' },
  'tab:matrix': { ka: 'მატრიცა', en: 'Matrix' },
  'tab:templates': { ka: 'შაბლონები', en: 'Templates' },
  'tab:export': { ka: 'ექსპორტი', en: 'Export' },
  'modal:add_entity': { ka: 'ელემენტის დამატება', en: 'Add Entity' },
  'modal:paste_text': { ka: 'ტექსტიდან ამოღება (AI)', en: 'Extract from Text (AI)' },
  'modal:report': { ka: 'AI ანგარიში', en: 'AI Report' },
  'modal:opsec': { ka: 'OPSEC პარამეტრები', en: 'OPSEC Modal' },
  'modal:admin': { ka: 'ადმინ პანელი', en: 'Admin Panel' },
};

function readStore(): Record<string, UserAnalyticsRecord> {
  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(data: Record<string, UserAnalyticsRecord>): void {
  try {
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function detectSource(): string {
  if (typeof document === 'undefined') return 'Direct';
  const ref = document.referrer?.trim();
  if (!ref) return 'Direct';
  try {
    const u = new URL(ref);
    return u.hostname || ref;
  } catch {
    return ref;
  }
}

function detectDevice(): string {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent || '';
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X/i.test(ua)
    ? 'macOS'
    : /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad/i.test(ua)
    ? 'iOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'OS';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${browser} · ${os}${isMobile ? ' (Mobile)' : ''}`;
}

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function recordUserLogin(user: SafeUserView): void {
  const store = readStore();
  const existing = store[user.id];
  const now = new Date().toISOString();

  store[user.id] = {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider || 'local',
    registeredAt: existing?.registeredAt || user.createdAt || now,
    lastLoginAt: now,
    loginCount: (existing?.loginCount || 0) + 1,
    totalTimeSeconds: existing?.totalTimeSeconds || 0,
    lastSource: detectSource(),
    lastDevice: detectDevice(),
    lastTimezone: detectTimezone(),
    toolUsage: existing?.toolUsage || {},
  };

  writeStore(store);
  void postAnalyticsEvent({
    action: 'login',
    ...store[user.id],
  });
}

async function postAnalyticsEvent(payload: Record<string, unknown>): Promise<void> {
  try {
    await fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking fallback when backend DB is not configured
  }
}

export async function fetchRemoteUserAnalytics(): Promise<{
  ok: boolean;
  records: UserAnalyticsRecord[];
}> {
  try {
    const res = await fetch('/api/analytics');
    if (!res.ok) return { ok: false, records: [] };
    const data = (await res.json()) as {
      ok?: boolean;
      records?: UserAnalyticsRecord[];
    };
    if (!data.ok || !Array.isArray(data.records)) {
      return { ok: false, records: [] };
    }
    return { ok: true, records: data.records };
  } catch {
    return { ok: false, records: [] };
  }
}

export function addUserSessionTime(userId: string, seconds: number): void {
  if (!userId || seconds <= 0) return;
  const store = readStore();
  const rec = store[userId];
  if (!rec) return;
  rec.totalTimeSeconds = (rec.totalTimeSeconds || 0) + seconds;
  writeStore(store);
  void postAnalyticsEvent({ action: 'heartbeat', userId, seconds });
}

export function recordToolUsage(userId: string, tool: ToolKey): void {
  if (!userId) return;
  const store = readStore();
  const rec = store[userId];
  if (!rec) return;
  rec.toolUsage = rec.toolUsage || {};
  rec.toolUsage[tool] = (rec.toolUsage[tool] || 0) + 1;
  writeStore(store);
  void postAnalyticsEvent({ action: 'tool', userId, tool });
}

export function getAllUserAnalytics(): UserAnalyticsRecord[] {
  const store = readStore();
  return Object.values(store).sort((a, b) => {
    const ta = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
    const tb = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
    return tb - ta;
  });
}

export function getGlobalToolUsage(): Array<{ key: ToolKey; count: number }> {
  const store = readStore();
  const totals: Partial<Record<ToolKey, number>> = {};
  for (const rec of Object.values(store)) {
    if (!rec.toolUsage) continue;
    for (const [k, v] of Object.entries(rec.toolUsage)) {
      const tk = k as ToolKey;
      totals[tk] = (totals[tk] || 0) + (v || 0);
    }
  }
  return Object.entries(totals)
    .map(([key, count]) => ({ key: key as ToolKey, count: count || 0 }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function getTopToolForUser(rec: UserAnalyticsRecord): { key: ToolKey; count: number } | null {
  const entries = Object.entries(rec.toolUsage || {}) as Array<[ToolKey, number]>;
  if (entries.length === 0) return null;
  entries.sort((a, b) => (b[1] || 0) - (a[1] || 0));
  return entries[0][1] > 0 ? { key: entries[0][0], count: entries[0][1] } : null;
}

export function formatDuration(totalSeconds: number, lang: Language): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (lang === 'ka') {
    if (hours > 0) return `${hours} სთ ${mins} წთ`;
    if (mins > 0) return `${mins} წთ ${secs} წმ`;
    return `${secs} წმ`;
  }
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

interface SupabaseRow {
  user_id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'analyst';
  auth_provider: 'local' | 'google';
  registered_at: string;
  last_login_at: string | null;
  login_count: number;
  total_time_seconds: number;
  last_source: string;
  last_device: string;
  last_timezone: string;
  tool_usage: Record<string, number>;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

function rowToRecord(r: SupabaseRow) {
  return {
    userId: r.user_id,
    fullName: r.full_name,
    email: r.email,
    role: r.role === 'admin' ? 'admin' : 'analyst',
    authProvider: r.auth_provider === 'google' ? 'google' : 'local',
    registeredAt: r.registered_at,
    lastLoginAt: r.last_login_at,
    loginCount: r.login_count || 0,
    totalTimeSeconds: r.total_time_seconds || 0,
    lastSource: r.last_source || 'Direct',
    lastDevice: r.last_device || 'Unknown',
    lastTimezone: r.last_timezone || 'UTC',
    toolUsage: r.tool_usage && typeof r.tool_usage === 'object' ? r.tool_usage : {},
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    res.status(503).json({
      ok: false,
      code: 'DB_NOT_CONFIGURED',
      error: 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured.',
    });
    return;
  }

  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    'Content-Type': 'application/json',
  };

  if (req.method === 'GET') {
    try {
      const dbRes = await fetch(
        `${cfg.url}/rest/v1/user_analytics?select=*&order=last_login_at.desc.nullslast`,
        { headers }
      );
      if (!dbRes.ok) {
        res.status(dbRes.status).json({
          ok: false,
          code: 'DB_ERROR',
          error: 'Failed to load analytics.',
        });
        return;
      }
      const rows = (await dbRes.json()) as SupabaseRow[];
      res.status(200).json({
        ok: true,
        source: 'supabase',
        records: rows.map(rowToRecord),
      });
    } catch {
      res.status(502).json({ ok: false, code: 'DB_ERROR', error: 'Database unreachable.' });
    }
    return;
  }

  if (req.method === 'POST') {
    const body = (req.body || {}) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';

    if (!userId || !['login', 'heartbeat', 'tool'].includes(action)) {
      res.status(400).json({ ok: false, code: 'INVALID_INPUT', error: 'Invalid payload.' });
      return;
    }

    try {
      // Load existing row if present
      const getRes = await fetch(
        `${cfg.url}/rest/v1/user_analytics?user_id=eq.${encodeURIComponent(userId)}&limit=1`,
        { headers }
      );
      const existingRows = getRes.ok ? ((await getRes.json()) as SupabaseRow[]) : [];
      const existing = existingRows[0] || null;
      const now = new Date().toISOString();

      let nextRow: SupabaseRow & { updated_at: string };

      if (action === 'login') {
        nextRow = {
          user_id: userId,
          full_name: typeof body.fullName === 'string' ? body.fullName.slice(0, 120) : existing?.full_name || 'User',
          email: typeof body.email === 'string' ? body.email.slice(0, 180) : existing?.email || '',
          role: body.role === 'admin' ? 'admin' : existing?.role || 'analyst',
          auth_provider: body.authProvider === 'google' ? 'google' : existing?.auth_provider || 'local',
          registered_at: existing?.registered_at || (typeof body.registeredAt === 'string' ? body.registeredAt : now),
          last_login_at: now,
          login_count: (existing?.login_count || 0) + 1,
          total_time_seconds: existing?.total_time_seconds || 0,
          last_source: typeof body.lastSource === 'string' ? body.lastSource.slice(0, 120) : existing?.last_source || 'Direct',
          last_device: typeof body.lastDevice === 'string' ? body.lastDevice.slice(0, 120) : existing?.last_device || 'Unknown',
          last_timezone: typeof body.lastTimezone === 'string' ? body.lastTimezone.slice(0, 80) : existing?.last_timezone || 'UTC',
          tool_usage: existing?.tool_usage || {},
          updated_at: now,
        };
      } else if (action === 'heartbeat') {
        if (!existing) {
          res.status(200).json({ ok: true, skipped: true });
          return;
        }
        const rawSec = Number(body.seconds || 0);
        const addSec = Number.isFinite(rawSec) ? Math.max(1, Math.min(120, Math.floor(rawSec))) : 0;
        nextRow = {
          ...existing,
          total_time_seconds: (existing.total_time_seconds || 0) + addSec,
          updated_at: now,
        };
      } else {
        // action === 'tool'
        if (!existing) {
          res.status(200).json({ ok: true, skipped: true });
          return;
        }
        const tool = typeof body.tool === 'string' ? body.tool.slice(0, 64) : '';
        if (!tool) {
          res.status(400).json({ ok: false, code: 'INVALID_INPUT', error: 'Missing tool key.' });
          return;
        }
        const nextTools = { ...(existing.tool_usage || {}) };
        nextTools[tool] = (nextTools[tool] || 0) + 1;
        nextRow = {
          ...existing,
          tool_usage: nextTools,
          updated_at: now,
        };
      }

      const upsertRes = await fetch(`${cfg.url}/rest/v1/user_analytics?on_conflict=user_id`, {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(nextRow),
      });

      if (!upsertRes.ok) {
        res.status(upsertRes.status).json({
          ok: false,
          code: 'DB_ERROR',
          error: 'Failed to save analytics event.',
        });
        return;
      }

      res.status(200).json({ ok: true });
    } catch {
      res.status(502).json({ ok: false, code: 'DB_ERROR', error: 'Database unreachable.' });
    }
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  res.status(405).json({ ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Use GET or POST.' });
}

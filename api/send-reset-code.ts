import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Use POST.' });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      ok: false,
      code: 'EMAIL_SERVICE_NOT_CONFIGURED',
      error: 'RESEND_API_KEY is not configured in environment variables.',
    });
    return;
  }

  const body = (req.body || {}) as {
    email?: unknown;
    code?: unknown;
    lang?: unknown;
  };
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const ka = body.lang !== 'en';

  if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_INPUT',
      error: 'A valid email and 6-digit recovery code are required.',
    });
    return;
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Kvali...Graph <onboarding@resend.dev>';
  const subject = ka
    ? 'Kvali...Graph — პაროლის აღდგენის კოდი'
    : 'Kvali...Graph — Password Recovery Code';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0b1120; color: #e2e8f0; border-radius: 12px;">
      <h2 style="margin: 0 0 12px; color: #22d3ee; font-size: 20px;">Kvali...Graph</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: #cbd5e1;">
        ${
          ka
            ? 'თქვენ მოითხოვეთ პაროლის აღდგენა. გამოიყენეთ ქვემოთ მოცემული ერთჯერადი 6-ნიშნა კოდი (მოქმედებს 10 წუთის განმავლობაში):'
            : 'You requested a password reset. Use the one-time 6-digit code below (valid for 10 minutes):'
        }
      </p>
      <div style="padding: 16px; text-align: center; background: #111827; border: 1px solid #334155; border-radius: 8px; margin-bottom: 16px;">
        <span style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.3em; color: #22d3ee;">${code}</span>
      </div>
      <p style="margin: 0; font-size: 12px; color: #94a3b8;">
        ${
          ka
            ? 'თუ ეს მოთხოვნა თქვენ არ გაგიგზავნიათ, შეგიძლიათ უგულებელყოთ ეს წერილი.'
            : 'If you did not request this reset, you can safely ignore this email.'
        }
      </p>
    </div>
  `.trim();

  const text = ka
    ? `Kvali...Graph პაროლის აღდგენის კოდი: ${code} (მოქმედებს 10 წუთის განმავლობაში).`
    : `Your Kvali...Graph password recovery code is: ${code} (valid for 10 minutes).`;

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject,
        html,
        text,
      }),
    });

    const data = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };

    if (!resendRes.ok) {
      res.status(resendRes.status).json({
        ok: false,
        code: 'EMAIL_SEND_FAILED',
        error: data.message || 'Failed to send recovery email via Resend.',
      });
      return;
    }

    res.status(200).json({ ok: true, id: data.id || null });
  } catch {
    res.status(502).json({
      ok: false,
      code: 'EMAIL_SEND_FAILED',
      error: 'Could not reach Resend API.',
    });
  }
}

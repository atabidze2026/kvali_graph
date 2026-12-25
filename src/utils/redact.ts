import type { EntityType } from '../types/graph';

const EMAIL_RE = /\b([a-zA-Z0-9._%+-])([a-zA-Z0-9._%+-]*?)@([a-zA-Z0-9-])([a-zA-Z0-9.-]*?)(\.[a-zA-Z]{2,})\b/g;
const IPV4_RE = /\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g;
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{2,4}[\s.-]?\d{2,4}(?:[\s.-]?\d{1,4})?\b/g;

function maskEmailToken(full: string, first: string, _rest: string, domFirst: string, _domRest: string, tld: string): string {
  if (!full.includes('@')) return full;
  return `${first}••••@${domFirst}•••${tld}`;
}

export function maskSensitiveText(text: string, entityType?: EntityType): string {
  if (!text) return text;

  let result = text.replace(EMAIL_RE, maskEmailToken);
  result = result.replace(IPV4_RE, (_m, a: string, _b: string, _c: string, d: string) => `${a}.•••.•••.${d}`);

  // If entity is explicitly phone/email/ip, ensure even unusual formats are masked
  if (entityType === 'email' && !result.includes('•')) {
    const atIdx = result.indexOf('@');
    if (atIdx > 0) {
      const domain = result.slice(atIdx + 1);
      const dotIdx = domain.lastIndexOf('.');
      const tld = dotIdx >= 0 ? domain.slice(dotIdx) : '';
      return `${result[0]}••••@${domain[0] || '•'}•••${tld}`;
    }
    return '••••@••••';
  }

  if (entityType === 'ip' && !result.includes('•')) {
    // Handles IPv6 or CIDR
    if (result.includes(':')) {
      const parts = result.split(':');
      return `${parts[0] || ''}:••••:••••:${parts[parts.length - 1] || ''}`;
    }
    return '•••.•••.•••.•••';
  }

  if (entityType === 'phone') {
    const digits = result.replace(/\D/g, '');
    if (digits.length >= 4) {
      const prefix = result.trim().startsWith('+') ? `+${digits.slice(0, Math.min(2, digits.length - 2))} ` : '';
      return `${prefix}••• ••• ••${digits.slice(-2)}`;
    }
    return '••• ••• ••••';
  }

  // Mask phone numbers embedded inside general text (require at least 7 digits)
  result = result.replace(PHONE_RE, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) return match;
    // Skip ISO-like dates such as 2026-12-20
    if (/^(?:19|20)\d{2}-\d{2}-\d{2}$/.test(match.trim())) return match;
    const prefix = match.trim().startsWith('+') ? `+${digits.slice(0, Math.min(2, digits.length - 2))} ` : '';
    return `${prefix}••• ••• ••${digits.slice(-2)}`;
  });

  return result;
}

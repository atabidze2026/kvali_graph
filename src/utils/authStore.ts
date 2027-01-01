export type UserRole = 'admin' | 'analyst';
export type AuthProvider = 'local' | 'google';

export interface StoredUserRecord {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  passwordSalt: string;
  passwordHash: string;
  mustChangePassword: boolean;
  createdAt: string;
  authProvider?: AuthProvider;
  avatarUrl?: string;
}

export interface SafeUserView {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
  createdAt: string;
  authProvider?: AuthProvider;
  avatarUrl?: string;
}

export interface AuthSession {
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  authProvider?: AuthProvider;
  avatarUrl?: string;
}

const STORAGE_USERS_KEY = 'kvali_graph_users_v1';
const SESSION_STORAGE_KEY = 'kvali_graph_session_v1';
const RESET_STORAGE_KEY = 'kvali_graph_pwd_reset_v1';
const RESET_CODE_TTL_MS = 10 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;

interface StoredResetRecord {
  email: string;
  salt: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

const DEFAULT_ADMIN_EMAIL = 'a.tabidze2024@gmail.com';
const DEFAULT_ADMIN_NAME = 'System Administrator';
// Encoded strictly for client-side simulation seed bootstrap — never stored in plaintext in localStorage.
const ADMIN_RESET_REV_KEY = 'kvali_graph_admin_reset_rev_v2';
const ADMIN_EMAIL_REV_KEY = 'kvali_graph_admin_email_rev_v3';
// Temporary password seed: Kvali#2027!Tmp
const DEFAULT_ADMIN_SEED_CODES = [
  75, 118, 97, 108, 105, 35, 50, 48, 50, 55, 33, 84, 109, 112,
];

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(length = 16): string {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}`;
  const data = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export function generateTemporaryPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%*?';
  const all = upper + lower + digits + symbols;

  const pick = (pool: string): string => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return pool[buf[0] % pool.length];
  };

  const chars: string[] = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle using Web Crypto RNG
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function toSafeUserView(user: StoredUserRecord): SafeUserView {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    authProvider: user.authProvider,
    avatarUrl: user.avatarUrl,
  };
}

function readRawUsers(): StoredUserRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (u): u is StoredUserRecord =>
        Boolean(u) &&
        typeof u.id === 'string' &&
        typeof u.email === 'string' &&
        typeof u.passwordHash === 'string' &&
        typeof u.passwordSalt === 'string'
    );
  } catch {
    return [];
  }
}

function writeRawUsers(users: StoredUserRecord[]): void {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

export async function ensureSeedAdminAccount(): Promise<void> {
  const existing = readRawUsers();
  if (existing.length > 0) {
    if (localStorage.getItem(ADMIN_RESET_REV_KEY) !== 'done') {
      const adminIdx = existing.findIndex(
        (u) => u.id === 'user-admin-seed' || u.email.toLowerCase() === DEFAULT_ADMIN_EMAIL
      );
      if (adminIdx !== -1) {
        const salt = generateSaltHex(16);
        const tempPwd = String.fromCharCode(...DEFAULT_ADMIN_SEED_CODES);
        const passwordHash = await hashPasswordWithSalt(tempPwd, salt);
        const next = [...existing];
        next[adminIdx] = {
          ...next[adminIdx],
          passwordSalt: salt,
          passwordHash,
          mustChangePassword: true,
        };
        writeRawUsers(next);
      }
      localStorage.setItem(ADMIN_RESET_REV_KEY, 'done');
    }
    if (localStorage.getItem(ADMIN_EMAIL_REV_KEY) !== 'done') {
      const fresh = readRawUsers();
      const adminIdx = fresh.findIndex(
        (u) => u.id === 'user-admin-seed' || u.email.toLowerCase() === 'admin@osintel.ge'
      );
      if (adminIdx !== -1 && fresh[adminIdx].email.toLowerCase() !== DEFAULT_ADMIN_EMAIL) {
        const next = [...fresh];
        next[adminIdx] = { ...next[adminIdx], email: DEFAULT_ADMIN_EMAIL };
        writeRawUsers(next);
      }
      localStorage.setItem(ADMIN_EMAIL_REV_KEY, 'done');
    }
    return;
  }

  const salt = generateSaltHex(16);
  const initialTemp = String.fromCharCode(...DEFAULT_ADMIN_SEED_CODES);
  const passwordHash = await hashPasswordWithSalt(initialTemp, salt);

  const adminRecord: StoredUserRecord = {
    id: 'user-admin-seed',
    fullName: DEFAULT_ADMIN_NAME,
    email: DEFAULT_ADMIN_EMAIL,
    role: 'admin',
    passwordSalt: salt,
    passwordHash,
    mustChangePassword: true,
    createdAt: new Date().toISOString(),
  };

  writeRawUsers([adminRecord]);
  localStorage.setItem(ADMIN_RESET_REV_KEY, 'done');
  localStorage.setItem(ADMIN_EMAIL_REV_KEY, 'done');
}

export function listSafeUsers(): SafeUserView[] {
  return readRawUsers().map(toSafeUserView);
}

export function getStoredUserById(userId: string): SafeUserView | null {
  const found = readRawUsers().find((u) => u.id === userId);
  return found ? toSafeUserView(found) : null;
}

export function readSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.userId !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.fullName !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'analyst')
    ) {
      return null;
    }
    // Verify user still exists in store
    const record = readRawUsers().find((u) => u.id === parsed.userId);
    if (!record) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return {
      userId: record.id,
      fullName: record.fullName,
      email: record.email,
      role: record.role,
      authProvider: record.authProvider,
      avatarUrl: record.avatarUrl,
    };
  } catch {
    return null;
  }
}

export function saveSession(user: SafeUserView): AuthSession {
  const session: AuthSession = {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider,
    avatarUrl: user.avatarUrl,
  };
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session;
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

export async function authenticateUser(
  emailInput: string,
  passwordInput: string
): Promise<{ ok: true; user: SafeUserView } | { ok: false; code: 'INVALID_CREDENTIALS' }> {
  await ensureSeedAdminAccount();
  const normalizedEmail = emailInput.trim().toLowerCase();
  const users = readRawUsers();
  const match = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!match) {
    return { ok: false, code: 'INVALID_CREDENTIALS' };
  }

  const candidateHash = await hashPasswordWithSalt(passwordInput, match.passwordSalt);
  if (!timingSafeEqualHex(candidateHash, match.passwordHash)) {
    return { ok: false, code: 'INVALID_CREDENTIALS' };
  }

  return { ok: true, user: toSafeUserView(match) };
}

export async function registerAnalystAccount(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: SafeUserView }
  | { ok: false; code: 'INVALID_INPUT' | 'INVALID_EMAIL' | 'WEAK_PASSWORD' | 'EMAIL_EXISTS' }
> {
  await ensureSeedAdminAccount();
  const fullName = params.fullName.trim();
  const email = params.email.trim().toLowerCase();
  if (!fullName || fullName.length < 2) {
    return { ok: false, code: 'INVALID_INPUT' };
  }
  if (!isValidEmail(email)) {
    return { ok: false, code: 'INVALID_EMAIL' };
  }
  if (params.password.length < 8) {
    return { ok: false, code: 'WEAK_PASSWORD' };
  }

  const users = readRawUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, code: 'EMAIL_EXISTS' };
  }

  const salt = generateSaltHex(16);
  const passwordHash = await hashPasswordWithSalt(params.password, salt);
  const record: StoredUserRecord = {
    id: `user-${Date.now()}-${generateSaltHex(3)}`,
    fullName,
    email,
    role: 'analyst',
    passwordSalt: salt,
    passwordHash,
    mustChangePassword: false,
    createdAt: new Date().toISOString(),
  };
  writeRawUsers([...users, record]);
  return { ok: true, user: toSafeUserView(record) };
}

export async function authenticateWithGoogleProfile(params: {
  email: string;
  fullName: string;
  avatarUrl?: string;
  emailVerified: boolean;
}): Promise<
  | { ok: true; user: SafeUserView }
  | { ok: false; code: 'INVALID_EMAIL' | 'EMAIL_NOT_VERIFIED' }
> {
  await ensureSeedAdminAccount();
  const email = params.email.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, code: 'INVALID_EMAIL' };
  }
  if (!params.emailVerified) {
    return { ok: false, code: 'EMAIL_NOT_VERIFIED' };
  }

  const users = readRawUsers();
  const existingIdx = users.findIndex((u) => u.email.toLowerCase() === email);
  if (existingIdx !== -1) {
    const existing = users[existingIdx];
    const updated: StoredUserRecord = {
      ...existing,
      avatarUrl: params.avatarUrl || existing.avatarUrl,
      fullName: existing.fullName || params.fullName.trim() || email.split('@')[0],
      authProvider: existing.authProvider || 'google',
    };
    const nextList = [...users];
    nextList[existingIdx] = updated;
    writeRawUsers(nextList);
    return { ok: true, user: toSafeUserView(updated) };
  }

  const salt = generateSaltHex(16);
  const randomSecret = generateSaltHex(32);
  const passwordHash = await hashPasswordWithSalt(randomSecret, salt);
  const record: StoredUserRecord = {
    id: `user-google-${Date.now()}-${generateSaltHex(3)}`,
    fullName: params.fullName.trim() || email.split('@')[0] || 'Google User',
    email,
    role: 'analyst',
    passwordSalt: salt,
    passwordHash,
    mustChangePassword: false,
    createdAt: new Date().toISOString(),
    authProvider: 'google',
    avatarUrl: params.avatarUrl,
  };
  writeRawUsers([...users, record]);
  return { ok: true, user: toSafeUserView(record) };
}

function generateResetCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const num = buf[0] % 1_000_000;
  return String(num).padStart(6, '0');
}

export function clearPendingPasswordReset(): void {
  sessionStorage.removeItem(RESET_STORAGE_KEY);
}

export async function requestPasswordReset(emailInput: string): Promise<
  | {
      ok: true;
      email: string;
      codeOnce: string;
      expiresAt: number;
      isGoogleAccount: boolean;
    }
  | { ok: false; code: 'INVALID_EMAIL' | 'NOT_FOUND' }
> {
  await ensureSeedAdminAccount();
  const email = emailInput.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, code: 'INVALID_EMAIL' };
  }

  const users = readRawUsers();
  const match = users.find((u) => u.email.toLowerCase() === email);
  if (!match) {
    return { ok: false, code: 'NOT_FOUND' };
  }

  const codeOnce = generateResetCode();
  const salt = generateSaltHex(16);
  const codeHash = await hashPasswordWithSalt(codeOnce, salt);
  const expiresAt = Date.now() + RESET_CODE_TTL_MS;

  const record: StoredResetRecord = {
    email,
    salt,
    codeHash,
    expiresAt,
    attempts: 0,
  };
  sessionStorage.setItem(RESET_STORAGE_KEY, JSON.stringify(record));

  return {
    ok: true,
    email,
    codeOnce,
    expiresAt,
    isGoogleAccount: match.authProvider === 'google',
  };
}

export async function confirmPasswordReset(params: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<
  | { ok: true; user: SafeUserView }
  | {
      ok: false;
      code:
        | 'WEAK_PASSWORD'
        | 'NO_ACTIVE_RESET'
        | 'CODE_EXPIRED'
        | 'INVALID_CODE'
        | 'TOO_MANY_ATTEMPTS'
        | 'NOT_FOUND';
      attemptsRemaining?: number;
    }
> {
  if (params.newPassword.length < 8) {
    return { ok: false, code: 'WEAK_PASSWORD' };
  }

  const email = params.email.trim().toLowerCase();
  const raw = sessionStorage.getItem(RESET_STORAGE_KEY);
  if (!raw) {
    return { ok: false, code: 'NO_ACTIVE_RESET' };
  }

  let record: StoredResetRecord;
  try {
    record = JSON.parse(raw) as StoredResetRecord;
  } catch {
    clearPendingPasswordReset();
    return { ok: false, code: 'NO_ACTIVE_RESET' };
  }

  if (
    !record ||
    record.email !== email ||
    typeof record.salt !== 'string' ||
    typeof record.codeHash !== 'string' ||
    typeof record.expiresAt !== 'number'
  ) {
    return { ok: false, code: 'NO_ACTIVE_RESET' };
  }

  if (Date.now() > record.expiresAt) {
    clearPendingPasswordReset();
    return { ok: false, code: 'CODE_EXPIRED' };
  }

  if (record.attempts >= RESET_MAX_ATTEMPTS) {
    clearPendingPasswordReset();
    return { ok: false, code: 'TOO_MANY_ATTEMPTS' };
  }

  const candidateHash = await hashPasswordWithSalt(params.code.trim(), record.salt);
  if (!timingSafeEqualHex(candidateHash, record.codeHash)) {
    const nextAttempts = record.attempts + 1;
    if (nextAttempts >= RESET_MAX_ATTEMPTS) {
      clearPendingPasswordReset();
      return { ok: false, code: 'TOO_MANY_ATTEMPTS' };
    }
    sessionStorage.setItem(
      RESET_STORAGE_KEY,
      JSON.stringify({ ...record, attempts: nextAttempts })
    );
    return {
      ok: false,
      code: 'INVALID_CODE',
      attemptsRemaining: RESET_MAX_ATTEMPTS - nextAttempts,
    };
  }

  const users = readRawUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === email);
  if (idx === -1) {
    clearPendingPasswordReset();
    return { ok: false, code: 'NOT_FOUND' };
  }

  const nextSalt = generateSaltHex(16);
  const nextHash = await hashPasswordWithSalt(params.newPassword, nextSalt);
  const updated: StoredUserRecord = {
    ...users[idx],
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    mustChangePassword: false,
  };
  const nextList = [...users];
  nextList[idx] = updated;
  writeRawUsers(nextList);
  clearPendingPasswordReset();
  return { ok: true, user: toSafeUserView(updated) };
}

export async function updateUserPassword(params: {
  userId: string;
  newPassword: string;
  currentPassword?: string;
  requireCurrent?: boolean;
}): Promise<
  | { ok: true; user: SafeUserView }
  | { ok: false; code: 'NOT_FOUND' | 'INVALID_CURRENT' | 'WEAK_PASSWORD' }
> {
  if (params.newPassword.length < 8) {
    return { ok: false, code: 'WEAK_PASSWORD' };
  }

  const users = readRawUsers();
  const idx = users.findIndex((u) => u.id === params.userId);
  if (idx === -1) return { ok: false, code: 'NOT_FOUND' };

  const target = users[idx];
  if (params.requireCurrent) {
    const checkHash = await hashPasswordWithSalt(
      params.currentPassword || '',
      target.passwordSalt
    );
    if (!timingSafeEqualHex(checkHash, target.passwordHash)) {
      return { ok: false, code: 'INVALID_CURRENT' };
    }
  }

  const nextSalt = generateSaltHex(16);
  const nextHash = await hashPasswordWithSalt(params.newPassword, nextSalt);
  const updated: StoredUserRecord = {
    ...target,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    mustChangePassword: false,
  };
  const nextList = [...users];
  nextList[idx] = updated;
  writeRawUsers(nextList);
  return { ok: true, user: toSafeUserView(updated) };
}

export async function adminCreateUserWithTempPassword(params: {
  actorRole: UserRole;
  fullName: string;
  email: string;
  tempPassword: string;
  role?: UserRole;
}): Promise<
  | { ok: true; user: SafeUserView; tempPasswordOnce: string }
  | {
      ok: false;
      code: 'FORBIDDEN' | 'INVALID_INPUT' | 'INVALID_EMAIL' | 'WEAK_PASSWORD' | 'EMAIL_EXISTS';
    }
> {
  if (params.actorRole !== 'admin') {
    return { ok: false, code: 'FORBIDDEN' };
  }
  const fullName = params.fullName.trim();
  const email = params.email.trim().toLowerCase();
  if (!fullName || fullName.length < 2) {
    return { ok: false, code: 'INVALID_INPUT' };
  }
  if (!isValidEmail(email)) {
    return { ok: false, code: 'INVALID_EMAIL' };
  }
  if (params.tempPassword.length < 8) {
    return { ok: false, code: 'WEAK_PASSWORD' };
  }

  const users = readRawUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, code: 'EMAIL_EXISTS' };
  }

  const salt = generateSaltHex(16);
  const passwordHash = await hashPasswordWithSalt(params.tempPassword, salt);
  const record: StoredUserRecord = {
    id: `user-${Date.now()}-${generateSaltHex(3)}`,
    fullName,
    email,
    role: params.role === 'admin' ? 'admin' : 'analyst',
    passwordSalt: salt,
    passwordHash,
    mustChangePassword: true,
    createdAt: new Date().toISOString(),
  };

  writeRawUsers([...users, record]);
  return { ok: true, user: toSafeUserView(record), tempPasswordOnce: params.tempPassword };
}

export async function adminResetUserToTempPassword(params: {
  actorRole: UserRole;
  targetUserId: string;
}): Promise<
  | { ok: true; user: SafeUserView; tempPasswordOnce: string }
  | { ok: false; code: 'FORBIDDEN' | 'NOT_FOUND' }
> {
  if (params.actorRole !== 'admin') {
    return { ok: false, code: 'FORBIDDEN' };
  }
  const users = readRawUsers();
  const idx = users.findIndex((u) => u.id === params.targetUserId);
  if (idx === -1) return { ok: false, code: 'NOT_FOUND' };

  const tempPassword = generateTemporaryPassword(12);
  const salt = generateSaltHex(16);
  const passwordHash = await hashPasswordWithSalt(tempPassword, salt);

  const updated: StoredUserRecord = {
    ...users[idx],
    passwordSalt: salt,
    passwordHash,
    mustChangePassword: true,
  };
  const nextList = [...users];
  nextList[idx] = updated;
  writeRawUsers(nextList);

  return { ok: true, user: toSafeUserView(updated), tempPasswordOnce: tempPassword };
}

export function adminDeleteUser(params: {
  actorRole: UserRole;
  actorUserId: string;
  targetUserId: string;
}): { ok: true } | { ok: false; code: 'FORBIDDEN' | 'CANNOT_DELETE_SELF' | 'NOT_FOUND' } {
  if (params.actorRole !== 'admin') {
    return { ok: false, code: 'FORBIDDEN' };
  }
  if (params.actorUserId === params.targetUserId) {
    return { ok: false, code: 'CANNOT_DELETE_SELF' };
  }
  const users = readRawUsers();
  const exists = users.some((u) => u.id === params.targetUserId);
  if (!exists) return { ok: false, code: 'NOT_FOUND' };

  writeRawUsers(users.filter((u) => u.id !== params.targetUserId));
  return { ok: true };
}

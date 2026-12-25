import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, AlertTriangle, Lock, Mail, User } from 'lucide-react';
import type { Language } from '../../types/graph';
import {
  authenticateUser,
  registerAnalystAccount,
  type SafeUserView,
} from '../../utils/authStore';
import { BrandLogo } from '../BrandLogo';
import { NetworkBackdrop } from './NetworkBackdrop';

interface AuthScreenProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onBackToLanding: () => void;
  onAuthenticated: (user: SafeUserView) => void;
}

export function AuthScreen({
  lang,
  onChangeLang,
  onBackToLanding,
  onAuthenticated,
}: AuthScreenProps) {
  const ka = lang === 'ka';
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!loginEmail.trim() || !loginPassword) {
      setErrorMsg(ka ? 'შეავსეთ ელფოსტა და პაროლი.' : 'Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authenticateUser(loginEmail, loginPassword);
      if (!res.ok) {
        setErrorMsg(
          ka ? 'არასწორი ელფოსტა ან პაროლი.' : 'Invalid email or password.'
        );
        return;
      }
      onAuthenticated(res.user);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (regPassword !== regConfirm) {
      setErrorMsg(ka ? 'პაროლები არ ემთხვევა.' : 'Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerAnalystAccount({
        fullName: regName,
        email: regEmail,
        password: regPassword,
      });
      if (!res.ok) {
        if (res.code === 'EMAIL_EXISTS') {
          setErrorMsg(
            ka
              ? 'ამ ელფოსტით ანგარიში უკვე არსებობს.'
              : 'An account with this email already exists.'
          );
        } else if (res.code === 'INVALID_EMAIL') {
          setErrorMsg(ka ? 'მიუთითეთ სწორი ელფოსტა.' : 'Enter a valid email address.');
        } else if (res.code === 'WEAK_PASSWORD') {
          setErrorMsg(
            ka
              ? 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს.'
              : 'Password must be at least 8 characters long.'
          );
        } else {
          setErrorMsg(
            ka ? 'შეიყვანეთ სრული სახელი.' : 'Enter your full name.'
          );
        }
        return;
      }
      onAuthenticated(res.user);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-[#0B1120] text-slate-100 flex flex-col justify-between overflow-hidden">
      <NetworkBackdrop />

      {/* Top Navigation */}
      <header className="relative z-10 w-full max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{ka ? 'მთავარზე დაბრუნება' : 'Back'}</span>
        </button>

        <div className="flex items-center gap-1 p-0.5 bg-slate-900/80 border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => onChangeLang('ka')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              lang === 'ka' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            KA
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              lang === 'en' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* Auth Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-[#111827]/95 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 backdrop-blur-xs">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <BrandLogo size="md" />
            </div>
            <h1 className="text-lg font-semibold text-white">
              {mode === 'login'
                ? ka
                  ? 'ანგარიშში შესვლა'
                  : 'Sign in to Kvali...Graph'
                : ka
                ? 'ანალიტიკოსის რეგისტრაცია'
                : 'Create analyst account'}
            </h1>
            <p className="text-xs text-slate-400">
              {ka
                ? 'პაროლები ინახება მხოლოდ SHA-256 ჰეშირებული სახით (Web Crypto).'
                : 'Passwords are salted and hashed with Web Crypto SHA-256 locally.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'login'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ka ? 'შესვლა' : 'Login'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'register'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ka ? 'რეგისტრაცია' : 'Register'}
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-rose-500/40 bg-rose-950/35 text-xs text-rose-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {ka ? 'ელფოსტა / მომხმარებელი' : 'Email / Username'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="username"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="analyst@osintel.ge"
                    className="w-full h-10 pl-10 pr-3 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {ka ? 'პაროლი' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showLoginPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 pl-10 pr-10 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                    className="p-1.5 text-slate-400 hover:text-slate-200 absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0B1120] text-sm font-semibold transition-colors"
              >
                {submitting
                  ? ka
                    ? 'მოწმდება...'
                    : 'Verifying...'
                  : ka
                  ? 'შესვლა'
                  : 'Sign In'}
              </button>

              <p className="text-[11px] text-center text-slate-500 leading-relaxed pt-1">
                {ka ? (
                  <>
                    საწყისი ადმინისტრატორი: <span className="font-mono text-slate-400">admin@osintel.ge</span>
                    {' · '}პირველ შესვლაზე მოითხოვს პაროლის შეცვლას.
                  </>
                ) : (
                  <>
                    Default admin account: <span className="font-mono text-slate-400">admin@osintel.ge</span>
                    {' · '}Temporary password change is enforced on first login.
                  </>
                )}
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {ka ? 'სრული სახელი' : 'Full Name'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder={ka ? 'გიორგი ბერიძე' : 'Giorgi Beridze'}
                    className="w-full h-10 pl-10 pr-3 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {ka ? 'ელფოსტა' : 'Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="analyst@example.com"
                    className="w-full h-10 pl-10 pr-3 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {ka ? 'პაროლი (მინ. 8 სიმბოლო)' : 'Password (min 8 characters)'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showRegPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 pl-10 pr-10 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPwd((v) => !v)}
                    aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                    className="p-1.5 text-slate-400 hover:text-slate-200 absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    {showRegPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {ka ? 'დაადასტურეთ პაროლი' : 'Confirm Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showRegPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 pl-10 pr-3 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0B1120] text-sm font-semibold transition-colors"
              >
                {submitting
                  ? ka
                    ? 'იქმნება...'
                    : 'Creating...'
                  : ka
                  ? 'ანგარიშის შექმნა'
                  : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-[1280px] mx-auto px-6 py-5 text-center">
        <p className="text-xs font-mono text-slate-500">
          {ka
            ? 'პასიური OSINT • მკაცრი OPSEC • ლოკალურად დაცული გარემო'
            : 'Passive OSINT • Strict OPSEC • Local-First Workspace'}
        </p>
      </footer>
    </div>
  );
}

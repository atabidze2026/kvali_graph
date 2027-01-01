import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  AlertTriangle,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import type { Language } from '../../types/graph';
import {
  authenticateUser,
  authenticateWithGoogleProfile,
  clearPendingPasswordReset,
  confirmPasswordReset,
  registerAnalystAccount,
  requestPasswordReset,
  type SafeUserView,
} from '../../utils/authStore';
import { signInWithGooglePopup } from '../../utils/googleAuth';
import { BrandLogo } from '../BrandLogo';
import { NetworkBackdrop } from './NetworkBackdrop';

function GoogleLogoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.99 3.11C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  );
}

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
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');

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

  // Forgot / Reset password state
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetIssuedCode, setResetIssuedCode] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetIsGoogle, setResetIsGoogle] = useState(false);
  const [resetCopied, setResetCopied] = useState(false);
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function openForgotMode() {
    clearPendingPasswordReset();
    setErrorMsg(null);
    setSuccessMsg(null);
    setResetStep('request');
    setResetEmail(loginEmail);
    setResetIssuedCode(null);
    setResetEmailSent(false);
    setResetIsGoogle(false);
    setResetCopied(false);
    setResetCodeInput('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setMode('forgot');
  }

  function backToLogin(prefillEmail?: string, notice?: string) {
    clearPendingPasswordReset();
    setErrorMsg(null);
    setSuccessMsg(notice || null);
    setResetIssuedCode(null);
    setResetEmailSent(false);
    setResetCopied(false);
    setResetCodeInput('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    if (prefillEmail) setLoginEmail(prefillEmail);
    setMode('login');
  }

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

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setGoogleSubmitting(true);
    try {
      const res = await signInWithGooglePopup();
      if (!res.ok) {
        if (res.code === 'POPUP_CLOSED') {
          return;
        }
        if (res.code === 'NOT_CONFIGURED') {
          setErrorMsg(
            ka
              ? 'Google ავტორიზაცია ჯერ არ არის კონფიგურირებული: დაამატეთ VITE_GOOGLE_CLIENT_ID გარემოს ცვლადებში (Vercel → Settings → Environment Variables).'
              : 'Google sign-in is not configured yet: add VITE_GOOGLE_CLIENT_ID in environment variables (Vercel → Settings → Environment Variables).'
          );
        } else if (res.code === 'ACCESS_DENIED') {
          setErrorMsg(
            ka
              ? 'Google-ით შესვლა უარყოფილია.'
              : 'Google sign-in permission was denied.'
          );
        } else if (res.code === 'EMAIL_NOT_VERIFIED') {
          setErrorMsg(
            ka
              ? 'Google-ის ელფოსტა არ არის დადასტურებული.'
              : 'Your Google email address is not verified.'
          );
        } else if (res.code === 'SCRIPT_LOAD_FAILED') {
          setErrorMsg(
            ka
              ? 'Google-ის ავტორიზაციის სერვისი ვერ ჩაიტვირთა. შეამოწმეთ ინტერნეტი ან ad-blocker.'
              : 'Could not load Google sign-in service. Check your connection or ad-blocker.'
          );
        } else {
          setErrorMsg(
            ka
              ? 'Google-ით ავტორიზაცია ვერ მოხერხდა. სცადეთ თავიდან.'
              : 'Google sign-in failed. Please try again.'
          );
        }
        return;
      }

      const authRes = await authenticateWithGoogleProfile(res.profile);
      if (!authRes.ok) {
        setErrorMsg(
          ka
            ? 'Google-ის ელფოსტის დადასტურება ვერ მოხერხდა.'
            : 'Could not verify Google email account.'
        );
        return;
      }
      onAuthenticated(authRes.user);
    } finally {
      setGoogleSubmitting(false);
    }
  }

  async function handleResetRequestSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(resetEmail);
      if (!res.ok) {
        if (res.code === 'INVALID_EMAIL') {
          setErrorMsg(ka ? 'მიუთითეთ სწორი ელფოსტა.' : 'Enter a valid email address.');
        } else {
          setErrorMsg(
            ka
              ? 'ამ ელფოსტით ანგარიში არ მოიძებნა.'
              : 'No account found with this email address.'
          );
        }
        return;
      }
      setResetEmail(res.email);
      setResetIsGoogle(res.isGoogleAccount);
      setResetCopied(false);
      setResetCodeInput('');
      setResetNewPassword('');
      setResetConfirmPassword('');

      let sentViaEmail = false;
      try {
        const mailRes = await fetch('/api/send-reset-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: res.email,
            code: res.codeOnce,
            lang,
          }),
        });
        if (mailRes.ok) {
          sentViaEmail = true;
        }
      } catch {
        // Fallback to local-first code display if serverless email endpoint is unavailable
      }

      if (sentViaEmail) {
        setResetEmailSent(true);
        setResetIssuedCode(null);
      } else {
        setResetEmailSent(false);
        setResetIssuedCode(res.codeOnce);
      }
      setResetStep('verify');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetConfirmSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMsg(ka ? 'პაროლები არ ემთხვევა.' : 'Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await confirmPasswordReset({
        email: resetEmail,
        code: resetCodeInput,
        newPassword: resetNewPassword,
      });
      if (!res.ok) {
        if (res.code === 'WEAK_PASSWORD') {
          setErrorMsg(
            ka
              ? 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს.'
              : 'Password must be at least 8 characters long.'
          );
        } else if (res.code === 'CODE_EXPIRED') {
          setErrorMsg(
            ka
              ? 'აღდგენის კოდს ვადა გაუვიდა. მოითხოვეთ ახალი კოდი.'
              : 'The recovery code has expired. Request a new code.'
          );
          setResetStep('request');
          setResetIssuedCode(null);
        } else if (res.code === 'TOO_MANY_ATTEMPTS') {
          setErrorMsg(
            ka
              ? 'ზედმეტად ბევრი არასწორი მცდელობა. მოითხოვეთ ახალი კოდი.'
              : 'Too many invalid attempts. Request a new code.'
          );
          setResetStep('request');
          setResetIssuedCode(null);
        } else if (res.code === 'INVALID_CODE') {
          setErrorMsg(
            ka
              ? `არასწორი კოდი. დარჩენილია ${res.attemptsRemaining ?? 0} მცდელობა.`
              : `Invalid code. ${res.attemptsRemaining ?? 0} attempts remaining.`
          );
        } else {
          setErrorMsg(
            ka
              ? 'აღდგენის სესია ვერ მოიძებნა. მოითხოვეთ ახალი კოდი.'
              : 'No active recovery session. Request a new code.'
          );
          setResetStep('request');
          setResetIssuedCode(null);
        }
        return;
      }

      backToLogin(
        res.user.email,
        ka
          ? 'პაროლი წარმატებით განახლდა. ახლა შეგიძლიათ შეხვიდეთ ახალი პაროლით.'
          : 'Password updated successfully. You can now sign in with your new password.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyResetCode() {
    if (!resetIssuedCode) return;
    try {
      await navigator.clipboard.writeText(resetIssuedCode);
      setResetCopied(true);
      setTimeout(() => setResetCopied(false), 1800);
    } catch {
      // ignore clipboard errors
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
                : mode === 'register'
                ? ka
                  ? 'ანალიტიკოსის რეგისტრაცია'
                  : 'Create analyst account'
                : ka
                ? 'პაროლის აღდგენა'
                : 'Reset password'}
            </h1>
          </div>

          {/* Mode Tabs */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                  setSuccessMsg(null);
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
                  setSuccessMsg(null);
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
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/35 text-xs text-emerald-200 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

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
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-300">
                    {ka ? 'პაროლი' : 'Password'}
                  </label>
                  <button
                    type="button"
                    onClick={openForgotMode}
                    className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    {ka ? 'პაროლი დაგავიწყდათ?' : 'Forgot password?'}
                  </button>
                </div>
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
                disabled={submitting || googleSubmitting}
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
            </form>
          ) : mode === 'forgot' ? (
            resetStep === 'request' ? (
              <form onSubmit={handleResetRequestSubmit} className="space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  {ka
                    ? 'შეიყვანეთ თქვენი ანგარიშის ელფოსტა ერთჯერადი 6-ნიშნა აღდგენის კოდის მისაღებად.'
                    : 'Enter your account email to generate a one-time 6-digit recovery code.'}
                </p>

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
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="analyst@osintel.ge"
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
                      ? 'მოწმდება...'
                      : 'Checking...'
                    : ka
                    ? 'აღდგენის კოდის მიღება'
                    : 'Get Recovery Code'}
                </button>

                <button
                  type="button"
                  onClick={() => backToLogin(resetEmail || undefined)}
                  className="w-full h-9 rounded-lg border border-slate-700 hover:bg-slate-800/70 text-xs font-medium text-slate-300 transition-colors"
                >
                  {ka ? 'უკან შესვლაზე' : 'Back to login'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetConfirmSubmit} className="space-y-4">
                {resetEmailSent ? (
                  <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-950/35 text-xs text-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    <span>
                      {ka
                        ? `6-ნიშნა აღდგენის კოდი გაიგზავნა ელფოსტაზე: ${resetEmail}. შეამოწმეთ Inbox და Spam საქაღალდე (მოქმედებს 10 წუთის განმავლობაში).`
                        : `A 6-digit recovery code was sent to ${resetEmail}. Check your inbox and spam folder (valid for 10 minutes).`}
                    </span>
                  </div>
                ) : resetIssuedCode && (
                  <div className="p-3 rounded-xl border border-cyan-500/35 bg-cyan-950/30 space-y-2">
                    <div className="text-[11px] text-cyan-200 leading-relaxed">
                      {ka
                        ? 'ლოკალური რეჟიმის ერთჯერადი კოდი (მოქმედებს 10 წუთის განმავლობაში):'
                        : 'Local workspace one-time recovery code (valid for 10 minutes):'}
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2">
                      <span className="font-mono text-base font-bold tracking-[0.28em] text-cyan-300">
                        {resetIssuedCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyResetCode}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 hover:bg-slate-800 text-[11px] text-slate-200 transition-colors"
                      >
                        {resetCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{ka ? 'დაკოპირდა' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{ka ? 'კოპირება' : 'Copy'}</span>
                          </>
                        )}
                      </button>
                    </div>
                    {resetIsGoogle && (
                      <div className="text-[11px] text-amber-300/90 leading-relaxed">
                        {ka
                          ? 'შენიშვნა: ეს ანგარიში Google-ით არის შექმნილი — შეგიძლიათ პირდაპირ Google ღილაკით შეხვიდეთ ან დააყენოთ ლოკალური პაროლი.'
                          : 'Note: This account uses Google sign-in — you can sign in with Google directly or set a local password below.'}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    {ka ? '6-ნიშნა აღდგენის კოდი' : '6-digit recovery code'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={resetCodeInput}
                      onChange={(e) => setResetCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full h-10 pl-10 pr-3 bg-[#0B1120] border border-slate-700 rounded-lg text-sm font-mono tracking-widest text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    {ka ? 'ახალი პაროლი (მინ. 8 სიმბოლო)' : 'New password (min 8 characters)'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 pl-10 pr-10 bg-[#0B1120] border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPwd((v) => !v)}
                      aria-label={showResetPwd ? 'Hide password' : 'Show password'}
                      className="p-1.5 text-slate-400 hover:text-slate-200 absolute right-1.5 top-1/2 -translate-y-1/2"
                    >
                      {showResetPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    {ka ? 'დაადასტურეთ ახალი პაროლი' : 'Confirm new password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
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
                      ? 'ინახება...'
                      : 'Saving...'
                    : ka
                    ? 'პაროლის განახლება'
                    : 'Update Password'}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setResetStep('request');
                    }}
                    className="h-9 rounded-lg border border-slate-700 hover:bg-slate-800/70 text-xs font-medium text-slate-300 transition-colors"
                  >
                    {ka ? 'ახალი კოდი' : 'New code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => backToLogin(resetEmail || undefined)}
                    className="h-9 rounded-lg border border-slate-700 hover:bg-slate-800/70 text-xs font-medium text-slate-300 transition-colors"
                  >
                    {ka ? 'უკან შესვლაზე' : 'Back to login'}
                  </button>
                </div>
              </form>
            )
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
                disabled={submitting || googleSubmitting}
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

          {/* Circular Google / Gmail Sign-In */}
          <div className="space-y-3 pt-1">
            <div className="relative flex items-center">
              <div className="flex-1 border-t border-slate-800" />
              <span className="px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                {ka ? 'ან' : 'or'}
              </span>
              <div className="flex-1 border-t border-slate-800" />
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting || googleSubmitting}
                aria-label={ka ? 'Google (Gmail)-ით შესვლა' : 'Sign in with Google (Gmail)'}
                title={ka ? 'Google (Gmail)-ით შესვლა' : 'Sign in with Google (Gmail)'}
                className="w-12 h-12 rounded-full bg-white hover:bg-slate-100 active:scale-95 disabled:opacity-60 border border-slate-200/80 shadow-lg shadow-black/30 flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827]"
              >
                {googleSubmitting ? (
                  <Loader2 className="w-5 h-5 text-slate-700 animate-spin" />
                ) : (
                  <GoogleLogoIcon className="w-6 h-6" />
                )}
              </button>
              <span className="text-[11px] text-slate-400">Google / Gmail</span>
            </div>
          </div>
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

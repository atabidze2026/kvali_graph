import { useState, type FormEvent } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  LogOut,
  X,
} from 'lucide-react';
import type { Language } from '../../types/graph';
import { updateUserPassword, type SafeUserView } from '../../utils/authStore';
import { BrandLogo } from '../BrandLogo';
import { NetworkBackdrop } from './NetworkBackdrop';

interface ChangePasswordViewProps {
  mode: 'forced' | 'modal';
  lang: Language;
  userId: string;
  userEmail: string;
  onSuccess: (updatedUser: SafeUserView) => void;
  onLogout?: () => void;
  onClose?: () => void;
}

export function ChangePasswordView({
  mode,
  lang,
  userId,
  userEmail,
  onSuccess,
  onLogout,
  onClose,
}: ChangePasswordViewProps) {
  const ka = lang === 'ka';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const hasMinLen = newPassword.length >= 8;
  const hasCaseMix = /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword);
  const hasDigitOrSymbol = /[0-9!@#$%*?^&()_\-+=]/.test(newPassword);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);

    if (!hasMinLen) {
      setErrorMsg(
        ka
          ? 'ახალი პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს.'
          : 'New password must be at least 8 characters long.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(ka ? 'პაროლები არ ემთხვევა.' : 'Passwords do not match.');
      return;
    }
    if (mode === 'modal' && !currentPassword) {
      setErrorMsg(ka ? 'შეიყვანეთ მიმდინარე პაროლი.' : 'Enter your current password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateUserPassword({
        userId,
        newPassword,
        currentPassword: mode === 'modal' ? currentPassword : undefined,
        requireCurrent: mode === 'modal',
      });
      if (!res.ok) {
        if (res.code === 'INVALID_CURRENT') {
          setErrorMsg(
            ka ? 'მიმდინარე პაროლი არასწორია.' : 'Current password is incorrect.'
          );
        } else if (res.code === 'WEAK_PASSWORD') {
          setErrorMsg(
            ka
              ? 'ახალი პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს.'
              : 'New password must be at least 8 characters long.'
          );
        } else {
          setErrorMsg(ka ? 'მომხმარებელი ვერ მოიძებნა.' : 'User account not found.');
        }
        return;
      }

      if (mode === 'modal') {
        setSavedNotice(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          onSuccess(res.user);
        }, 700);
      } else {
        onSuccess(res.user);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const formCard = (
    <div className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          {mode === 'forced' && (
            <div className="mb-3">
              <BrandLogo size="sm" />
            </div>
          )}
          <div className="flex items-center gap-2">
            {mode === 'forced' ? (
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
            ) : (
              <KeyRound className="w-5 h-5 text-cyan-500 shrink-0" />
            )}
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
              {mode === 'forced'
                ? ka
                  ? 'დააყენეთ ახალი პაროლი'
                  : 'Set New Password'
                : ka
                ? 'პაროლის შეცვლა'
                : 'Change Password'}
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {mode === 'forced'
              ? ka
                ? `დროებითი პაროლით შესული ხართ (${userEmail}). სამუშაო გარემოზე წვდომისთვის აუცილებელია ახალი მუდმივი პაროლის დაყენება.`
                : `You signed in with a temporary password (${userEmail}). Set a new permanent password before entering the workspace.`
              : ka
              ? `ანგარიში: ${userEmail}`
              : `Account: ${userEmail}`}
          </p>
        </div>

        {mode === 'modal' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={ka ? 'დახურვა' : 'Close'}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {savedNotice && (
        <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/35 text-xs text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
          <span>{ka ? 'პაროლი წარმატებით განახლდა.' : 'Password updated successfully.'}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'modal' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {ka ? 'მიმდინარე პაროლი' : 'Current Password'}
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {ka ? 'ახალი პაროლი' : 'New Password'}
          </label>
          <div className="relative">
            <input
              type={showPwd ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 pl-3 pr-10 bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? 'Hide passwords' : 'Show passwords'}
              className="p-1.5 text-slate-400 hover:text-slate-200 absolute right-1.5 top-1/2 -translate-y-1/2"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {ka ? 'დაადასტურეთ ახალი პაროლი' : 'Confirm New Password'}
          </label>
          <input
            type={showPwd ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full h-10 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>

        {/* Password criteria guidance */}
        <div className="space-y-1 text-[11px] font-mono pt-1">
          <div className={hasMinLen ? 'text-emerald-500' : 'text-slate-500'}>
            {hasMinLen ? '✓' : '·'} {ka ? 'მინიმუმ 8 სიმბოლო (სავალდებულო)' : 'At least 8 characters (required)'}
          </div>
          <div className={hasCaseMix ? 'text-emerald-500' : 'text-slate-500'}>
            {hasCaseMix ? '✓' : '·'} {ka ? 'დიდი და პატარა ასოები (რეკომენდებული)' : 'Uppercase and lowercase letters (recommended)'}
          </div>
          <div className={hasDigitOrSymbol ? 'text-emerald-500' : 'text-slate-500'}>
            {hasDigitOrSymbol ? '✓' : '·'} {ka ? 'ციფრი ან სპეცსიმბოლო (რეკომენდებული)' : 'Number or symbol (recommended)'}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0B1120] text-sm font-semibold transition-colors"
          >
            {submitting
              ? ka
                ? 'ინახება...'
                : 'Updating...'
              : ka
              ? 'პაროლის განახლება'
              : 'Update Password'}
          </button>

          {mode === 'forced' && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title={ka ? 'გასვლა' : 'Logout'}
              className="h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              {ka ? 'გასვლა' : 'Logout'}
            </button>
          )}
        </div>
      </form>
    </div>
  );

  if (mode === 'forced') {
    return (
      <div className="relative min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center px-4 py-10 overflow-hidden">
        <NetworkBackdrop />
        <div className="relative z-10 w-full flex justify-center">{formCard}</div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full flex justify-center">
        {formCard}
      </div>
    </div>
  );
}

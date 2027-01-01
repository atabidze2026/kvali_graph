import { useState, useEffect, type FormEvent } from 'react';
import {
  X,
  Users,
  UserPlus,
  KeyRound,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  BarChart3,
  Clock,
  Globe,
  Activity,
  Wrench,
} from 'lucide-react';
import type { Language } from '../../types/graph';
import {
  adminCreateUserWithTempPassword,
  adminDeleteUser,
  adminResetUserToTempPassword,
  generateTemporaryPassword,
  listSafeUsers,
  type AuthSession,
  type SafeUserView,
  type UserRole,
} from '../../utils/authStore';
import {
  fetchRemoteUserAnalytics,
  formatDuration,
  getAllUserAnalytics,
  getGlobalToolUsage,
  getTopToolForUser,
  TOOL_LABELS,
  type ToolKey,
  type UserAnalyticsRecord,
} from '../../utils/analyticsStore';

interface AdminUsersModalProps {
  lang: Language;
  session: AuthSession;
  onClose: () => void;
}

export function AdminUsersModal({ lang, session, onClose }: AdminUsersModalProps) {
  const ka = lang === 'ka';
  const [users, setUsers] = useState<SafeUserView[]>(() => listSafeUsers());
  const [adminTab, setAdminTab] = useState<'users' | 'analytics'>('users');
  const [remoteAnalytics, setRemoteAnalytics] = useState<UserAnalyticsRecord[] | null>(null);
  const [dbLive, setDbLive] = useState(false);

  useEffect(() => {
    if (adminTab !== 'analytics') return;
    let active = true;
    fetchRemoteUserAnalytics().then((res) => {
      if (!active) return;
      if (res.ok) {
        setRemoteAnalytics(res.records);
        setDbLive(true);
      } else {
        setDbLive(false);
      }
    });
    return () => {
      active = false;
    };
  }, [adminTab]);

  const analyticsList = remoteAnalytics ?? getAllUserAnalytics();
  const globalTools = remoteAnalytics
    ? Object.entries(
        remoteAnalytics.reduce<Partial<Record<ToolKey, number>>>((acc, rec) => {
          for (const [k, v] of Object.entries(rec.toolUsage || {})) {
            const tk = k as ToolKey;
            acc[tk] = (acc[tk] || 0) + (v || 0);
          }
          return acc;
        }, {})
      )
        .map(([key, count]) => ({ key: key as ToolKey, count: count || 0 }))
        .filter((i) => i.count > 0)
        .sort((a, b) => b.count - a.count)
    : getGlobalToolUsage();
  const totalLogins = analyticsList.reduce((sum, r) => sum + (r.loginCount || 0), 0);
  const totalTimeSec = analyticsList.reduce((sum, r) => sum + (r.totalTimeSeconds || 0), 0);
  const topGlobalTool = globalTools[0] || null;
  const maxToolCount = topGlobalTool?.count || 1;

  // Add new user form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('analyst');
  const [draftTempPassword, setDraftTempPassword] = useState(() => generateTemporaryPassword(12));

  // One-time reveal banner after creation or reset
  const [oneTimeReveal, setOneTimeReveal] = useState<{
    email: string;
    tempPassword: string;
    action: 'created' | 'reset';
  } | null>(null);
  const [copiedReveal, setCopiedReveal] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session.role !== 'admin') return null;

  function refreshUsers() {
    setUsers(listSafeUsers());
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await adminCreateUserWithTempPassword({
        actorRole: session.role,
        fullName,
        email,
        role,
        tempPassword: draftTempPassword,
      });
      if (!res.ok) {
        if (res.code === 'EMAIL_EXISTS') {
          setErrorMsg(
            ka
              ? 'ამ ელფოსტით მომხმარებელი უკვე რეგისტრირებულია.'
              : 'A user with this email already exists.'
          );
        } else if (res.code === 'INVALID_EMAIL') {
          setErrorMsg(ka ? 'მიუთითეთ სწორი ელფოსტა.' : 'Enter a valid email address.');
        } else if (res.code === 'WEAK_PASSWORD') {
          setErrorMsg(
            ka
              ? 'დროებითი პაროლი უნდა იყოს მინიმუმ 8 სიმბოლო.'
              : 'Temporary password must be at least 8 characters.'
          );
        } else {
          setErrorMsg(ka ? 'შეავსეთ ყველა ველი.' : 'Complete all required fields.');
        }
        return;
      }

      setOneTimeReveal({
        email: res.user.email,
        tempPassword: res.tempPasswordOnce,
        action: 'created',
      });
      setCopiedReveal(false);
      setFullName('');
      setEmail('');
      setRole('analyst');
      setDraftTempPassword(generateTemporaryPassword(12));
      refreshUsers();
    } finally {
      setBusy(false);
    }
  }

  async function handleResetUser(target: SafeUserView) {
    setErrorMsg(null);
    const res = await adminResetUserToTempPassword({
      actorRole: session.role,
      targetUserId: target.id,
    });
    if (!res.ok) {
      setErrorMsg(ka ? 'პაროლის განულება ვერ მოხერხდა.' : 'Could not reset password.');
      return;
    }
    setOneTimeReveal({
      email: res.user.email,
      tempPassword: res.tempPasswordOnce,
      action: 'reset',
    });
    setCopiedReveal(false);
    refreshUsers();
  }

  function handleDeleteUser(targetId: string) {
    setErrorMsg(null);
    const res = adminDeleteUser({
      actorRole: session.role,
      actorUserId: session.userId,
      targetUserId: targetId,
    });
    if (!res.ok) {
      setErrorMsg(
        res.code === 'CANNOT_DELETE_SELF'
          ? ka
            ? 'საკუთარი აქტიური ანგარიშის წაშლა შეუძლებელია.'
            : 'You cannot delete your own active admin account.'
          : ka
          ? 'მომხმარებლის წაშლა ვერ მოხერხდა.'
          : 'Could not delete user.'
      );
      return;
    }
    setConfirmDeleteId(null);
    refreshUsers();
  }

  function formatDate(iso: string): string {
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return iso;
    return new Intl.DateTimeFormat(ka ? 'ka-GE' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms));
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ka ? 'მომხმარებლების მართვა' : 'Users & Admin Management'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-cyan-500 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {ka ? 'მომხმარებლების მართვის პანელი' : 'User Directory & Admin Management'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ka
                  ? 'შექმენით ანგარიშები დროებითი პაროლით. პაროლები და ჰეშები ცხრილში არასოდეს ჩანს.'
                  : 'Create accounts with temporary passwords. Passwords and hashes are never displayed in the table.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={ka ? 'დახურვა' : 'Close'}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Modal Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAdminTab('users')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 ${
              adminTab === 'users'
                ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{ka ? 'მომხმარებლები' : 'Users'}</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('analytics')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 ${
              adminTab === 'analytics'
                ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{ka ? 'ანალიტიკა' : 'Analytics'}</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {adminTab === 'analytics' ? (
            <div className="space-y-6">
              <div
                className={`p-3 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                  dbLive
                    ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-400'
                }`}
              >
                <span>
                  {dbLive
                    ? ka
                      ? '● Backend DB (Supabase) დაკავშირებულია — ანალიტიკა გროვდება ცენტრალიზებულად ყველა მომხმარებლისა და მოწყობილობისგან.'
                      : '● Backend DB (Supabase) connected — analytics are collected centrally across all users and devices.'
                    : ka
                    ? 'ლოკალური რეჟიმი (localStorage). ცენტრალიზებული ბაზისთვის დაამატეთ SUPABASE_URL და SUPABASE_SERVICE_ROLE_KEY Vercel-ში.'
                    : 'Local mode (localStorage). Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel for centralized DB analytics.'}
                </span>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120] space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-500" />
                    <span>{ka ? 'მომხმარებლები' : 'Total Users'}</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
                    {users.length}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120] space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{ka ? 'სულ შესვლა' : 'Total Logins'}</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
                    {totalLogins}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120] space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{ka ? 'ჯამური დრო' : 'Total Time'}</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
                    {formatDuration(totalTimeSec, lang)}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120] space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{ka ? 'ტოპ ინსტრუმენტი' : 'Top Tool'}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {topGlobalTool
                      ? `${TOOL_LABELS[topGlobalTool.key]?.[lang] || topGlobalTool.key} (${topGlobalTool.count})`
                      : ka
                      ? 'ჯერ არაა'
                      : 'None yet'}
                  </div>
                </div>
              </div>

              {/* Most Used Tools Bar Chart */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] space-y-3">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-cyan-500" />
                  <span>{ka ? 'ყველაზე ხშირად გამოყენებული ინსტრუმენტები' : 'Most Used Tools'}</span>
                </h3>
                {globalTools.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {ka ? 'ჯერ ინსტრუმენტების გამოყენება არ დაფიქსირებულა.' : 'No tool usage recorded yet.'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {globalTools.map((t) => {
                      const pct = Math.max(4, Math.round((t.count / maxToolCount) * 100));
                      return (
                        <div key={t.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-700 dark:text-slate-300">
                              {TOOL_LABELS[t.key]?.[lang] || t.key}
                            </span>
                            <span className="font-mono text-slate-500 dark:text-slate-400">
                              {t.count}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-cyan-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Per-User Analytics Table */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Globe className="w-3.5 h-3.5 text-cyan-500" />
                  <span>{ka ? 'მომხმარებლების აქტივობის დეტალები' : 'User Activity Details'}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/70 dark:bg-[#0B1120]/60 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'მომხმარებელი' : 'User'}</th>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'ელფოსტა' : 'Email'}</th>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'ბოლო შესვლა' : 'Last Login'}</th>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'შესვლები' : 'Logins'}</th>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'საიდან შემოვიდა' : 'Source / Device'}</th>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'დრო საიტზე' : 'Time Spent'}</th>
                        <th className="px-3 py-2.5 font-medium">{ka ? 'ტოპ ინსტრუმენტი' : 'Top Tool'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {users.map((u) => {
                        const rec = analyticsList.find((a) => a.userId === u.id);
                        const top = rec ? getTopToolForUser(rec) : null;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/35">
                            <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                              <div>{u.fullName}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {u.authProvider === 'google' ? 'Google' : 'Local'} · {u.role}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {u.email}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {rec?.lastLoginAt ? formatDate(rec.lastLoginAt) : '—'}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-slate-200">
                              {rec?.loginCount || 0}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              <div>{rec?.lastSource || '—'}</div>
                              <div className="text-[10px] text-slate-400">
                                {rec ? `${rec.lastDevice} · ${rec.lastTimezone}` : ''}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {formatDuration(rec?.totalTimeSeconds || 0, lang)}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {top ? `${TOOL_LABELS[top.key]?.[lang] || top.key} (${top.count})` : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <>
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* One-Time Copyable Temporary Password Alert */}
          {oneTimeReveal && (
            <div className="p-4 rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>
                      {oneTimeReveal.action === 'created'
                        ? ka
                          ? `ანგარიში შეიქმნა (${oneTimeReveal.email}) — შეინახეთ დროებითი პაროლი`
                          : `Account created (${oneTimeReveal.email}) — copy temporary password now`
                        : ka
                        ? `პაროლი განულდა (${oneTimeReveal.email}) — შეინახეთ დროებითი პაროლი`
                        : `Password reset (${oneTimeReveal.email}) — copy temporary password now`}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300/90">
                    {ka
                      ? 'ეს პაროლი ნაჩვენებია მხოლოდ ერთხელ. მომხმარებელს პირველ შესვლაზე მოუწევს მისი შეცვლა.'
                      : 'Shown once only. The user will be required to set a new password upon next sign-in.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOneTimeReveal(null)}
                  className="p-1 text-amber-600 hover:text-amber-300"
                  aria-label="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <code className="px-3 py-2 rounded-lg bg-white dark:bg-[#0B1120] border border-amber-300 dark:border-amber-700/60 font-mono text-sm font-semibold text-slate-900 dark:text-amber-200 select-all">
                  {oneTimeReveal.tempPassword}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(oneTimeReveal.tempPassword);
                    setCopiedReveal(true);
                    setTimeout(() => setCopiedReveal(false), 1800);
                  }}
                  className="h-9 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {copiedReveal ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedReveal ? (ka ? 'დაკოპირდა' : 'Copied') : ka ? 'კოპირება' : 'Copy'}
                </button>
              </div>
            </div>
          )}

          {/* Add New User Form */}
          <form
            onSubmit={handleCreateUser}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-3"
          >
            <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-cyan-500" />
              <span>{ka ? 'ახალი მომხმარებლის დამატება' : 'Add New User'}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {ka ? 'სრული სახელი' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={ka ? 'ნინო კაპანაძე' : 'Nino Kapanadze'}
                  className="w-full h-9 px-3 bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {ka ? 'ელფოსტა' : 'Email'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@osintel.ge"
                  className="w-full h-9 px-3 bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {ka ? 'როლი' : 'Role'}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full h-9 px-2.5 bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="analyst">{ka ? 'ანალიტიკოსი' : 'Analyst'}</option>
                  <option value="admin">{ka ? 'ადმინისტრატორი' : 'Admin'}</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="flex-1 min-w-[210px] flex items-center gap-2">
                <input
                  type="text"
                  value={draftTempPassword}
                  onChange={(e) => setDraftTempPassword(e.target.value)}
                  aria-label={ka ? 'დროებითი პაროლი' : 'Temporary Password'}
                  className="flex-1 h-9 px-3 bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setDraftTempPassword(generateTemporaryPassword(12))}
                  className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-cyan-500 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5 text-cyan-500" />
                  {ka ? 'დროებითი პაროლის გენერაცია' : 'Generate Temporary Password'}
                </button>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="h-9 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0B1120] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {ka ? 'მომხმარებლის შექმნა' : 'Create User'}
              </button>
            </div>
          </form>

          {/* Registered Users Safe Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                {ka ? 'რეგისტრირებული მომხმარებლები' : 'Registered Users'} ({users.length})
              </h3>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3.5 font-medium">{ka ? 'სახელი' : 'Full Name'}</th>
                    <th className="py-2.5 px-3.5 font-medium">{ka ? 'ელფოსტა' : 'Email'}</th>
                    <th className="py-2.5 px-3.5 font-medium">{ka ? 'როლი' : 'Role'}</th>
                    <th className="py-2.5 px-3.5 font-medium">
                      {ka ? 'პაროლის სტატუსი' : 'Password Status'}
                    </th>
                    <th className="py-2.5 px-3.5 font-medium">{ka ? 'შექმნის თარიღი' : 'Created Date'}</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">
                      {ka ? 'მოქმედება' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {users.map((u) => {
                    const isSelf = u.id === session.userId;
                    const confirmingDel = confirmDeleteId === u.id;
                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-slate-50 dark:hover:bg-[#0B1120]/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          {u.fullName}
                          {isSelf && (
                            <span className="ml-1.5 text-[10px] font-mono text-cyan-500">
                              ({ka ? 'თქვენ' : 'you'})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {u.email}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-medium ${
                              u.role === 'admin'
                                ? 'text-cyan-600 dark:text-cyan-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {u.role === 'admin'
                              ? ka
                                ? 'ადმინი'
                                : 'Admin'
                              : ka
                              ? 'ანალიტიკოსი'
                              : 'Analyst'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-medium ${
                              u.mustChangePassword
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {u.mustChangePassword
                              ? ka
                                ? 'დროებითი — შესაცვლელია'
                                : 'Temporary — Change Pending'
                              : ka
                              ? 'აქტიური'
                              : 'Active'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          {confirmingDel ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u.id)}
                                className="px-2 py-1 text-[10px] font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded"
                              >
                                {ka ? 'წაშლა' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-[10px] text-slate-400 hover:text-slate-200"
                              >
                                {ka ? 'გაუქმება' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleResetUser(u)}
                                title={ka ? 'დროებით პაროლზე განულება' : 'Reset to Temp Password'}
                                className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-500 inline-flex items-center gap-1 text-[11px] transition-colors"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span className="hidden sm:inline">
                                  {ka ? 'განულება' : 'Reset Temp'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => setConfirmDeleteId(u.id)}
                                title={
                                  isSelf
                                    ? ka
                                      ? 'საკუთარი ანგარიშის წაშლა შეუძლებელია'
                                      : 'Cannot delete your own active account'
                                    : ka
                                    ? 'მომხმარებლის წაშლა'
                                    : 'Delete User'
                                }
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-rose-500/60 hover:text-rose-500 disabled:opacity-30 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

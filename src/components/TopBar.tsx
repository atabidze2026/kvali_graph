import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  ChevronDown,
  FolderOpen,
  Check,
  Pencil,
  Trash2,
  Copy,
  X,
  Users,
  KeyRound,
  LogOut,
} from 'lucide-react';
import type { GraphProject, GraphWorkspaceTab, Language } from '../types/graph';
import type { AuthSession } from '../utils/authStore';
import { TRANSLATIONS } from '../utils/i18n';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  activeTab: GraphWorkspaceTab;
  onSelectTab: (tab: GraphWorkspaceTab) => void;
  onOpenAddEntity: () => void;
  lang: Language;
  projects: GraphProject[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (title?: string) => void;
  onRenameProject: (id: string, title: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  session: AuthSession;
  onOpenAdminPanel: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenAddEntity,
  lang,
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  session,
  onOpenAdminPanel,
  onOpenChangePassword,
  onLogout,
}: TopBarProps) {
  const t = TRANSLATIONS[lang];
  const tcm = t.caseManager;
  const tAuth = t.auth;

  const [menuOpen, setMenuOpen] = useState(false);
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  useEffect(() => {
    if (!menuOpen) return;
    function onDocPointerDown(e: PointerEvent) {
      if (dropdownRef.current && dropdownRef.current.contains(e.target as Node)) return;
      setMenuOpen(false);
      setRenamingId(null);
      setConfirmDeleteId(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setRenamingId(null);
        setConfirmDeleteId(null);
      }
    }
    window.addEventListener('pointerdown', onDocPointerDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDocPointerDown, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const navItems: Array<{ id: GraphWorkspaceTab; label: string }> = [
    { id: 'canvas', label: t.nav.canvas },
    { id: 'timeline', label: t.nav.timeline },
    { id: 'matrix', label: t.nav.matrix },
    { id: 'templates', label: t.nav.templates },
    { id: 'export', label: t.nav.export },
  ];

  function handleCreate() {
    onCreateProject(newCaseTitle.trim() || undefined);
    setNewCaseTitle('');
    setMenuOpen(false);
  }

  function commitRename(id: string) {
    if (renameValue.trim()) {
      onRenameProject(id, renameValue.trim());
    }
    setRenamingId(null);
  }

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-sm border-b border-slate-200 dark:border-[#334155]">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('canvas')}
            title={t.nav.canvas}
            className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg px-1 py-0.5"
          >
            <BrandLogo size="md" />
          </button>

          {/* Case Manager Dropdown */}
          <div ref={dropdownRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              title={activeProject?.title || tcm.label}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] hover:border-blue-500/60 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 max-w-[165px] whitespace-nowrap transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="truncate">{activeProject?.title || tcm.label}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label={tcm.label}
                className="absolute left-0 mt-2 w-80 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl shadow-xl z-50 overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-[#334155] flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">{tcm.label}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {projects.length} {tcm.savedCount}
                  </span>
                </div>

                {/* Saved Cases List */}
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-[#334155]/70">
                  {projects.map((p) => {
                    const isActive = p.id === activeProject?.id;
                    const isRenaming = renamingId === p.id;
                    const isConfirmingDel = confirmDeleteId === p.id;

                    return (
                      <div
                        key={p.id}
                        className={`px-3 py-2 flex items-center gap-2 transition-colors ${
                          isActive
                            ? 'bg-blue-50/70 dark:bg-blue-950/35'
                            : 'hover:bg-slate-50 dark:hover:bg-[#0B1120]/60'
                        }`}
                      >
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <input
                              autoFocus
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(p.id);
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              className="flex-1 min-w-0 h-7 px-2 bg-white dark:bg-[#0B1120] border border-blue-500 rounded text-xs text-slate-900 dark:text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(p.id)}
                              title={tcm.save}
                              className="p-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              title={tcm.cancel}
                              className="p-1 text-slate-400 hover:text-slate-200 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProject(p.id);
                                setMenuOpen(false);
                              }}
                              className="flex-1 min-w-0 text-left space-y-0.5"
                            >
                              <div className="flex items-center gap-1.5">
                                {isActive && <Check className="w-3 h-3 text-blue-500 shrink-0" />}
                                <span className={`text-xs font-medium truncate ${isActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-800 dark:text-slate-100'}`}>
                                  {p.title || tcm.label}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                                {p.nodes.length} · {p.edges.length}
                              </div>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              {isConfirmingDel ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteProject(p.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2 py-0.5 text-[10px] font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded"
                                  >
                                    {tcm.confirmDelete}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-slate-200"
                                  >
                                    {tcm.cancel}
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRenamingId(p.id);
                                      setRenameValue(p.title);
                                      setConfirmDeleteId(null);
                                    }}
                                    title={tcm.rename}
                                    className="p-1 text-slate-400 hover:text-blue-500 rounded"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDuplicateProject(p.id);
                                      setMenuOpen(false);
                                    }}
                                    title={tcm.duplicate}
                                    className="p-1 text-slate-400 hover:text-cyan-400 rounded"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={projects.length <= 1}
                                    onClick={() => setConfirmDeleteId(p.id)}
                                    title={projects.length <= 1 ? tcm.cannotDeleteLast : tcm.delete}
                                    className="p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30 rounded"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Create New Case Row */}
                <div className="p-2.5 border-t border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newCaseTitle}
                    onChange={(e) => setNewCaseTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreate();
                    }}
                    placeholder={tcm.newCasePlaceholder}
                    className="flex-1 min-w-0 h-8 px-2.5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleCreate}
                    className="h-8 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{tcm.newCase}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <nav
          className="hidden lg:flex items-center gap-4 xl:gap-5"
          aria-label={lang === 'ka' ? 'მთავარი ნავიგაცია' : 'Primary'}
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-2 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive
                    ? 'border-blue-500 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          {session.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              title={tAuth.usersAdmin}
              aria-label={tAuth.usersAdmin}
              className="h-8 px-2.5 text-xs font-medium rounded-lg border border-cyan-500/40 bg-cyan-50 dark:bg-cyan-950/35 text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">{tAuth.usersAdmin}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenChangePassword}
            title={`${tAuth.changePassword} (${session.email})`}
            aria-label={tAuth.changePassword}
            className="h-8 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden 2xl:inline">{tAuth.changePassword}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            title={`${tAuth.logout} — ${session.fullName} (${
              session.role === 'admin' ? tAuth.roleAdmin : tAuth.roleAnalyst
            })`}
            aria-label={tAuth.logout}
            className="h-8 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">{tAuth.logout}</span>
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-[#334155] mx-0.5 hidden sm:block" />

          <button
            type="button"
            onClick={onOpenAddEntity}
            title={lang === 'ka' ? 'ახალი OSINT ელემენტის დამატება' : 'Add OSINT Entity'}
            className="h-8 px-3.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'ka' ? 'ელემენტი' : 'Add Entity'}</span>
          </button>
        </div>
      </div>

      <div className="lg:hidden border-t border-slate-200 dark:border-[#334155] px-4 overflow-x-auto">
        <div className="flex items-center gap-5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-500 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

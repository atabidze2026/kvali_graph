import { useState } from 'react';
import {
  Search,
  StickyNote,
  Box,
  Plus,
  Copy,
  Trash2,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import type { EntityType, GraphProject, IconId, Language, NodeColor, NodeShape } from '../types/graph';
import { TRANSLATIONS } from '../utils/i18n';
import {
  COLOR_TOKENS,
  GraphIcon,
  ICON_CATALOG,
  OSINT_ENTITY_TYPES,
  getIconsForEntityType,
} from '../utils/iconCatalog';

interface GraphPaletteSidebarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  projects: GraphProject[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: () => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onAddEntity: (opts: {
    icon: IconId;
    label: string;
    color: NodeColor;
    shape: NodeShape;
    entityType?: EntityType;
  }) => void;
}

export function GraphPaletteSidebar({
  lang,
  onChangeLang,
  darkMode,
  onToggleDark,
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onAddEntity,
}: GraphPaletteSidebarProps) {
  const t = TRANSLATIONS[lang].palette;
  const [search, setSearch] = useState('');
  const [expandedTypes, setExpandedTypes] = useState<Partial<Record<EntityType, boolean>>>({
    person: true,
  });

  function toggleEntityExpand(type: EntityType) {
    setExpandedTypes((prev) => ({ ...prev, [type]: !prev[type] }));
  }

  const q = search.trim().toLowerCase();

  return (
    <aside className="w-full lg:w-[276px] shrink-0 bg-white dark:bg-[#1E293B] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#334155] flex flex-col lg:h-[calc(100vh-6.75rem)] overflow-hidden">
      {/* Search + Quick Structural Blocks */}
      <div className="p-3 border-b border-slate-200 dark:border-[#334155] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">{t.quickEntities}</span>
          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
            {lang === 'ka' ? `${ICON_CATALOG.length} ხატულა` : `${ICON_CATALOG.length} icons`}
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchIcons}
            className="w-full h-8 pl-8 pr-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(
                'application/kvali-entity',
                JSON.stringify({
                  icon: 'stickynote',
                  label: lang === 'ka' ? 'ახალი ჩანაწერი' : 'Evidence Note',
                  color: 'slate',
                  shape: 'note',
                  entityType: 'evidence',
                })
              );
            }}
            onClick={() =>
              onAddEntity({
                icon: 'stickynote',
                label: lang === 'ka' ? 'ახალი ჩანაწერი' : 'Evidence Note',
                color: 'slate',
                shape: 'note',
                entityType: 'evidence',
              })
            }
            title={lang === 'ka' ? 'დაამატეთ ან გადაიტანეთ მტკიცებულების ბარათი' : 'Add or drag Evidence Note'}
            className="px-2 py-1.5 text-[11px] font-medium bg-slate-100 dark:bg-[#0B1120] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#334155] rounded-lg hover:border-blue-500 inline-flex items-center gap-1.5 justify-center transition-colors"
          >
            <StickyNote className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span className="truncate">{t.addNote}</span>
          </button>

          <button
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(
                'application/kvali-entity',
                JSON.stringify({
                  icon: 'box',
                  label: lang === 'ka' ? 'კლასტერი / ჯგუფი' : 'Cluster Frame',
                  color: 'cyan',
                  shape: 'group',
                  entityType: 'evidence',
                })
              );
            }}
            onClick={() =>
              onAddEntity({
                icon: 'box',
                label: lang === 'ka' ? 'კლასტერი / ჯგუფი' : 'Cluster Frame',
                color: 'cyan',
                shape: 'group',
                entityType: 'evidence',
              })
            }
            title={lang === 'ka' ? 'დაამატეთ ან გადაიტანეთ ჯგუფის ჩარჩო' : 'Add or drag Cluster Frame'}
            className="px-2 py-1.5 text-[11px] font-medium bg-slate-100 dark:bg-[#0B1120] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#334155] rounded-lg hover:border-blue-500 inline-flex items-center gap-1.5 justify-center transition-colors"
          >
            <Box className="w-3.5 h-3.5 shrink-0 text-cyan-500" />
            <span className="truncate">{t.addGroup}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Entity Types with Expandable Detailed Sub-Icons Inside Each Element */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {OSINT_ENTITY_TYPES.map((item) => {
          const tok = COLOR_TOKENS[item.color];
          const label = lang === 'ka' ? item.labelKa : item.labelEn;
          const defaultLabel = lang === 'ka' ? item.placeholderKa : item.placeholderEn;
          const allSubIcons = getIconsForEntityType(item.type);

          const entityMatches =
            !q ||
            item.labelEn.toLowerCase().includes(q) ||
            item.labelKa.toLowerCase().includes(q) ||
            item.type.includes(q);

          const matchingSubIcons = !q
            ? allSubIcons
            : allSubIcons.filter(
                (sub) =>
                  sub.labelKa.toLowerCase().includes(q) ||
                  sub.labelEn.toLowerCase().includes(q) ||
                  sub.id.includes(q)
              );

          if (q && !entityMatches && matchingSubIcons.length === 0) {
            return null;
          }

          const visibleSubIcons = q && !entityMatches ? matchingSubIcons : allSubIcons;
          const isOpen = q ? true : Boolean(expandedTypes[item.type]);

          return (
            <div
              key={item.type}
              className="rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-[#0B1120]/80 overflow-hidden"
            >
              {/* Entity Header Row: Click to expand detailed icons, drag or click + for quick add */}
              <div className="flex items-center justify-between gap-1 px-2 py-1.5 hover:bg-blue-50/40 dark:hover:bg-slate-800/60 transition-colors">
                <button
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/kvali-entity',
                      JSON.stringify({
                        icon: item.icon,
                        label: defaultLabel,
                        color: item.color,
                        shape: 'card',
                        entityType: item.type,
                      })
                    );
                  }}
                  onClick={() => toggleEntityExpand(item.type)}
                  title={
                    lang === 'ka'
                      ? `${label} — დააკლიკეთ დეტალური ხატულების სანახავად`
                      : `${label} — Click to expand detailed icons`
                  }
                  className="flex-1 min-w-0 flex items-center gap-2 text-left py-0.5"
                >
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span
                    style={{ borderColor: tok.hex }}
                    className={`w-6 h-6 rounded-full ${tok.softBg} border flex items-center justify-center shrink-0`}
                  >
                    <GraphIcon id={item.icon} className={`w-3.5 h-3.5 ${tok.iconText}`} />
                  </span>
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                    {label}
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums px-1">
                    {allSubIcons.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onAddEntity({
                        icon: item.icon,
                        label: defaultLabel,
                        color: item.color,
                        shape: 'card',
                        entityType: item.type,
                      })
                    }
                    title={lang === 'ka' ? `დამატება: ${label}` : `Quick add ${label}`}
                    className="w-6 h-6 rounded-md bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] hover:border-blue-500 hover:text-blue-500 text-slate-500 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Detailed Sub-Icons Directly Inside This Entity */}
              {isOpen && (
                <div className="px-2 pb-2 pt-1.5 border-t border-slate-200/80 dark:border-[#334155]/70 grid grid-cols-4 gap-1 bg-white/70 dark:bg-[#0B1120]">
                  {visibleSubIcons.map((sub) => {
                    const subLabel = lang === 'ka' ? sub.labelKa : sub.labelEn;
                    const shape: NodeShape =
                      sub.id === 'stickynote' ? 'note' : sub.id === 'box' ? 'group' : 'card';

                    return (
                      <button
                        key={`${item.type}-${sub.id}`}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/kvali-entity',
                            JSON.stringify({
                              icon: sub.id,
                              label: subLabel,
                              color: item.color,
                              shape,
                              entityType: item.type,
                            })
                          );
                        }}
                        onClick={() =>
                          onAddEntity({
                            icon: sub.id,
                            label: subLabel,
                            color: item.color,
                            shape,
                            entityType: item.type,
                          })
                        }
                        title={
                          lang === 'ka'
                            ? `${subLabel} — დააკლიკეთ ან გადაიტანეთ ტილოზე`
                            : `${subLabel} — Click or drag onto canvas`
                        }
                        className="flex flex-col items-center justify-center gap-1 p-1 rounded-lg border border-slate-200/70 dark:border-[#334155] bg-slate-50/70 dark:bg-[#1E293B] hover:border-blue-500 transition-colors"
                      >
                        <span
                          style={{ borderColor: tok.hex }}
                          className={`w-6 h-6 rounded-full ${tok.softBg} border flex items-center justify-center`}
                        >
                          <GraphIcon id={sub.id} className={`w-3.5 h-3.5 ${tok.iconText}`} />
                        </span>
                        <span className="w-full text-center text-[9px] leading-tight text-slate-600 dark:text-slate-300 truncate">
                          {subLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Saved Cases + Language & Theme Footer */}
      <div className="border-t border-slate-200 dark:border-[#334155] p-3 space-y-2.5 bg-slate-50/70 dark:bg-[#0B1120]/60">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.projects} ({projects.length})
            </span>
            <button
              type="button"
              onClick={onCreateProject}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
            >
              <Plus className="w-3 h-3" />
              {t.createProject}
            </button>
          </div>

          <div className="max-h-20 overflow-y-auto space-y-1">
            {projects.map((p) => {
              const active = p.id === activeProjectId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-1 px-2 py-1 rounded-md text-xs ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProject(p.id)}
                    className="flex-1 text-left truncate"
                  >
                    {p.title}
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(p.id)}
                      title={t.duplicate}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        title={t.delete}
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-[#334155]">
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-[#1E293B] rounded-md border border-slate-200 dark:border-[#334155]">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded ${
                lang === 'en'
                  ? 'bg-white dark:bg-[#0B1120] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              ENG
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('ka')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded ${
                lang === 'ka'
                  ? 'bg-white dark:bg-[#0B1120] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              ქარ
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleDark}
            title={t.theme}
            className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            {darkMode ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
            {darkMode ? t.light : t.dark}
          </button>
        </div>
      </div>
    </aside>
  );
}

import { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Search,
  ArrowUpDown,
  Focus,
  ExternalLink,
  Plus,
  Pencil,
  X,
  Check,
  Link2,
  ShieldAlert,
} from 'lucide-react';
import type { EntityType, GraphNode, GraphProject, Language } from '../types/graph';
import { TRANSLATIONS, formatConfidence } from '../utils/i18n';
import { COLOR_TOKENS, GraphIcon, OSINT_ENTITY_TYPES, getEntityPreset } from '../utils/iconCatalog';
import { RichTextPreview } from './RichTextEditor';

interface GraphTimelineViewProps {
  lang: Language;
  project: GraphProject;
  onUpdateNode: (id: string, patch: Partial<GraphNode>) => void;
  onFocusNodeInCanvas: (id: string) => void;
  onAddNode: () => void;
}

interface DatedNodeItem {
  node: GraphNode;
  ms: number;
  dayKey: string;
  dateSource: 'timestamp' | 'attribute' | 'note';
}

function parseStrictDateString(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  // 1. ISO date or timestamp: YYYY-MM-DD or YYYY-MM-DDTHH:mm...
  const isoMatch = s.match(
    /\b((?:19|20)\d{2}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?)\b/
  );
  if (isoMatch) {
    const ms = Date.parse(isoMatch[1]);
    if (!Number.isNaN(ms)) return ms;
  }

  // 2. Named English month with day & 4-digit year: e.g. Oct 8, 2026 / October 12 2026
  const namedMatch = s.match(
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+(?:19|20)\d{2})\b/i
  );
  if (namedMatch) {
    const ms = Date.parse(namedMatch[1]);
    if (!Number.isNaN(ms)) return ms;
  }

  // 3. Slash date DD/MM/YYYY or MM/DD/YYYY or YYYY/MM/DD (strictly 4-digit year)
  const ymdSlash = s.match(/\b((?:19|20)\d{2})\/(\d{1,2})\/(\d{1,2})\b/);
  if (ymdSlash) {
    const ms = Date.UTC(Number(ymdSlash[1]), Number(ymdSlash[2]) - 1, Number(ymdSlash[3]), 12, 0, 0);
    if (!Number.isNaN(ms)) return ms;
  }

  return null;
}

function parseNodeTimestamp(ts?: string): number | null {
  if (!ts || !ts.trim()) return null;
  const ms = Date.parse(ts.trim());
  return Number.isNaN(ms) ? null : ms;
}

function extractNodeDate(
  node: GraphNode
): { ms: number; dateSource: 'timestamp' | 'attribute' | 'note' } | null {
  const explicit = parseNodeTimestamp(node.timestamp);
  if (explicit !== null) {
    return { ms: explicit, dateSource: 'timestamp' };
  }

  for (const prop of node.properties || []) {
    const ms = parseStrictDateString(prop.value);
    if (ms !== null) {
      return { ms, dateSource: 'attribute' };
    }
  }

  const noteText = [node.subtitle || '', node.richText || ''].join(' ').trim();
  if (noteText) {
    const ms = parseStrictDateString(noteText);
    if (ms !== null) {
      return { ms, dateSource: 'note' };
    }
  }

  return null;
}

function toLocalInputValue(ts?: string, fallbackMs?: number): string {
  const ms = parseNodeTimestamp(ts) ?? fallbackMs ?? Date.now();
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

function formatDayHeading(dayKey: string, lang: Language): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat(lang === 'ka' ? 'ka-GE' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(dateObj);
}

function formatShortDate(ms: number, lang: Language): string {
  return new Intl.DateTimeFormat(lang === 'ka' ? 'ka-GE' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(ms));
}

function formatTimeOnly(ms: number, lang: Language): string {
  return new Intl.DateTimeFormat(lang === 'ka' ? 'ka-GE' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://');
}

export function GraphTimelineView({
  lang,
  project,
  onUpdateNode,
  onFocusNodeInCanvas,
  onAddNode,
}: GraphTimelineViewProps) {
  const t = TRANSLATIONS[lang].timeline;

  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [typeFilter, setTypeFilter] = useState<EntityType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingDateValue, setEditingDateValue] = useState('');

  const { datedAll, undatedAll } = useMemo(() => {
    const dated: DatedNodeItem[] = [];
    const undated: GraphNode[] = [];

    for (const node of project.nodes) {
      if (node.shape === 'group') continue;
      const extracted = extractNodeDate(node);
      if (extracted !== null) {
        const d = new Date(extracted.ms);
        const pad = (n: number) => String(n).padStart(2, '0');
        const dayKey = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        dated.push({ node, ms: extracted.ms, dayKey, dateSource: extracted.dateSource });
      } else {
        undated.push(node);
      }
    }
    return { datedAll: dated, undatedAll: undated };
  }, [project.nodes]);

  const filteredDated = useMemo(() => {
    const q = search.trim().toLowerCase();
    return datedAll
      .filter(({ node }) => {
        if (typeFilter !== 'all' && (node.entityType || 'evidence') !== typeFilter) return false;
        if (!q) return true;
        return (
          node.label.toLowerCase().includes(q) ||
          (node.subtitle || '').toLowerCase().includes(q) ||
          (node.richText || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (sortOrder === 'asc' ? a.ms - b.ms : b.ms - a.ms));
  }, [datedAll, typeFilter, search, sortOrder]);

  const groupedByDay = useMemo(() => {
    const groups: Array<{ dayKey: string; items: DatedNodeItem[] }> = [];
    const indexByDay = new Map<string, number>();

    for (const item of filteredDated) {
      const existingIdx = indexByDay.get(item.dayKey);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(item);
      } else {
        indexByDay.set(item.dayKey, groups.length);
        groups.push({ dayKey: item.dayKey, items: [item] });
      }
    }
    return groups;
  }, [filteredDated]);

  const datedIdSet = useMemo(() => new Set(datedAll.map((d) => d.node.id)), [datedAll]);
  const chronoLinksCount = useMemo(
    () => project.edges.filter((e) => datedIdSet.has(e.source) && datedIdSet.has(e.target)).length,
    [project.edges, datedIdSet]
  );

  const { minMs, maxMs } = useMemo(() => {
    if (filteredDated.length === 0) return { minMs: 0, maxMs: 0 };
    let lo = Infinity;
    let hi = -Infinity;
    for (const item of filteredDated) {
      if (item.ms < lo) lo = item.ms;
      if (item.ms > hi) hi = item.ms;
    }
    return { minMs: lo, maxMs: hi };
  }, [filteredDated]);

  function startEditDate(node: GraphNode, currentMs?: number) {
    setEditingNodeId(node.id);
    setEditingDateValue(toLocalInputValue(node.timestamp, currentMs));
  }

  function saveEditDate(nodeId: string) {
    if (!editingDateValue) return;
    const ms = Date.parse(editingDateValue);
    if (!Number.isNaN(ms)) {
      onUpdateNode(nodeId, { timestamp: new Date(ms).toISOString() });
    }
    setEditingNodeId(null);
  }

  function scrollToTimelineCard(nodeId: string) {
    setHighlightedId(nodeId);
    const el = document.getElementById(`timeline-node-${nodeId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
      setHighlightedId((cur) => (cur === nodeId ? null : cur));
    }, 2200);
  }

  return (
    <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Summary Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {t.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onAddNode}
          title={t.addEntityBtn}
          className="h-9 px-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.addEntityBtn}
        </button>
      </div>

      {/* 4 Compact Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statDated}</div>
          <div className="text-xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
            {datedAll.length}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statSpan}</div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white font-mono tabular-nums mt-1.5 truncate">
            {datedAll.length > 0
              ? `${formatShortDate(Math.min(...datedAll.map((d) => d.ms)), lang)} — ${formatShortDate(
                  Math.max(...datedAll.map((d) => d.ms)),
                  lang
                )}`
              : '—'}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statLinks}</div>
          <div className="text-xl font-semibold text-cyan-600 dark:text-cyan-400 font-mono tabular-nums mt-0.5">
            {chronoLinksCount}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statUndated}</div>
          <div className="text-xl font-semibold text-amber-600 dark:text-amber-400 font-mono tabular-nums mt-0.5">
            {undatedAll.length}
          </div>
        </div>
      </div>

      {/* Filters & Sort Controls */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-9 pl-8 pr-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as EntityType | 'all')}
            aria-label={t.allTypes}
            className="h-9 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">{t.allTypes}</option>
            {OSINT_ENTITY_TYPES.map((item) => (
              <option key={item.type} value={item.type}>
                {lang === 'ka' ? item.labelKa : item.labelEn}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))}
          title={sortOrder === 'asc' ? t.sortAsc : t.sortDesc}
          className="h-9 px-3 border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] hover:border-blue-500 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-blue-500" />
          {sortOrder === 'asc' ? t.sortAsc : t.sortDesc}
        </button>
      </div>

      {/* Horizontal Temporal Distribution Axis */}
      {filteredDated.length > 0 && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              {t.axisTitle}
            </span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {formatShortDate(minMs, lang)} → {formatShortDate(maxMs, lang)}
            </span>
          </div>

          <div className="relative h-10 flex items-center px-3">
            <div className="w-full h-1 bg-slate-200 dark:bg-[#334155] rounded-full relative">
              {filteredDated.map(({ node, ms }, idx) => {
                const span = maxMs - minMs;
                const pct =
                  span > 0
                    ? ((ms - minMs) / span) * 100
                    : filteredDated.length === 1
                    ? 50
                    : (idx / (filteredDated.length - 1)) * 100;
                const tok = COLOR_TOKENS[node.color] || COLOR_TOKENS.blue;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => scrollToTimelineCard(node.id)}
                    title={`${node.label} — ${formatShortDate(ms, lang)} ${formatTimeOnly(ms, lang)}`}
                    style={{ left: `${pct}%`, backgroundColor: tok.hex }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#0B1120] shadow-xs hover:scale-125 transition-transform focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Chronological Vertical Rail */}
      {groupedByDay.length === 0 ? (
        <div className="bg-white dark:bg-[#1E293B] border border-dashed border-slate-300 dark:border-[#334155] rounded-xl p-10 text-center space-y-2">
          <Calendar className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {datedAll.length === 0 ? t.emptyDated : t.emptyFiltered}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDay.map((group) => (
            <section key={group.dayKey} className="relative pl-6 sm:pl-8 space-y-3">
              {/* Vertical rail line */}
              <div
                aria-hidden="true"
                className="absolute left-2.5 sm:left-3.5 top-2 bottom-0 w-px bg-slate-200 dark:bg-[#334155]"
              />

              {/* Day marker & heading */}
              <div className="relative flex items-center gap-2.5">
                <span className="absolute -left-[21px] sm:-left-[23px] w-3 h-3 rounded-sm bg-blue-600 border-2 border-white dark:border-[#0B1120]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatDayHeading(group.dayKey, lang)}
                </h2>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  ({group.items.length})
                </span>
              </div>

              <div className="space-y-3">
                {group.items.map(({ node, ms, dateSource }) => {
                  const tok = COLOR_TOKENS[node.color] || COLOR_TOKENS.slate;
                  const preset = getEntityPreset(node.entityType);
                  const badgeTok = node.entityType ? COLOR_TOKENS[preset.color] : tok;
                  const isHighlighted = highlightedId === node.id;
                  const isEditing = editingNodeId === node.id;
                  const connectedEdges = project.edges.filter(
                    (e) => e.source === node.id || e.target === node.id
                  );

                  return (
                    <div
                      key={node.id}
                      id={`timeline-node-${node.id}`}
                      className={`bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl p-4 space-y-3 transition-shadow ${
                        isHighlighted ? 'ring-2 ring-blue-500 shadow-md' : ''
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            style={{ borderColor: badgeTok.hex }}
                            className={`w-9 h-9 rounded-full ${badgeTok.softBg} border-2 flex items-center justify-center shrink-0 mt-0.5`}
                          >
                            <GraphIcon id={node.icon} className={`w-4 h-4 ${badgeTok.iconText}`} />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {node.label}
                              </span>
                              <span className={`text-[11px] font-mono ${tok.iconText}`}>
                                {(lang === 'ka' ? preset.labelKa : preset.labelEn).split('/')[0].trim()}
                              </span>
                              {node.confidence && (
                                <span className="text-[11px] font-mono text-slate-400">
                                  · {formatConfidence(node.confidence, lang)}
                                </span>
                              )}
                              {node.verificationStatus === 'Unverified' && (
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-amber-600 dark:text-amber-400 font-medium">
                                  · <ShieldAlert className="w-3 h-3 shrink-0" />
                                  {lang === 'ka' ? 'დაუმოწმებელი' : 'Unverified'}
                                </span>
                              )}
                            </div>

                            {node.subtitle && (
                              <p className="text-xs text-slate-600 dark:text-slate-300">
                                {node.subtitle}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 pt-0.5">
                              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-300">
                                <Clock className="w-3 h-3 text-blue-500" />
                                {formatTimeOnly(ms, lang)}
                              </span>
                              {dateSource !== 'timestamp' && (
                                <span className="text-slate-400">
                                  · {dateSource === 'note' ? t.detectedNote : t.detectedAttr}
                                </span>
                              )}
                              {isSafeExternalUrl(node.url) && (
                                <a
                                  href={node.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-500 hover:underline inline-flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  {t.sourceLink}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Node Timeline Actions */}
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="datetime-local"
                                value={editingDateValue}
                                onChange={(e) => setEditingDateValue(e.target.value)}
                                className="h-8 px-2 bg-slate-50 dark:bg-[#0B1120] border border-blue-500 rounded-lg text-[11px] font-mono text-slate-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => saveEditDate(node.id)}
                                title={lang === 'ka' ? 'შენახვა' : 'Save'}
                                className="p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingNodeId(null)}
                                title={lang === 'ka' ? 'გაუქმება' : 'Cancel'}
                                className="p-1.5 border border-slate-200 dark:border-[#334155] text-slate-400 hover:text-slate-200 rounded-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditDate(node, ms)}
                                title={t.editDate}
                                className="px-2.5 py-1.5 text-[11px] font-medium border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:border-blue-500 rounded-lg inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                {t.editDate}
                              </button>
                              {node.timestamp && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateNode(node.id, { timestamp: undefined })}
                                  title={t.clearDate}
                                  className="p-1.5 border border-slate-200 dark:border-[#334155] text-slate-400 hover:text-rose-500 rounded-lg"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onFocusNodeInCanvas(node.id)}
                                title={t.focusCanvas}
                                className="px-2.5 py-1.5 text-[11px] font-medium bg-blue-600/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600/20 border border-blue-500/30 rounded-lg inline-flex items-center gap-1"
                              >
                                <Focus className="w-3 h-3" />
                                {t.focusCanvas}
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {node.richText?.trim() && (
                        <div className="pt-2 border-t border-slate-100 dark:border-[#334155]/70">
                          <RichTextPreview content={node.richText} compact />
                        </div>
                      )}

                      {connectedEdges.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 dark:border-[#334155]/70 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="text-slate-400 inline-flex items-center gap-1">
                            <Link2 className="w-3 h-3" />
                            {t.connectionsLabel}:
                          </span>
                          {connectedEdges.map((edge) => {
                            const otherId = edge.source === node.id ? edge.target : edge.source;
                            const otherNode = project.nodes.find((n) => n.id === otherId);
                            const isOtherDated = datedIdSet.has(otherId);
                            return (
                              <button
                                key={edge.id}
                                type="button"
                                onClick={() =>
                                  isOtherDated ? scrollToTimelineCard(otherId) : onFocusNodeInCanvas(otherId)
                                }
                                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] hover:border-blue-500 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                              >
                                <span className="font-mono text-[10px] text-cyan-600 dark:text-cyan-400">
                                  {edge.relation}
                                </span>
                                <span aria-hidden="true">→</span>
                                <span className="font-medium truncate max-w-[160px]">
                                  {otherNode?.label || otherId}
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
            </section>
          ))}
        </div>
      )}

      {/* Undated Nodes Section for Quick Date Assignment */}
      {undatedAll.length > 0 && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.undatedTitle} ({undatedAll.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.undatedDesc}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {undatedAll.map((node) => {
              const tok = COLOR_TOKENS[node.color] || COLOR_TOKENS.slate;
              return (
                <div
                  key={node.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-7 h-7 rounded-md ${tok.softBg} flex items-center justify-center shrink-0`}>
                      <GraphIcon id={node.icon} className={`w-3.5 h-3.5 ${tok.iconText}`} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {node.label}
                      </div>
                      {node.subtitle && (
                        <div className="text-[11px] text-slate-500 truncate">{node.subtitle}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateNode(node.id, { timestamp: new Date().toISOString() })}
                      title={t.assignNow}
                      className="px-2.5 py-1 text-[11px] font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md"
                    >
                      {t.assignNow}
                    </button>
                    <button
                      type="button"
                      onClick={() => onFocusNodeInCanvas(node.id)}
                      title={t.focusCanvas}
                      className="p-1.5 border border-slate-200 dark:border-[#334155] text-slate-500 hover:text-blue-400 rounded-md"
                    >
                      <Focus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

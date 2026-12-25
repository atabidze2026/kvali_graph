import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  X,
  Lock,
  Unlock,
  ExternalLink,
  ArrowRight,
  Search,
  Sparkles,
  ShieldAlert,
  Copy,
  Check,
  Clock,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import type {
  ConfidenceLevel,
  EdgeCurve,
  EdgeDirection,
  EdgeStyle,
  EntityType,
  GraphEdge,
  GraphNode,
  GraphProject,
  IconId,
  Language,
  NodeColor,
  NodeShape,
  VerificationStatus,
} from '../types/graph';
import { TRANSLATIONS, formatConfidence } from '../utils/i18n';
import {
  COLOR_TOKENS,
  GraphIcon,
  ICON_CATALOG,
  OSINT_ENTITY_TYPES,
  getEntityPreset,
  getIconsForEntityType,
} from '../utils/iconCatalog';
import { RichTextEditor } from './RichTextEditor';
import {
  apiGenerateExposureHints,
  apiRunOsintPivot,
  OsintApiError,
  type ApiHintsResult,
  type ApiPivotResult,
} from '../services/osintApi';
import { buildEntityDorks, buildOfflineExposureHints } from '../utils/osintDorks';

interface GraphInspectorProps {
  lang: Language;
  project: GraphProject;
  selectedNode: GraphNode | null;
  selectedEdge: GraphEdge | null;
  onUpdateProjectMeta: (patch: Partial<Pick<GraphProject, 'title' | 'description' | 'briefText'>>) => void;
  onUpdateNode: (id: string, patch: Partial<GraphNode>) => void;
  onDeleteNode: (id: string) => void;
  onUpdateEdge: (id: string, patch: Partial<GraphEdge>) => void;
  onDeleteEdge: (id: string) => void;
  onSelectNode: (id: string) => void;
  onSelectEdge: (id: string) => void;
  onMergePivotResult: (sourceNode: GraphNode, result: ApiPivotResult) => void;
  externalAction?: { nodeId: string; type: 'pivot' | 'dorks'; nonce: number } | null;
}

const COLOR_KEYS: NodeColor[] = [
  'blue',
  'violet',
  'cyan',
  'amber',
  'rose',
  'emerald',
  'orange',
  'teal',
  'gold',
  'slate',
];

function isSafeImageSrc(src: string | undefined): boolean {
  if (!src) return false;
  return (
    src.startsWith('https://') ||
    src.startsWith('http://') ||
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(src)
  );
}

function isSafeExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://');
}

export function GraphInspector({
  lang,
  project,
  selectedNode,
  selectedEdge,
  onUpdateProjectMeta,
  onUpdateNode,
  onDeleteNode,
  onUpdateEdge,
  onDeleteEdge,
  onSelectNode,
  onSelectEdge,
  onMergePivotResult,
  externalAction,
}: GraphInspectorProps) {
  const t = TRANSLATIONS[lang].inspector;
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [iconScope, setIconScope] = useState<'entity' | 'all'>('entity');
  const [iconSearch, setIconSearch] = useState('');

  // AI Transforms state
  const [pivotLoading, setPivotLoading] = useState(false);
  const [pivotResult, setPivotResult] = useState<ApiPivotResult | null>(null);
  const [pivotError, setPivotError] = useState<string | null>(null);

  const [showDorks, setShowDorks] = useState(false);
  const [copiedDorkId, setCopiedDorkId] = useState<string | null>(null);
  const [emailSha256, setEmailSha256] = useState<string | undefined>(undefined);

  const [hintsLoading, setHintsLoading] = useState(false);
  const [hintsResult, setHintsResult] = useState<{ data: ApiHintsResult; mode: 'live' | 'offline' } | null>(null);
  const [hintsError, setHintsError] = useState<string | null>(null);

  const aiSectionRef = useRef<HTMLDivElement | null>(null);
  const prevNodeIdRef = useRef<string | undefined>(selectedNode?.id);
  const lastActionNonceRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevNodeIdRef.current !== selectedNode?.id) {
      prevNodeIdRef.current = selectedNode?.id;
      setPivotResult(null);
      setPivotError(null);
      setShowDorks(false);
      setHintsResult(null);
      setHintsError(null);
    }

    if (
      externalAction &&
      selectedNode &&
      externalAction.nodeId === selectedNode.id &&
      externalAction.nonce !== lastActionNonceRef.current
    ) {
      lastActionNonceRef.current = externalAction.nonce;
      aiSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (externalAction.type === 'dorks') {
        setShowDorks(true);
      } else if (externalAction.type === 'pivot') {
        void handleRunPivotForNode(selectedNode);
      }
    }
  }, [selectedNode, externalAction]);

  useEffect(() => {
    let cancelled = false;
    if (selectedNode?.entityType !== 'email' || !selectedNode.label.trim()) {
      setEmailSha256(undefined);
      return;
    }
    const normalized = selectedNode.label.trim().toLowerCase();
    if (!globalThis.crypto?.subtle) {
      setEmailSha256(undefined);
      return;
    }
    globalThis.crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(normalized))
      .then((buf) => {
        if (cancelled) return;
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        setEmailSha256(hex);
      })
      .catch(() => {
        if (!cancelled) setEmailSha256(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedNode?.entityType, selectedNode?.label]);

  function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    if (!selectedNode) return;
    const file = e.target.files?.[0];
    if (!file || file.size > 1.5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafeImageSrc(reader.result)) {
        onUpdateNode(selectedNode.id, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleRunPivotForNode(targetNode: GraphNode) {
    setPivotLoading(true);
    setPivotError(null);
    setPivotResult(null);
    try {
      const contextLabels = project.nodes
        .filter((n) => n.id !== targetNode.id && n.shape !== 'group')
        .map((n) => n.label)
        .slice(0, 12);
      const data = await apiRunOsintPivot({
        label: targetNode.label,
        entityType: targetNode.entityType || 'evidence',
        subtitle: targetNode.subtitle,
        notes: targetNode.richText,
        contextLabels,
      });
      setPivotResult(data);
      if (data.entities.length > 0) {
        onMergePivotResult(targetNode, data);
      }
    } catch (err) {
      setPivotError(
        err instanceof OsintApiError
          ? err.message
          : lang === 'ka'
          ? 'Gemini ძიების გაშვება ვერ მოხერხდა.'
          : 'Unable to run Gemini Search pivot.'
      );
    } finally {
      setPivotLoading(false);
    }
  }

  function handleRunPivot() {
    if (!selectedNode) return;
    void handleRunPivotForNode(selectedNode);
  }

  async function handleRunHints() {
    if (!selectedNode) return;
    setHintsLoading(true);
    setHintsError(null);
    try {
      const data = await apiGenerateExposureHints({
        label: selectedNode.label,
        entityType: selectedNode.entityType || 'evidence',
        subtitle: selectedNode.subtitle,
        notes: selectedNode.richText,
      });
      setHintsResult({ data, mode: 'live' });
    } catch (err) {
      setHintsError(
        err instanceof OsintApiError
          ? err.message
          : lang === 'ka'
          ? 'AI რისკის რჩევების მიღება ვერ მოხერხდა.'
          : 'Unable to fetch AI exposure hints.'
      );
    } finally {
      setHintsLoading(false);
    }
  }

  // Case 1: Node Selected
  if (selectedNode) {
    const connectedEdges = project.edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );
    const dorks = buildEntityDorks(selectedNode.label, selectedNode.entityType || 'evidence', lang, {
      emailSha256,
    });
    const passivePivots = dorks.filter((d) => d.kind === 'pivot');
    const searchDorks = dorks.filter((d) => d.kind === 'dork');

    return (
      <aside className="w-full lg:w-[348px] shrink-0 bg-white dark:bg-[#1E293B] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#334155] lg:h-[calc(100vh-6.75rem)] overflow-y-auto p-4 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#334155]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-lg ${COLOR_TOKENS[selectedNode.color].softBg} flex items-center justify-center shrink-0`}
            >
              <GraphIcon
                id={selectedNode.icon}
                className={`w-4 h-4 ${COLOR_TOKENS[selectedNode.color].iconText}`}
              />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {t.nodeSettings}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUpdateNode(selectedNode.id, { locked: !selectedNode.locked })}
            title={t.lockPos}
            className={`p-1.5 rounded-lg border text-xs ${
              selectedNode.locked
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-[#334155] text-slate-400 hover:text-slate-200'
            }`}
          >
            {selectedNode.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* AI Transforms Section (Core Feature) */}
        <div
          ref={aiSectionRef}
          className="p-3 rounded-xl border border-blue-500/30 bg-blue-50/50 dark:bg-[#0B1120] space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              {t.aiTransforms}
            </span>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={pivotLoading}
              onClick={handleRunPivot}
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {pivotLoading ? t.runningPivot : t.runPivot}
            </button>

            <button
              type="button"
              onClick={() => setShowDorks((v) => !v)}
              className="w-full py-2 px-3 rounded-lg border border-cyan-500/40 bg-white dark:bg-[#1E293B] hover:border-cyan-400 text-cyan-700 dark:text-cyan-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              {t.generateDorks}
            </button>

            <button
              type="button"
              disabled={hintsLoading}
              onClick={handleRunHints}
              className="w-full py-2 px-3 rounded-lg border border-amber-500/40 bg-white dark:bg-[#1E293B] hover:border-amber-400 text-amber-700 dark:text-amber-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {hintsLoading ? t.runningHints : t.exposureHints}
            </button>
          </div>

          {/* Pivot Output / Error */}
          {pivotError && (
            <div className="p-2.5 rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
              <span>{pivotError}</span>
            </div>
          )}

          {pivotResult && (
            <div className="p-2.5 rounded-lg border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/25 text-[11px] space-y-2">
              <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                {lang === 'ka'
                  ? `ცოცხალი Gemini + ძიება (დაემატა ${pivotResult.entities.length} კვანძი)`
                  : `Live Gemini + Search (${pivotResult.entities.length} nodes added)`}
              </div>
              {pivotResult.entities.length > 0 && (
                <div className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="w-3 h-3 shrink-0" />
                  <span>
                    {lang === 'ka'
                      ? 'ავტომატურად მონიშნულია: დაბალი · დაუმოწმებელი'
                      : 'Auto-flagged: Low confidence · Unverified'}
                  </span>
                </div>
              )}
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{pivotResult.summary}</p>
              {pivotResult.citations.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-emerald-500/20">
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'ka' ? 'დამოწმებული წყაროები:' : 'Grounded Citations:'}
                  </div>
                  {pivotResult.citations.map((cit, i) => (
                    <a
                      key={i}
                      href={cit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 hover:underline truncate"
                    >
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{cit.title || cit.url}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Direct Passive OSINT Pivots + Google Dorks & X-Ray Links */}
          {showDorks && (
            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] space-y-3">
              {passivePivots.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span>
                      {lang === 'ka' ? 'პირდაპირი პასიური OSINT ბმულები' : 'Direct Passive OSINT Pivots'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      {passivePivots.length}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {passivePivots.map((item) => (
                      <div
                        key={item.id}
                        className="p-2 rounded border border-cyan-500/25 bg-cyan-50/40 dark:bg-[#0B1120] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 truncate">
                            {item.label}
                          </span>
                          <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 shrink-0">
                            {item.source}
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            {item.note}
                          </p>
                        )}
                        <div className="flex items-center gap-2.5 pt-0.5">
                          {isSafeExternalUrl(item.url) && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              {lang === 'ka' ? 'გახსნა' : 'Open Pivot'}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(item.url);
                              setCopiedDorkId(item.id);
                              setTimeout(() => setCopiedDorkId(null), 1500);
                            }}
                            className="text-[10px] text-slate-500 hover:text-slate-200 inline-flex items-center gap-1"
                          >
                            {copiedDorkId === item.id ? (
                              <Check className="w-2.5 h-2.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                            {lang === 'ka'
                              ? copiedDorkId === item.id
                                ? 'დაკოპირდა'
                                : 'ბმული'
                              : copiedDorkId === item.id
                              ? 'Copied'
                              : 'Copy URL'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {searchDorks.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#334155]">
                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span>
                      {lang === 'ka' ? 'Google Dorks და X-Ray მოთხოვნები' : 'Google Dorks & X-Ray Queries'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      {searchDorks.length}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {searchDorks.map((dork) => (
                      <div
                        key={dork.id}
                        className="p-2 rounded border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 truncate">
                            {dork.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                            {dork.source}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {dork.query}
                        </div>
                        {dork.note && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            {dork.note}
                          </p>
                        )}
                        <div className="flex items-center gap-2.5 pt-0.5">
                          {isSafeExternalUrl(dork.url) && (
                            <a
                              href={dork.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              {lang === 'ka' ? 'ძიების გახსნა' : 'Open Search'}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(dork.query);
                              setCopiedDorkId(dork.id);
                              setTimeout(() => setCopiedDorkId(null), 1500);
                            }}
                            className="text-[10px] text-slate-500 hover:text-slate-200 inline-flex items-center gap-1"
                          >
                            {copiedDorkId === dork.id ? (
                              <Check className="w-2.5 h-2.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                            {lang === 'ka'
                              ? copiedDorkId === dork.id
                                ? 'დაკოპირდა'
                                : 'კოპირება'
                              : copiedDorkId === dork.id
                              ? 'Copied'
                              : 'Copy'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Risk & Exposure Hints Output / Error */}
          {hintsError && (
            <div className="p-2.5 rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 space-y-1.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                <span>{hintsError}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setHintsResult({
                    data: buildOfflineExposureHints(selectedNode.label, selectedNode.entityType, lang),
                    mode: 'offline',
                  })
                }
                className="px-2.5 py-1 text-[10px] font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded"
              >
                {lang === 'ka'
                  ? 'ოფლაინ პასიური OSINT გზამკვლევის ჩვენება'
                  : 'Show Offline Passive OSINT Playbook'}
              </button>
            </div>
          )}

          {hintsResult && (
            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {lang === 'ka' ? 'პასიური OSINT შემოწმებები' : 'Passive OSINT Checks'}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {lang === 'ka'
                    ? hintsResult.mode === 'live'
                      ? 'ცოცხალი AI'
                      : 'ოფლაინ რეჟიმი'
                    : hintsResult.mode === 'live'
                    ? 'Live AI'
                    : 'Offline Fallback'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {hintsResult.data.summary}
              </p>
              <div className="space-y-1.5">
                {hintsResult.data.checks.map((c, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] space-y-0.5"
                  >
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {c.title} <span className="text-[10px] font-mono text-slate-400">· {c.category}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">{c.rationale}</div>
                    <div className="text-[10px] text-cyan-600 dark:text-cyan-400">{c.passiveMethod}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Entity Type + Label + Subtitle + Confidence */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.entityType}
            </label>
            <select
              value={selectedNode.entityType || 'evidence'}
              onChange={(e) => {
                const nextType = e.target.value as EntityType;
                const preset = getEntityPreset(nextType);
                onUpdateNode(selectedNode.id, {
                  entityType: nextType,
                  icon: preset.icon,
                  color: preset.color,
                });
              }}
              className="w-full h-9 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100"
            >
              {OSINT_ENTITY_TYPES.map((item) => (
                <option key={item.type} value={item.type}>
                  {lang === 'ka' ? item.labelKa : item.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.label}
            </label>
            <input
              type="text"
              value={selectedNode.label}
              onChange={(e) => onUpdateNode(selectedNode.id, { label: e.target.value })}
              className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {selectedNode.shape !== 'group' && selectedNode.shape !== 'note' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.subtitle}
              </label>
              <input
                type="text"
                value={selectedNode.subtitle || ''}
                onChange={(e) => onUpdateNode(selectedNode.id, { subtitle: e.target.value })}
                className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {/* Confidence Level */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.confidence}
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
              {(['High', 'Medium', 'Low'] as ConfidenceLevel[]).map((lvl) => {
                const active = (selectedNode.confidence || 'Medium') === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateNode(selectedNode.id, { confidence: lvl })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      active
                        ? lvl === 'High'
                          ? 'bg-emerald-600 text-white'
                          : lvl === 'Medium'
                          ? 'bg-amber-600 text-white'
                          : 'bg-rose-600 text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {formatConfidence(lvl, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verification Status */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.verificationStatus}
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
              {(['Unverified', 'Verified'] as VerificationStatus[]).map((status) => {
                const current = selectedNode.verificationStatus || 'Verified';
                const active = current === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onUpdateNode(selectedNode.id, { verificationStatus: status })}
                    className={`py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? status === 'Verified'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-600 text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {status === 'Verified' ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    {status === 'Verified' ? t.verified : t.unverified}
                  </button>
                );
              })}
            </div>
            {selectedNode.verificationStatus === 'Unverified' && (
              <div className="p-2.5 rounded-lg border border-amber-400/40 bg-amber-50 dark:bg-amber-950/25 space-y-2">
                <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
                  {selectedNode.aiGenerated
                    ? t.aiFlagHint
                    : lang === 'ka'
                    ? 'ელემენტი ჯერ არ არის გადამოწმებული ანალიტიკოსის მიერ.'
                    : 'This entity has not yet been manually verified by an analyst.'}
                </p>
                <button
                  type="button"
                  onClick={() => onUpdateNode(selectedNode.id, { verificationStatus: 'Verified' })}
                  className="w-full py-1.5 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.markVerified}
                </button>
              </div>
            )}
          </div>

          {/* Timestamp */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {t.timestamp}
              </label>
              <div className="flex items-center gap-2">
                {selectedNode.timestamp && (
                  <button
                    type="button"
                    onClick={() => onUpdateNode(selectedNode.id, { timestamp: undefined })}
                    title={lang === 'ka' ? 'თარიღის წაშლა' : 'Clear date'}
                    className="text-[11px] font-medium text-rose-500 hover:underline"
                  >
                    {lang === 'ka' ? 'წაშლა' : 'Clear'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUpdateNode(selectedNode.id, { timestamp: new Date().toISOString() })}
                  title={t.refreshTimestamp}
                  className="text-[11px] font-medium text-blue-500 hover:underline"
                >
                  {t.refreshTimestamp}
                </button>
              </div>
            </div>
            <input
              type="datetime-local"
              value={(() => {
                if (!selectedNode.timestamp) return '';
                const ms = Date.parse(selectedNode.timestamp);
                if (Number.isNaN(ms)) return '';
                const d = new Date(ms);
                const pad = (n: number) => String(n).padStart(2, '0');
                return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
                  d.getHours()
                )}:${pad(d.getMinutes())}`;
              })()}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  onUpdateNode(selectedNode.id, { timestamp: undefined });
                  return;
                }
                const ms = Date.parse(val);
                if (!Number.isNaN(ms)) {
                  onUpdateNode(selectedNode.id, { timestamp: new Date(ms).toISOString() });
                }
              }}
              className="w-full h-8 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-[11px] font-mono text-slate-600 dark:text-slate-300"
            />
          </div>
        </div>

        {/* Shape Selector */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.shape}
          </label>
          <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
            {(
              [
                ['card', t.shapes.card],
                ['circle', t.shapes.circle],
                ['diamond', t.shapes.diamond],
                ['note', t.shapes.note],
                ['group', t.shapes.group],
              ] as Array<[NodeShape, string]>
            ).map(([sh, label]) => (
              <button
                key={sh}
                type="button"
                onClick={() =>
                  onUpdateNode(selectedNode.id, {
                    shape: sh,
                    width: sh === 'group' ? selectedNode.width || 320 : sh === 'note' ? selectedNode.width || 240 : selectedNode.width,
                    height: sh === 'group' ? selectedNode.height || 240 : sh === 'note' ? selectedNode.height || 130 : selectedNode.height,
                  })
                }
                className={`py-1.5 px-1 text-[10px] font-medium rounded-md truncate transition-colors ${
                  selectedNode.shape === sh
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {(selectedNode.shape === 'group' || selectedNode.shape === 'note') && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.dimensions}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={140}
                max={900}
                step={10}
                value={selectedNode.width || (selectedNode.shape === 'group' ? 320 : 240)}
                onChange={(e) => onUpdateNode(selectedNode.id, { width: Number(e.target.value) || 240 })}
                className="h-8 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-mono"
              />
              <input
                type="number"
                min={80}
                max={800}
                step={10}
                value={selectedNode.height || (selectedNode.shape === 'group' ? 240 : 120)}
                onChange={(e) => onUpdateNode(selectedNode.id, { height: Number(e.target.value) || 120 })}
                className="h-8 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-mono"
              />
            </div>
          </div>
        )}

        {/* Color Swatches */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.color}
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {COLOR_KEYS.map((c) => {
              const active = selectedNode.color === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdateNode(selectedNode.id, { color: c })}
                  title={lang === 'ka' ? COLOR_TOKENS[c].nameKa : COLOR_TOKENS[c].nameEn}
                  style={{ backgroundColor: COLOR_TOKENS[c].hex }}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    active ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#1E293B] scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Icon Picker */}
        {(() => {
          const preset = getEntityPreset(selectedNode.entityType);
          const badgeTok = selectedNode.entityType ? COLOR_TOKENS[preset.color] : COLOR_TOKENS[selectedNode.color];
          const entityIcons = getIconsForEntityType(selectedNode.entityType || 'evidence');
          const sourceList = iconScope === 'entity' && !iconSearch.trim() ? entityIcons : ICON_CATALOG;
          const filteredIcons = sourceList.filter((ic) => {
            if (!iconSearch.trim()) return true;
            const q = iconSearch.trim().toLowerCase();
            return (
              ic.labelKa.toLowerCase().includes(q) ||
              ic.labelEn.toLowerCase().includes(q) ||
              ic.id.includes(q)
            );
          });
          const activeMeta = ICON_CATALOG.find((ic) => ic.id === selectedNode.icon);

          return (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    style={{ borderColor: badgeTok.hex }}
                    className={`w-6 h-6 rounded-full ${badgeTok.softBg} border flex items-center justify-center shrink-0`}
                  >
                    <GraphIcon id={selectedNode.icon} className={`w-3.5 h-3.5 ${badgeTok.iconText}`} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {t.icon}
                    </div>
                    {activeMeta && (
                      <div className="text-[10px] text-slate-400 truncate">
                        {lang === 'ka' ? activeMeta.labelKa : activeMeta.labelEn}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIconPicker((v) => !v)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                >
                  {t.changeIcon}
                </button>
              </div>

              {showIconPicker && (
                <div className="p-2 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg space-y-2">
                  <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/60 dark:bg-[#1E293B] rounded-md">
                    <button
                      type="button"
                      onClick={() => setIconScope('entity')}
                      className={`py-1 text-[10px] font-medium rounded transition-colors ${
                        iconScope === 'entity'
                          ? 'bg-white dark:bg-[#0B1120] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {(lang === 'ka' ? preset.labelKa : preset.labelEn).split('/')[0].trim()} ({entityIcons.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setIconScope('all')}
                      className={`py-1 text-[10px] font-medium rounded transition-colors ${
                        iconScope === 'all'
                          ? 'bg-white dark:bg-[#0B1120] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {lang === 'ka' ? `ყველა (${ICON_CATALOG.length})` : `All (${ICON_CATALOG.length})`}
                    </button>
                  </div>

                  <input
                    type="text"
                    value={iconSearch}
                    onChange={(e) => setIconSearch(e.target.value)}
                    placeholder={lang === 'ka' ? 'ხატულის ძიება...' : 'Filter icons...'}
                    className="w-full h-7 px-2.5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded text-[11px]"
                  />

                  <div className="grid grid-cols-4 gap-1.5 max-h-52 overflow-y-auto">
                    {filteredIcons.map((ic) => {
                      const icLabel = lang === 'ka' ? ic.labelKa : ic.labelEn;
                      const active = selectedNode.icon === ic.id;
                      const icColor = iconScope === 'entity' ? badgeTok : COLOR_TOKENS[ic.defaultColor];
                      return (
                        <button
                          key={ic.id}
                          type="button"
                          onClick={() => {
                            onUpdateNode(selectedNode.id, { icon: ic.id as IconId });
                            setShowIconPicker(false);
                          }}
                          title={icLabel}
                          className={`flex flex-col items-center justify-center gap-1 p-1.5 rounded-lg border transition-colors ${
                            active
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60'
                              : 'border-transparent bg-white/70 dark:bg-[#1E293B]/70 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <span
                            style={{ borderColor: icColor.hex }}
                            className={`w-6 h-6 rounded-full ${icColor.softBg} border flex items-center justify-center`}
                          >
                            <GraphIcon id={ic.id} className={`w-3.5 h-3.5 ${icColor.iconText}`} />
                          </span>
                          <span className="w-full text-center text-[9px] leading-tight text-slate-600 dark:text-slate-300 truncate">
                            {icLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Source URL & Image */}
        {selectedNode.shape !== 'group' && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#334155]">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.urlLabel}
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="url"
                  value={selectedNode.url || ''}
                  placeholder="https://..."
                  onChange={(e) => onUpdateNode(selectedNode.id, { url: e.target.value })}
                  className="flex-1 h-8 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded text-xs font-mono"
                />
                {isSafeExternalUrl(selectedNode.url) && (
                  <a
                    href={selectedNode.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.imageLabel}
              </span>
              <div className="flex items-center gap-2">
                <label className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-[#334155] rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1">
                  <Upload className="w-3 h-3" />
                  {t.uploadImage}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
                {selectedNode.imageUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateNode(selectedNode.id, { imageUrl: undefined })}
                    className="text-[11px] text-rose-500 hover:underline"
                  >
                    {t.removeImage}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Analyst Notes (Markdown) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.richNotes}
          </label>
          <RichTextEditor
            lang={lang}
            value={selectedNode.richText || ''}
            onChange={(val) => onUpdateNode(selectedNode.id, { richText: val })}
            placeholder={lang === 'ka' ? 'ჩაწერეთ ანალიტიკური შენიშვნა...' : 'Write analyst notes...'}
            rows={4}
            compact
          />
        </div>

        {/* Custom Key-Value Attributes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.properties}
            </label>
            <button
              type="button"
              onClick={() => {
                const next = [
                  ...(selectedNode.properties || []),
                  { id: `prop-${Date.now()}`, key: '', value: '' },
                ];
                onUpdateNode(selectedNode.id, { properties: next });
              }}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
            >
              <Plus className="w-3 h-3" />
              {t.addProperty}
            </button>
          </div>

          <div className="space-y-1.5">
            {(selectedNode.properties || []).map((prop) => (
              <div key={prop.id} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={prop.key}
                  placeholder={t.propKey}
                  onChange={(e) => {
                    const next = (selectedNode.properties || []).map((p) =>
                      p.id === prop.id ? { ...p, key: e.target.value } : p
                    );
                    onUpdateNode(selectedNode.id, { properties: next });
                  }}
                  className="w-2/5 h-8 px-2 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded text-[11px] font-medium"
                />
                <input
                  type="text"
                  value={prop.value}
                  placeholder={t.propValue}
                  onChange={(e) => {
                    const next = (selectedNode.properties || []).map((p) =>
                      p.id === prop.id ? { ...p, value: e.target.value } : p
                    );
                    onUpdateNode(selectedNode.id, { properties: next });
                  }}
                  className="flex-1 h-8 px-2 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded text-[11px] font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = (selectedNode.properties || []).filter((p) => p.id !== prop.id);
                    onUpdateNode(selectedNode.id, { properties: next });
                  }}
                  className="p-1 text-slate-400 hover:text-rose-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Connected Edges Quick List */}
        {connectedEdges.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#334155]">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.connections} ({connectedEdges.length})
            </div>
            <div className="space-y-1">
              {connectedEdges.map((edge) => {
                const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
                const otherNode = project.nodes.find((n) => n.id === otherId);
                return (
                  <div
                    key={edge.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectEdge(edge.id)}
                      className="flex items-center gap-1.5 min-w-0 flex-1 text-left hover:text-blue-400"
                    >
                      <span className="font-mono text-[11px] text-slate-500 truncate">{edge.relation}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {otherNode?.label || otherId}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectNode(otherId)}
                      title={lang === 'ka' ? 'კვანძზე გადასვლა' : 'Inspect node'}
                      className="text-[10px] text-blue-500 shrink-0 hover:underline"
                    >
                      {lang === 'ka' ? 'გახსნა' : 'Go'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => onDeleteNode(selectedNode.id)}
          className="w-full py-2 px-3 border border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium rounded-lg inline-flex items-center justify-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t.deleteNode}
        </button>
      </aside>
    );
  }

  // Case 2: Edge Selected
  if (selectedEdge) {
    const src = project.nodes.find((n) => n.id === selectedEdge.source);
    const dst = project.nodes.find((n) => n.id === selectedEdge.target);

    return (
      <aside className="w-full lg:w-[348px] shrink-0 bg-white dark:bg-[#1E293B] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#334155] lg:h-[calc(100vh-6.75rem)] overflow-y-auto p-4 space-y-5">
        <div className="pb-3 border-b border-slate-200 dark:border-[#334155] space-y-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.edgeSettings}</h2>
          <div className="text-xs text-slate-500 font-mono truncate">
            {src?.label || selectedEdge.source} → {dst?.label || selectedEdge.target}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.relationLabel}
          </label>
          <input
            type="text"
            value={selectedEdge.relation}
            onChange={(e) => onUpdateEdge(selectedEdge.id, { relation: e.target.value })}
            className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <div className="flex flex-wrap gap-1">
            {(lang === 'ka'
              ? ['ფლობს', 'მუშაობს', 'დაკავშირებულია', 'ელფოსტა', 'მიემართება_IP', 'აკონტროლებს']
              : ['owns', 'works_at', 'associated_with', 'linked_email', 'resolves_to', 'controls']
            ).map((presetRel) => (
              <button
                key={presetRel}
                type="button"
                onClick={() => onUpdateEdge(selectedEdge.id, { relation: presetRel })}
                className="px-2 py-0.5 text-[10px] font-mono rounded border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:border-blue-500"
              >
                {presetRel}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.direction}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
            {(
              [
                ['directed', t.directions.directed],
                ['bidirectional', t.directions.bidirectional],
                ['undirected', t.directions.undirected],
              ] as Array<[EdgeDirection, string]>
            ).map(([dir, label]) => (
              <button
                key={dir}
                type="button"
                onClick={() => onUpdateEdge(selectedEdge.id, { direction: dir })}
                className={`py-1.5 text-[11px] font-medium rounded-md truncate ${
                  selectedEdge.direction === dir
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.lineStyle}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
            {(
              [
                ['solid', t.styles.solid],
                ['dashed', t.styles.dashed],
                ['dotted', t.styles.dotted],
              ] as Array<[EdgeStyle, string]>
            ).map(([st, label]) => (
              <button
                key={st}
                type="button"
                onClick={() => onUpdateEdge(selectedEdge.id, { style: st })}
                className={`py-1.5 text-[11px] font-medium rounded-md truncate ${
                  selectedEdge.style === st
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.curveStyle}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
            {(
              [
                ['bezier', t.curves.bezier],
                ['straight', t.curves.straight],
                ['step', t.curves.step],
              ] as Array<[EdgeCurve, string]>
            ).map(([cv, label]) => (
              <button
                key={cv}
                type="button"
                onClick={() => onUpdateEdge(selectedEdge.id, { curve: cv })}
                className={`py-1.5 text-[11px] font-medium rounded-md truncate ${
                  selectedEdge.curve === cv
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.thickness}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg">
            {([1, 2, 3] as const).map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => onUpdateEdge(selectedEdge.id, { thickness: th })}
                className={`py-1.5 text-xs font-mono font-medium rounded-md ${
                  selectedEdge.thickness === th
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {th}px
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.color}
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {COLOR_KEYS.map((c) => (
              <button
                key={c}
                type="button"
                title={lang === 'ka' ? COLOR_TOKENS[c].nameKa : COLOR_TOKENS[c].nameEn}
                onClick={() => onUpdateEdge(selectedEdge.id, { color: c })}
                style={{ backgroundColor: COLOR_TOKENS[c].hex }}
                className={`w-5 h-5 rounded-full ${
                  selectedEdge.color === c
                    ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#1E293B] scale-110'
                    : 'opacity-80 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.richNotes}
          </label>
          <RichTextEditor
            lang={lang}
            value={selectedEdge.notes || ''}
            onChange={(val) => onUpdateEdge(selectedEdge.id, { notes: val })}
            placeholder="..."
            rows={4}
            compact
          />
        </div>

        <button
          type="button"
          onClick={() => onDeleteEdge(selectedEdge.id)}
          className="w-full py-2 px-3 border border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium rounded-lg inline-flex items-center justify-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t.deleteEdge}
        </button>
      </aside>
    );
  }

  // Case 3: Nothing selected -> Case Overview & Brief
  return (
    <aside className="w-full lg:w-[348px] shrink-0 bg-white dark:bg-[#1E293B] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#334155] lg:h-[calc(100vh-6.75rem)] overflow-y-auto p-4 space-y-5">
      <div className="pb-3 border-b border-slate-200 dark:border-[#334155]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.graphBrief}</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          {lang === 'ka'
            ? 'აირჩიეთ ნებისმიერი ელემენტი ტილოზე დეტალების რედაქტირებისთვის ან AI OSINT გაშლისთვის.'
            : 'Click any entity node on the canvas to inspect metadata or run AI OSINT Transforms.'}
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            {t.graphTitle}
          </label>
          <input
            type="text"
            value={project.title}
            onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
            className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            {t.graphDesc}
          </label>
          <textarea
            rows={2}
            value={project.description}
            onChange={(e) => onUpdateProjectMeta({ description: e.target.value })}
            className="w-full p-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100 resize-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.caseNarrative}
        </label>
        <RichTextEditor
          lang={lang}
          value={project.briefText}
          onChange={(val) => onUpdateProjectMeta({ briefText: val })}
          placeholder={
            lang === 'ka'
              ? '# კვლევის ანოტაცია\n- დაამატეთ ძირითადი მიგნებები...'
              : '# Investigation Dossier\n- Document key findings and pivot leads...'
          }
          rows={10}
        />
      </div>
    </aside>
  );
}

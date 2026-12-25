import { useState } from 'react';
import { Search, Plus, Trash2, Focus, Download } from 'lucide-react';
import type {
  ConfidenceLevel,
  GraphEdge,
  GraphNode,
  GraphProject,
  Language,
  NodeColor,
  NodeShape,
} from '../types/graph';
import { TRANSLATIONS, formatConfidence } from '../utils/i18n';
import { COLOR_TOKENS, GraphIcon } from '../utils/iconCatalog';
import { exportConnectionsCsv, exportEntitiesCsv } from '../utils/graphExport';

interface GraphMatrixViewProps {
  lang: Language;
  project: GraphProject;
  onUpdateNode: (id: string, patch: Partial<GraphNode>) => void;
  onDeleteNode: (id: string) => void;
  onAddNode: () => void;
  onUpdateEdge: (id: string, patch: Partial<GraphEdge>) => void;
  onDeleteEdge: (id: string) => void;
  onFocusNodeInCanvas: (id: string) => void;
}

export function GraphMatrixView({
  lang,
  project,
  onUpdateNode,
  onDeleteNode,
  onAddNode,
  onUpdateEdge,
  onDeleteEdge,
  onFocusNodeInCanvas,
}: GraphMatrixViewProps) {
  const t = TRANSLATIONS[lang].matrix;
  const ti = TRANSLATIONS[lang].inspector;
  const [subTab, setSubTab] = useState<'nodes' | 'edges'>('nodes');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();

  const filteredNodes = project.nodes.filter((n) => {
    if (!q) return true;
    return (
      n.label.toLowerCase().includes(q) ||
      (n.subtitle || '').toLowerCase().includes(q) ||
      (n.richText || '').toLowerCase().includes(q)
    );
  });

  const filteredEdges = project.edges.filter((e) => {
    if (!q) return true;
    const sLabel = project.nodes.find((n) => n.id === e.source)?.label || '';
    const dLabel = project.nodes.find((n) => n.id === e.target)?.label || '';
    return (
      e.relation.toLowerCase().includes(q) ||
      sLabel.toLowerCase().includes(q) ||
      dLabel.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
          {t.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('nodes')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              subTab === 'nodes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.nodesTab} ({project.nodes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('edges')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              subTab === 'edges'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.edgesTab} ({project.edges.length})
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-9 pl-8 pr-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="button"
            onClick={() => (subTab === 'nodes' ? exportEntitiesCsv(project) : exportConnectionsCsv(project))}
            title={subTab === 'nodes' ? t.exportCsvEntities : t.exportCsvEdges}
            className="h-9 px-3 border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] hover:border-blue-500 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            {subTab === 'nodes' ? t.exportCsvEntities : t.exportCsvEdges}
          </button>
          {subTab === 'nodes' && (
            <button
              type="button"
              onClick={onAddNode}
              className="h-9 px-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addNodeRow}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {subTab === 'nodes' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-[#0B1120]/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t.colLabel}</th>
                  <th className="py-3 px-4">{t.colSubtitle}</th>
                  <th className="py-3 px-4">{ti.confidence}</th>
                  <th className="py-3 px-4">{t.colShape}</th>
                  <th className="py-3 px-4">{t.colColor}</th>
                  <th className="py-3 px-4">{t.colProps}</th>
                  <th className="py-3 px-4 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#334155]/60 text-xs">
                {filteredNodes.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded ${COLOR_TOKENS[n.color].softBg} flex items-center justify-center shrink-0`}
                        >
                          <GraphIcon id={n.icon} className={`w-3.5 h-3.5 ${COLOR_TOKENS[n.color].iconText}`} />
                        </span>
                        <input
                          type="text"
                          value={n.label}
                          onChange={(e) => onUpdateNode(n.id, { label: e.target.value })}
                          className="bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-950 rounded px-2 py-1 font-medium text-slate-900 dark:text-white w-44"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={n.subtitle || ''}
                        onChange={(e) => onUpdateNode(n.id, { subtitle: e.target.value })}
                        placeholder="—"
                        className="bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-600 focus:bg-white dark:focus:bg-[#0B1120] rounded px-2 py-1 text-slate-600 dark:text-slate-300 w-40"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={n.confidence || 'Medium'}
                        onChange={(e) => onUpdateNode(n.id, { confidence: e.target.value as ConfidenceLevel })}
                        className="h-8 px-2 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded text-xs"
                      >
                        <option value="High">{formatConfidence('High', lang)}</option>
                        <option value="Medium">{formatConfidence('Medium', lang)}</option>
                        <option value="Low">{formatConfidence('Low', lang)}</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={n.shape}
                        onChange={(e) => onUpdateNode(n.id, { shape: e.target.value as NodeShape })}
                        className="h-8 px-2 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded text-xs"
                      >
                        <option value="card">{ti.shapes.card}</option>
                        <option value="circle">{ti.shapes.circle}</option>
                        <option value="diamond">{ti.shapes.diamond}</option>
                        <option value="note">{ti.shapes.note}</option>
                        <option value="group">{ti.shapes.group}</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={n.color}
                        onChange={(e) => onUpdateNode(n.id, { color: e.target.value as NodeColor })}
                        className="h-8 px-2 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded text-xs"
                      >
                        {Object.entries(COLOR_TOKENS).map(([k, tok]) => (
                          <option key={k} value={k}>
                            {lang === 'ka' ? tok.nameKa : tok.nameEn}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500 tabular-nums">
                      {n.properties?.length || 0} {lang === 'ka' ? 'ველი' : 'fields'}
                      {n.richText?.trim() ? (lang === 'ka' ? ' · შენიშვნა' : ' · Note') : ''}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onFocusNodeInCanvas(n.id)}
                          title={t.openInCanvas}
                          className="px-2 py-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded inline-flex items-center gap-1"
                        >
                          <Focus className="w-3.5 h-3.5" />
                          {t.openInCanvas}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNode(n.id)}
                          title={lang === 'ka' ? 'წაშლა' : 'Delete'}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t.colSource}</th>
                  <th className="py-3 px-4">{t.colRelation}</th>
                  <th className="py-3 px-4">{t.colTarget}</th>
                  <th className="py-3 px-4">{t.colStyle}</th>
                  <th className="py-3 px-4 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredEdges.map((e) => {
                  const s = project.nodes.find((n) => n.id === e.source);
                  const d = project.nodes.find((n) => n.id === e.target);
                  return (
                    <tr key={e.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                        {s?.label || e.source}
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={e.relation}
                          onChange={(ev) => onUpdateEdge(e.id, { relation: ev.target.value })}
                          className="bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-950 rounded px-2 py-1 font-mono text-slate-800 dark:text-slate-200 w-44"
                        />
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                        {d?.label || e.target}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">
                        {e.direction} · {e.style} · {e.curve}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteEdge(e.id)}
                          title={lang === 'ka' ? 'წაშლა' : 'Delete'}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

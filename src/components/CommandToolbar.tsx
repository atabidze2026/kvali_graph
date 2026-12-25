import { useState, type ChangeEvent } from 'react';
import {
  FileText,
  Sparkles,
  ShieldCheck,
  Download,
  Upload,
  Trash2,
  FolderOpen,
  Undo2,
  Redo2,
} from 'lucide-react';
import type { GraphProject, Language } from '../types/graph';
import { TRANSLATIONS } from '../utils/i18n';
import { exportGraphJson } from '../utils/graphExport';

interface CommandToolbarProps {
  lang: Language;
  project: GraphProject;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onRenameCase: (title: string) => void;
  onOpenPasteText: () => void;
  onOpenIntelReport: () => void;
  onOpenOpsec: () => void;
  onImportProject: (proj: GraphProject) => void;
  onClearGraph: () => void;
}

export function CommandToolbar({
  lang,
  project,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onRenameCase,
  onOpenPasteText,
  onOpenIntelReport,
  onOpenOpsec,
  onImportProject,
  onClearGraph,
}: CommandToolbarProps) {
  const t = TRANSLATIONS[lang].commandBar;
  const tBar = TRANSLATIONS[lang].toolbar;
  const [confirmClear, setConfirmClear] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  function handleJsonImport(e: ChangeEvent<HTMLInputElement>) {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as GraphProject;
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          throw new Error('Invalid JSON case structure.');
        }
        onImportProject({
          ...parsed,
          id: `case-${Date.now()}`,
          title: parsed.title || t.importedTitle,
          description: parsed.description || '',
          briefText: parsed.briefText || '',
          updatedAt: new Date().toISOString(),
        });
      } catch {
        setImportError(t.importError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-[#334155] px-4 py-2 flex flex-wrap items-center justify-between gap-2.5">
      {/* Editable Case Name + Global Undo/Redo */}
      <div className="flex items-center gap-2 min-w-0 flex-1 max-w-lg">
        <FolderOpen className="w-4 h-4 text-blue-500 shrink-0" />
        <input
          type="text"
          value={project.title}
          onChange={(e) => onRenameCase(e.target.value)}
          placeholder={t.casePlaceholder}
          aria-label={t.casePlaceholder}
          className="w-full h-8 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title={`${tBar.undo} (Ctrl+Z)`}
            aria-label={`${tBar.undo} (Ctrl+Z)`}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 inline-flex items-center justify-center transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title={`${tBar.redo} (Ctrl+Y)`}
            aria-label={`${tBar.redo} (Ctrl+Y)`}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 inline-flex items-center justify-center transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Investigation Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenPasteText}
          title={lang === 'ka' ? 'ტექსტიდან ან სკრინშოტიდან ობიექტების ამოღება' : 'Extract entities from text, image, or PDF'}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-cyan-500/40 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {t.pasteText}
        </button>

        <button
          type="button"
          onClick={onOpenIntelReport}
          title={lang === 'ka' ? 'საქმის AI ანალიტიკური ანგარიშის გენერაცია' : 'Generate AI Intelligence Report'}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-violet-500/40 bg-violet-50 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/50 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <FileText className="w-3.5 h-3.5" />
          {t.generateReport}
        </button>

        <button
          type="button"
          onClick={onOpenOpsec}
          title={lang === 'ka' ? 'ანალიტიკოსის OPSEC უსაფრთხოების ჩეკლისტი' : 'Analyst OPSEC Checklist'}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          {t.opsecChecklist}
        </button>

        <div className="h-5 w-px bg-slate-200 dark:bg-[#334155] mx-0.5 hidden sm:block" />

        <button
          type="button"
          onClick={() => exportGraphJson(project)}
          title={t.exportJson}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          {t.exportJson}
        </button>

        <label
          title={t.importJson}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          {t.importJson}
          <input type="file" accept=".json,application/json" onChange={handleJsonImport} className="hidden" />
        </label>

        {!confirmClear ? (
          <button
            type="button"
            disabled={project.nodes.length === 0}
            onClick={() => setConfirmClear(true)}
            title={t.clearGraph}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.clearGraph}
          </button>
        ) : (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onClearGraph();
                setConfirmClear(false);
              }}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap"
            >
              {t.confirmClear}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#334155] text-slate-500 dark:text-slate-300"
            >
              {t.cancel}
            </button>
          </div>
        )}
      </div>

      {importError && (
        <span className="text-xs text-rose-500 font-medium">{importError}</span>
      )}
    </div>
  );
}

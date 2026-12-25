import { useState, type ChangeEvent } from 'react';
import {
  Download,
  Upload,
  FileImage,
  FileCode2,
  FileJson,
  FileText,
  FileSpreadsheet,
} from 'lucide-react';
import type { GraphProject, Language } from '../types/graph';
import { TRANSLATIONS } from '../utils/i18n';
import {
  exportCombinedGraphCsv,
  exportConnectionsCsv,
  exportEntitiesCsv,
  exportGraphJson,
  exportProjectGraphml,
  exportProjectMarkdown,
  exportProjectPng,
  exportProjectSvg,
} from '../utils/graphExport';

interface GraphExportViewProps {
  lang: Language;
  darkMode: boolean;
  project: GraphProject;
  onImportProject: (proj: GraphProject) => void;
}

export function GraphExportView({
  lang,
  darkMode,
  project,
  onImportProject,
}: GraphExportViewProps) {
  const t = TRANSLATIONS[lang].exportCenter;
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  function handleJsonImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          throw new Error('Invalid graph payload');
        }
        const imported: GraphProject = {
          id: `proj-${Date.now()}`,
          title:
            typeof parsed.title === 'string' && parsed.title.trim()
              ? parsed.title
              : file.name.replace(/\.json$/i, ''),
          description: typeof parsed.description === 'string' ? parsed.description : '',
          briefText: typeof parsed.briefText === 'string' ? parsed.briefText : '',
          updatedAt: new Date().toISOString(),
          nodes: parsed.nodes,
          edges: parsed.edges,
        };
        onImportProject(imported);
        setImportStatus({ ok: true, msg: t.importSuccess });
      } catch {
        setImportStatus({ ok: false, msg: t.importError });
      }
    };
    reader.readAsText(file);
  }

  const cards = [
    {
      id: 'png',
      title: t.exportPng,
      desc: t.exportPngDesc,
      icon: FileImage,
      action: () => exportProjectPng(project, darkMode),
    },
    {
      id: 'svg',
      title: t.exportSvg,
      desc: t.exportSvgDesc,
      icon: FileCode2,
      action: () => exportProjectSvg(project, darkMode),
    },
    {
      id: 'json',
      title: t.exportJson,
      desc: t.exportJsonDesc,
      icon: FileJson,
      action: () => exportGraphJson(project),
    },
    {
      id: 'graphml',
      title: t.exportGraphml,
      desc: t.exportGraphmlDesc,
      icon: Download,
      action: () => exportProjectGraphml(project),
    },
    {
      id: 'md',
      title: t.exportMd,
      desc: t.exportMdDesc,
      icon: FileText,
      action: () => exportProjectMarkdown(project),
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
          {t.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* CSV Card (Entities, Connections, Combined) */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] hover:border-blue-400 dark:hover:border-blue-500 rounded-xl p-5 text-left flex flex-col justify-between gap-4 transition-colors">
          <div className="space-y-2">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.exportCsv}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.exportCsvDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportCombinedGraphCsv(project)}
              title={t.exportCsvAll}
              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportCsvAll}
            </button>
            <button
              type="button"
              onClick={() => exportEntitiesCsv(project)}
              title={t.exportCsvEntities}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] hover:border-blue-500 text-slate-700 dark:text-slate-200 text-xs font-medium"
            >
              {t.exportCsvEntities}
            </button>
            <button
              type="button"
              onClick={() => exportConnectionsCsv(project)}
              title={t.exportCsvConnections}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] hover:border-blue-500 text-slate-700 dark:text-slate-200 text-xs font-medium"
            >
              {t.exportCsvConnections}
            </button>
          </div>
        </div>

        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.action}
              className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] hover:border-blue-400 dark:hover:border-blue-500 rounded-xl p-5 text-left flex flex-col justify-between gap-4 transition-colors group"
            >
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 group-hover:text-blue-600">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {card.title}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400 inline-flex items-center gap-1">
                <Download className="w-3.5 h-3.5" />
                {lang === 'ka' ? 'ექსპორტი' : 'Export'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Import Section */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">{t.importTitle}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.importDesc}</p>
          {importStatus && (
            <p
              className={`text-xs font-medium pt-1 ${
                importStatus.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {importStatus.msg}
            </p>
          )}
        </div>
        <label className="px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium rounded-lg hover:opacity-90 cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0">
          <Upload className="w-4 h-4" />
          {t.importBtn}
          <input type="file" accept=".json,application/json" onChange={handleJsonImport} className="hidden" />
        </label>
      </div>
    </div>
  );
}

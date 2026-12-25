import { useState, useEffect } from 'react';
import { X, Copy, Check, Download, FileText, AlertTriangle, RefreshCw } from 'lucide-react';
import type { GraphProject, Language } from '../../types/graph';
import { apiGenerateIntelReport, OsintApiError } from '../../services/osintApi';
import { buildOfflineReportSummary } from '../../utils/osintDorks';
import { RichTextPreview } from '../RichTextEditor';

interface IntelReportModalProps {
  lang: Language;
  project: GraphProject;
  onClose: () => void;
}

export function IntelReportModal({ lang, project, onClose }: IntelReportModalProps) {
  const [loading, setLoading] = useState(false);
  const [markdown, setMarkdown] = useState('');
  const [sourceMode, setSourceMode] = useState<'live' | 'offline' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function runGeneration() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiGenerateIntelReport(project);
      setMarkdown(res.markdown);
      setSourceMode('live');
    } catch (err) {
      const msg =
        err instanceof OsintApiError
          ? err.message
          : lang === 'ka'
          ? 'AI ანგარიშის გენერაცია ვერ მოხერხდა.'
          : 'Failed to generate AI intelligence report.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (project.nodes.length > 0) {
      runGeneration();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleOfflineSummary() {
    setMarkdown(buildOfflineReportSummary(project, lang));
    setSourceMode('offline');
  }

  function handleCopy() {
    if (!markdown) return;
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadMd() {
    if (!markdown) return;
    const slug = (project.title || 'osintel-report')
      .toLowerCase()
      .replace(/[^a-z0-9\u10A0-\u10FF]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'osintel-report'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {lang === 'ka' ? 'ანალიტიკური OSINT ანგარიში' : 'AI Intelligence Report'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                {project.title} · {project.nodes.length} {lang === 'ka' ? 'კვანძი' : 'nodes'} · {project.edges.length}{' '}
                {lang === 'ka' ? 'კავშირი' : 'edges'}
                {sourceMode === 'live' && (lang === 'ka' ? ' · ცოცხალი Gemini AI' : ' · Live Gemini AI')}
                {sourceMode === 'offline' && (lang === 'ka' ? ' · ოფლაინ შეჯამება' : ' · Offline Structural Summary')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={lang === 'ka' ? 'დახურვა' : 'Close'}
            className="p-1 text-slate-400 hover:text-slate-200 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {project.nodes.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-[#334155] rounded-lg">
              {lang === 'ka'
                ? 'ანგარიშის შესაქმნელად გრაფში დაამატეთ მინიმუმ ერთი ელემენტი.'
                : 'Add at least one entity node to the investigation graph before generating a report.'}
            </div>
          )}

          {loading && (
            <div className="space-y-3 py-6">
              <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-3 w-5/6 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse mt-4" />
              <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            </div>
          )}

          {errorMsg && !loading && (
            <div className="p-3.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="font-semibold">
                    {lang === 'ka' ? 'ცოცხალი AI ანგარიში მიუწვდომელია' : 'Live AI Report Unavailable'}
                  </div>
                  <p className="mt-0.5">{errorMsg}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOfflineSummary}
                className="px-3 py-1.5 text-[11px] font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md"
              >
                {lang === 'ka'
                  ? 'ოფლაინ სტრუქტურული ანგარიშის გენერაცია'
                  : 'Generate Offline Structural Markdown Summary'}
              </button>
            </div>
          )}

          {markdown && !loading && (
            <div className="p-5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120]">
              <RichTextPreview content={markdown} />
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#334155] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={loading || project.nodes.length === 0}
            onClick={runGeneration}
            className="px-3 py-2 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {lang === 'ka' ? 'ხელახლა გენერაცია' : 'Regenerate'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!markdown}
              onClick={handleCopy}
              className="px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {lang === 'ka' ? (copied ? 'დაკოპირდა' : 'Markdown კოპირება') : copied ? 'Copied' : 'Copy Markdown'}
            </button>
            <button
              type="button"
              disabled={!markdown}
              onClick={handleDownloadMd}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'ka' ? '.md ჩამოტვირთვა' : 'Download .md'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

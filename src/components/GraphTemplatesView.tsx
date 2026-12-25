import { ArrowRight } from 'lucide-react';
import type { Language } from '../types/graph';
import { GRAPH_TEMPLATES, type GraphTemplate } from '../utils/templates';
import { TRANSLATIONS } from '../utils/i18n';

interface GraphTemplatesViewProps {
  lang: Language;
  onApplyTemplate: (template: GraphTemplate) => void;
}

export function GraphTemplatesView({ lang, onApplyTemplate }: GraphTemplatesViewProps) {
  const t = TRANSLATIONS[lang].templates;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
          {t.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {GRAPH_TEMPLATES.map((tpl) => {
          const built = tpl.build();
          return (
            <div
              key={tpl.id}
              className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {built.nodes.length} {t.nodesLabel} · {built.edges.length} {t.edgesLabel}
                </div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {lang === 'ka' ? tpl.titleKa : tpl.titleEn}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lang === 'ka' ? tpl.descKa : tpl.descEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="w-fit px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors"
              >
                {t.useTemplate}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

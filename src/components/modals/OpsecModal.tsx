import { useState, useEffect } from 'react';
import { X, ShieldCheck, RotateCcw } from 'lucide-react';
import type { Language } from '../../types/graph';

interface OpsecModalProps {
  lang: Language;
  onClose: () => void;
}

const STORAGE_OPSEC_KEY = 'osintel_opsec_checklist_v1';

interface OpsecRule {
  id: string;
  titleEn: string;
  descEn: string;
  titleKa: string;
  descKa: string;
}

const OPSEC_RULES: OpsecRule[] = [
  {
    id: 'vm-browser',
    titleEn: 'Use a dedicated research browser / isolated VM',
    descEn: 'Keep investigation traffic separated from daily personal sessions, cookies, and saved passwords.',
    titleKa: 'გამოიყენეთ იზოლირებული ბრაუზერი ან ვირტუალური მანქანა',
    descKa: 'გამოძიების სესია სრულად განაცალკევეთ პირადი ბრაუზერისგან და ავტორიზებული პროფილებისგან.',
  },
  {
    id: 'passive-only',
    titleEn: 'Stay strictly within passive OSINT boundaries',
    descEn: 'Query public archives, CT logs, and search indexes only. Never perform unauthorized scanning or intrusive access.',
    titleKa: 'დარჩით მკაცრად პასიური OSINT-ის ფარგლებში',
    descKa: 'გამოიყენეთ მხოლოდ ღია არქივები და საძიებო სისტემები; არ განახორციელოთ არაავტორიზებული სკანირება.',
  },
  {
    id: 'no-personal-accounts',
    titleEn: 'Do not view targets using personal accounts',
    descEn: 'Platforms like LinkedIn, Telegram, and X can notify targets or recommend your personal profile as a connection.',
    titleKa: 'არ შეამოწმოთ სამიზნე პირადი ანგარიშებით',
    descKa: 'სოციალურმა ქსელებმა შეიძლება სამიზნეს შეატყობინოს ვიზიტი ან შესთავაზოს თქვენი პროფილი.',
  },
  {
    id: 'preserve-evidence',
    titleEn: 'Verify source timestamps & preserve archived URLs',
    descEn: 'Save Wayback snapshots and note UTC acquisition times before public pages are edited or deleted.',
    titleKa: 'შეინახეთ წყაროს ბმულები და UTC დროის ნიშნული',
    descKa: 'დაარქივეთ გვერდები (Wayback Machine) და დააფიქსირეთ დრო, სანამ ინფორმაცია წაიშლება.',
  },
  {
    id: 'confidence-hygiene',
    titleEn: 'Tag uncorroborated single-source leads as Medium/Low',
    descEn: 'Never elevate an unverified handle or coincidence to High confidence without independent corroboration.',
    titleKa: 'მხოლოდ ერთ წყაროზე დაფუძნებული კავშირი მონიშნეთ Medium/Low დონით',
    descKa: 'დაუდასტურებელ დამთხვევას არ მიანიჭოთ High სანდოობა მეორადი წყაროთი გადამოწმებამდე.',
  },
];

export function OpsecModal({ lang, onClose }: OpsecModalProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_OPSEC_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_OPSEC_KEY, JSON.stringify(checked));
  }, [checked]);

  const completedCount = OPSEC_RULES.filter((r) => checked[r.id]).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'ka' ? 'OPSEC და ეთიკური კვლევის ჩეკლისტი' : 'Analyst OPSEC & Ethics Checklist'}
            </h3>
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

        <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>
              {lang === 'ka'
                ? 'გარე ბმულებზე გადასვლამდე გადაამოწმეთ უსაფრთხოების წესები:'
                : 'Review operational security safeguards before opening external dorks or URLs:'}
            </span>
            <span className="font-mono tabular-nums font-semibold text-emerald-500">
              {completedCount}/{OPSEC_RULES.length}
            </span>
          </div>

          <div className="space-y-2">
            {OPSEC_RULES.map((rule) => {
              const isChecked = Boolean(checked[rule.id]);
              return (
                <label
                  key={rule.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    isChecked
                      ? 'border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/25'
                      : 'border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] hover:border-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) =>
                      setChecked((prev) => ({ ...prev, [rule.id]: e.target.checked }))
                    }
                    className="mt-0.5 rounded border-slate-400 accent-emerald-600"
                  />
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {lang === 'ka' ? rule.titleKa : rule.titleEn}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {lang === 'ka' ? rule.descKa : rule.descEn}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#334155] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setChecked({})}
            className="px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-200 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'ka' ? 'გასუფთავება' : 'Reset'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            {lang === 'ka' ? 'მზადაა' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}

import { ArrowRight } from 'lucide-react';
import type { Language } from '../../types/graph';
import { BrandLogo } from '../BrandLogo';
import { NetworkBackdrop } from './NetworkBackdrop';

interface LandingPageProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onEnterPlatform: () => void;
}

export function LandingPage({ lang, onChangeLang, onEnterPlatform }: LandingPageProps) {
  const ka = lang === 'ka';

  return (
    <div className="relative min-h-screen bg-[#0B1120] text-slate-100 flex flex-col justify-between overflow-hidden">
      <NetworkBackdrop />

      {/* Minimal Header */}
      <header className="relative z-10 w-full max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <BrandLogo size="md" className="[&_span]:text-white" />

        <div className="flex items-center gap-5 shrink-0">
          <div className="flex items-center gap-1 p-0.5 bg-slate-900/80 border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeLang('ka')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                lang === 'ka'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              KA
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onEnterPlatform}
            className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {ka ? 'შესვლა' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Single Dominant Centered Hero */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-2xl w-full text-center space-y-8">
          <div className="flex justify-center">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 backdrop-blur-xs">
              <BrandLogo size="lg" />
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="sr-only">Kvali...Graph</h1>
            <p className="text-lg sm:text-xl text-slate-300 leading-relaxed max-w-xl mx-auto text-balance">
              {ka
                ? 'AI-ით გაძლიერებული OSINT კავშირების ანალიზისა და ვიზუალური გამოძიების სამუშაო გარემო კიბერუსაფრთხოების ანალიტიკოსებისა და მკვლევარებისთვის.'
                : 'AI-powered OSINT link analysis and visual investigation workspace for cybersecurity analysts and researchers.'}
            </p>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={onEnterPlatform}
              className="group h-12 px-8 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#0B1120] text-sm font-semibold inline-flex items-center gap-2.5 transition-all duration-150 shadow-lg shadow-cyan-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120] whitespace-nowrap"
            >
              <span>{ka ? 'პლატფორმაზე შესვლა' : 'Enter Platform'}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 w-full max-w-[1280px] mx-auto px-6 py-6 text-center">
        <p className="text-xs font-mono tracking-wide text-slate-500">
          {ka
            ? 'პასიური OSINT • მკაცრი OPSEC • ლოკალურად დაცული გარემო'
            : 'Passive OSINT • Strict OPSEC • Local-First Workspace'}
        </p>
      </footer>
    </div>
  );
}

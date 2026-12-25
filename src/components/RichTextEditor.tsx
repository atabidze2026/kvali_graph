import { useRef, useState, type ReactNode } from 'react';
import {
  Bold,
  Italic,
  Heading2,
  List,
  CheckSquare,
  Code,
  Eye,
  Edit3,
} from 'lucide-react';

import type { Language } from '../types/graph';

interface RichTextEditorProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  compact?: boolean;
  lang?: Language;
}

function renderInlineFormatted(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-900 dark:text-white">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-slate-800 dark:text-slate-200"
        >
          {raw.slice(1, -1)}
        </code>
      );
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

export function RichTextPreview({
  content,
  onToggleCheckbox,
  compact = false,
}: {
  content: string;
  onToggleCheckbox?: (lineIndex: number) => void;
  compact?: boolean;
}) {
  if (!content.trim()) {
    return null;
  }

  const lines = content.split('\n');
  return (
    <div className={`space-y-1 ${compact ? 'text-[11px] leading-snug' : 'text-xs leading-relaxed'} text-slate-700 dark:text-slate-300`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('## ')) {
          return (
            <div key={idx} className="font-semibold text-slate-900 dark:text-white text-xs pt-0.5">
              {renderInlineFormatted(trimmed.slice(3))}
            </div>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <div key={idx} className="font-bold text-slate-900 dark:text-white text-sm pt-0.5">
              {renderInlineFormatted(trimmed.slice(2))}
            </div>
          );
        }
        if (trimmed.startsWith('- [x] ') || trimmed.startsWith('- [ ] ')) {
          const checked = trimmed.startsWith('- [x] ');
          const body = trimmed.slice(6);
          return (
            <label
              key={idx}
              className="flex items-start gap-1.5 cursor-pointer select-none"
              onClick={(e) => {
                if (onToggleCheckbox) {
                  e.stopPropagation();
                  onToggleCheckbox(idx);
                }
              }}
            >
              <input
                type="checkbox"
                checked={checked}
                readOnly
                className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 pointer-events-none"
              />
              <span className={checked ? 'line-through text-slate-400' : ''}>
                {renderInlineFormatted(body)}
              </span>
            </label>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="text-slate-400 select-none">•</span>
              <span>{renderInlineFormatted(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatted(line)}</p>;
      })}
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  rows = 5,
  compact = false,
  lang = 'ka',
}: RichTextEditorProps) {
  const [previewMode, setPreviewMode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  function wrapSelection(prefix: string, suffix = '', fallback = 'ტექსტი') {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  function insertLinePrefix(prefix: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  function toggleChecklistLine(lineIdx: number) {
    const lines = value.split('\n');
    const target = lines[lineIdx];
    if (!target) return;
    if (target.trim().startsWith('- [x] ')) {
      lines[lineIdx] = target.replace('- [x] ', '- [ ] ');
    } else if (target.trim().startsWith('- [ ] ')) {
      lines[lineIdx] = target.replace('- [ ] ', '- [x] ');
    }
    onChange(lines.join('\n'));
  }

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-0.5 flex-wrap">
          <button
            type="button"
            disabled={previewMode}
            onClick={() => insertLinePrefix('## ')}
            title={lang === 'ka' ? 'სათაური' : 'Heading'}
            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={previewMode}
            onClick={() => wrapSelection('**', '**', lang === 'ka' ? 'მუქი' : 'bold')}
            title={lang === 'ka' ? 'მუქი ტექსტი' : 'Bold'}
            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={previewMode}
            onClick={() => wrapSelection('*', '*', lang === 'ka' ? 'დახრილი' : 'italic')}
            title={lang === 'ka' ? 'დახრილი ტექსტი' : 'Italic'}
            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={previewMode}
            onClick={() => insertLinePrefix('- ')}
            title={lang === 'ka' ? 'სია' : 'Bullet List'}
            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={previewMode}
            onClick={() => insertLinePrefix('- [ ] ')}
            title={lang === 'ka' ? 'ჩეკლისტი' : 'Checklist'}
            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <CheckSquare className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={previewMode}
            onClick={() => wrapSelection('`', '`', lang === 'ka' ? 'კოდი' : 'code')}
            title={lang === 'ka' ? 'კოდის ფრაგმენტი' : 'Inline Code'}
            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Code className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode((p) => !p)}
          title={lang === 'ka' ? 'ჩვენების რეჟიმის შეცვლა' : 'Toggle Preview'}
          className="px-2 py-1 rounded text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
        >
          {previewMode ? <Edit3 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          {lang === 'ka' ? (previewMode ? 'რედაქტირება' : 'ნახვა') : previewMode ? 'Edit' : 'Preview'}
        </button>
      </div>

      {previewMode ? (
        <div className="p-3 min-h-[96px] max-h-64 overflow-y-auto">
          {value.trim() ? (
            <RichTextPreview content={value} onToggleCheckbox={toggleChecklistLine} compact={compact} />
          ) : (
            <span className="text-xs text-slate-400">{placeholder}</span>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-2.5 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none resize-y leading-relaxed"
        />
      )}
    </div>
  );
}

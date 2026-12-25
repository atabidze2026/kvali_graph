import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  X,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Upload,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import type { Language } from '../../types/graph';
import { apiExtractEntities, OsintApiError, type ApiExtractResult } from '../../services/osintApi';
import { runOfflinePatternExtractor } from '../../utils/osintDorks';
import { COLOR_TOKENS, getEntityPreset } from '../../utils/iconCatalog';
import { formatConfidence } from '../../utils/i18n';

interface PasteTextModalProps {
  lang: Language;
  onClose: () => void;
  onMergeExtracted: (result: ApiExtractResult, source: 'ai' | 'offline') => void;
}

const SAMPLE_EN = `OSINT Briefing: On Oct 14, security researcher Elena Vance (@evance_ti) published findings linking Orion Logistics Corp (orion-cargo.net) to edge server 198.51.100.42. Registration records list admin contact ops@orion-cargo.net and phone +44 20 7946 0192 at Docklands Suite 4, London. A linked ETH settlement wallet 0x71C7656EC7ab88b098defB751B7401B5f6d8976F was referenced in an archived PDF invoice.`;

const SAMPLE_KA = `გამოძიების ჩანაწერი: 2026 წლის ნოემბერში კომპანია "ბლექსი ლოჯისტიქს" (blacksea-cargo.ge) დაკავშირებული აღმოჩნდა დირექტორ დავით კაპანაძესთან (@dkapanadze_dev). საკონტაქტო ელფოსტა info@blacksea-cargo.ge და ტელეფონი +995 599 112233 მითითებულია ბათუმის ტერმინალის მისამართზე, ხოლო დომენის სერვერი იძებნება IP მისამართზე 185.199.108.153.`;

const ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

interface UploadedMedia {
  name: string;
  size: number;
  mimeType: string;
  base64: string;
  previewDataUrl?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PasteTextModal({ lang, onClose, onMergeExtracted }: PasteTextModalProps) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState<UploadedMedia | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<'live' | 'offline' | null>(null);
  const [preview, setPreview] = useState<ApiExtractResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function loadUploadedFile(file: File) {
    setMediaError(null);
    if (!ALLOWED_TYPES.has(file.type)) {
      setMediaError(
        lang === 'ka'
          ? 'მხარდაჭერილი ფორმატებია: PNG, JPG, WebP, GIF ან PDF.'
          : 'Supported formats: PNG, JPEG, WebP, GIF, or PDF.'
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setMediaError(
        lang === 'ka'
          ? 'ფაილის ზომა არ უნდა აღემატებოდეს 5 MB-ს.'
          : 'File size must not exceed 5 MB.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      const base64 = dataUrl.slice(commaIdx + 1);
      setMedia({
        name: file.name,
        size: file.size,
        mimeType: file.type,
        base64,
        previewDataUrl: file.type.startsWith('image/') ? dataUrl : undefined,
      });
      setPreview(null);
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) loadUploadedFile(file);
    e.target.value = '';
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadUploadedFile(file);
  }

  async function handleExtract() {
    if (!text.trim() && !media) return;
    setLoading(true);
    setErrorMsg(null);
    setPreview(null);
    try {
      const data = await apiExtractEntities({
        text: text.trim() || undefined,
        mediaData: media?.base64,
        mediaMimeType: media?.mimeType,
      });
      // Enforce AI-generated nodes as Confidence: Low & Status: Unverified
      const flagged: ApiExtractResult = {
        entities: data.entities.map((ent) => ({
          ...ent,
          confidence: 'Low',
          verificationStatus: 'Unverified',
        })),
        relationships: data.relationships,
      };
      setPreview(flagged);
      setModeLabel('live');
    } catch (err) {
      const msg =
        err instanceof OsintApiError
          ? err.message
          : lang === 'ka'
          ? 'Gemini AI ამოღების სერვისი მიუწვდომელია.'
          : 'Unable to reach Gemini API extraction service.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }

  function handleOfflineFallback() {
    if (!text.trim()) return;
    const offline = runOfflinePatternExtractor(text.trim());
    setPreview(offline);
    setModeLabel('offline');
  }

  const canRun = Boolean(text.trim() || media);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'ka'
                ? 'ელემენტების ამოღება (ტექსტი / სურათი / PDF)'
                : 'Extract Entities (Text, Screenshot & Document Vision)'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'ka'
                ? 'ჩასვით ტექსტი ან ატვირთეთ სკრინშოტი / PDF დოკუმენტი — Gemini Vision ამოიღებს ელემენტებს.'
                : 'Paste raw text or upload a screenshot/PDF document to extract entities using Gemini Vision.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={lang === 'ka' ? 'დახურვა' : 'Close'}
            className="p-1 text-slate-400 hover:text-slate-200 rounded-md shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Screenshot / Document Upload Dropzone */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {lang === 'ka'
                  ? 'სკრინშოტის ან დოკუმენტის ატვირთვა (Gemini Vision)'
                  : 'Upload Screenshot or Document (Gemini Vision)'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">PNG · JPG · WebP · PDF · ≤5 MB</span>
            </div>

            {media ? (
              <div className="p-3 rounded-lg border border-blue-500/40 bg-blue-50/50 dark:bg-[#0B1120] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {media.previewDataUrl ? (
                    <img
                      src={media.previewDataUrl}
                      alt={media.name}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-[#334155] shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6 text-rose-500" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {media.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {media.mimeType} · {formatBytes(media.size)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMedia(null)}
                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:border-rose-400 rounded-lg shrink-0 inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  {lang === 'ka' ? 'წაშლა' : 'Remove'}
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`p-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left ${
                  dragOver
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                    : 'border-slate-300 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] hover:border-blue-400'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {lang === 'ka'
                      ? 'ჩააგდეთ ფაილი აქ ან დააწკაპუნეთ ასარჩევად'
                      : 'Drop a screenshot/PDF here, or click to browse'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3 h-3" />
                    {lang === 'ka'
                      ? 'ამოიცნობს ელფოსტებს, დომენებს, IP-ებს, სახელებს და დოკუმენტის კავშირებს'
                      : 'Extracts emails, domains, IPs, names, and links via Gemini Vision OCR'}
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}

            {mediaError && (
              <p className="text-[11px] text-rose-500 font-medium">{mediaError}</p>
            )}
          </div>

          {/* Sample Text Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-[#334155]">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'ka' ? 'სწრაფი ნიმუში:' : 'Load sample:'}
            </span>
            <button
              type="button"
              onClick={() => setText(SAMPLE_EN)}
              className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-[#334155] rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              {lang === 'ka' ? 'ინგლისური ნიმუში' : 'English OSINT Dump'}
            </button>
            <button
              type="button"
              onClick={() => setText(SAMPLE_KA)}
              className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-[#334155] rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              ქართული ნიმუში
            </button>
          </div>

          <textarea
            rows={media ? 3 : 5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              media
                ? lang === 'ka'
                  ? 'არასავალდებულო: დაამატეთ კონტექსტი ატვირთული ფაილისთვის...'
                  : 'Optional: add extra context notes for the uploaded image/document...'
                : lang === 'ka'
                ? 'ჩასვით ნედლი ტექსტი აქ...'
                : 'Paste unstructured OSINT text, WHOIS excerpts, incident reports, or notes here...'
            }
            className="w-full p-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/60 rounded-lg px-3 py-2 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ka'
                ? 'AI-ით ამოღებული ყველა კვანძი ავტომატურად მოინიშნება: სანდოობა „დაბალი“ · სტატუსი „დაუმოწმებელი“.'
                : 'All AI-extracted entities are automatically flagged Confidence: Low and Status: Unverified until manually reviewed.'}
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="font-semibold">
                    {lang === 'ka' ? 'ცოცხალი Gemini API მიუწვდომელია' : 'Live Gemini API unavailable'}
                  </div>
                  <p className="mt-0.5">{errorMsg}</p>
                </div>
              </div>
              {text.trim() && (
                <button
                  type="button"
                  onClick={handleOfflineFallback}
                  className="px-3 py-1.5 text-[11px] font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md"
                >
                  {lang === 'ka'
                    ? 'ოფლაინ ამომღების გაშვება (ელფოსტა, IP, დომენი, @სახელი)'
                    : 'Run Offline Regex Extractor (Emails, IPs, Domains, Handles)'}
                </button>
              )}
            </div>
          )}

          {preview && (
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] space-y-3">
              <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  {lang === 'ka'
                    ? `${preview.entities.length} ელემენტი · ${preview.relationships.length} კავშირი ამოღებულია`
                    : `${preview.entities.length} entities · ${preview.relationships.length} relationships extracted`}
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'ka'
                    ? modeLabel === 'live'
                      ? media
                        ? 'წყარო: Gemini Vision'
                        : 'წყარო: ცოცხალი Gemini AI'
                      : 'წყარო: ოფლაინ ანალიზატორი'
                    : modeLabel === 'live'
                    ? media
                      ? 'Source: Gemini Vision'
                      : 'Source: Live Gemini AI'
                    : 'Source: Offline Pattern Extractor'}
                </span>
              </div>

              {preview.entities.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {lang === 'ka'
                    ? 'ამ წყაროში მკაფიო ობიექტები ვერ მოიძებნა.'
                    : 'No distinct entities detected in this source.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {preview.entities.map((ent) => {
                    const preset = getEntityPreset(ent.type);
                    const tok = COLOR_TOKENS[preset.color];
                    return (
                      <div
                        key={ent.id}
                        className="p-2 rounded-md border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-white truncate">{ent.label}</div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                            <span className={tok.iconText}>
                              {(lang === 'ka' ? preset.labelKa : preset.labelEn).split('/')[0].trim()}
                            </span>
                            {' · '}
                            <span className="text-rose-500">{formatConfidence('Low', lang)}</span>
                            {' · '}
                            <span className="text-amber-500">
                              {lang === 'ka' ? 'დაუმოწმებელი' : 'Unverified'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#334155] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {lang === 'ka' ? 'დახურვა' : 'Cancel'}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || !canRun}
              onClick={handleExtract}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loading
                ? lang === 'ka'
                  ? 'მუშავდება...'
                  : 'Extracting...'
                : media
                ? lang === 'ka'
                  ? 'Vision ამოღება'
                  : 'Extract with Vision'
                : lang === 'ka'
                ? 'AI ამოღება'
                : 'Extract with AI'}
            </button>
            {preview && preview.entities.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onMergeExtracted(preview, modeLabel === 'offline' ? 'offline' : 'ai');
                  onClose();
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
              >
                {lang === 'ka' ? 'გრაფში დამატება' : 'Merge into Canvas'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

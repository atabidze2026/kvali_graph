import { useState, type FormEvent } from 'react';
import { X, Plus } from 'lucide-react';
import type { ConfidenceLevel, EntityType, GraphNode, IconId, Language } from '../../types/graph';
import {
  COLOR_TOKENS,
  GraphIcon,
  OSINT_ENTITY_TYPES,
  getEntityPreset,
  getIconsForEntityType,
} from '../../utils/iconCatalog';
import { formatConfidence } from '../../utils/i18n';

interface AddEntityModalProps {
  lang: Language;
  existingNodes: GraphNode[];
  initialConnectToNodeId?: string;
  onClose: () => void;
  onAdd: (opts: {
    entityType: EntityType;
    icon: IconId;
    label: string;
    subtitle: string;
    confidence: ConfidenceLevel;
    timestamp?: string;
    url: string;
    notes: string;
    connectToNodeId?: string;
    relationLabel?: string;
  }) => void;
}

export function AddEntityModal({
  lang,
  existingNodes,
  initialConnectToNodeId = '',
  onClose,
  onAdd,
}: AddEntityModalProps) {
  const [entityType, setEntityType] = useState<EntityType>('person');
  const [selectedIcon, setSelectedIcon] = useState<IconId>('userround');
  const [label, setLabel] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel>('Medium');
  const [eventDate, setEventDate] = useState<string>(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
      d.getMinutes()
    )}`;
  });
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [connectToNodeId, setConnectToNodeId] = useState(initialConnectToNodeId);
  const [relationLabel, setRelationLabel] = useState(
    lang === 'ka' ? 'დაკავშირებულია' : 'associated_with'
  );

  const preset = getEntityPreset(entityType);
  const subIcons = getIconsForEntityType(entityType);

  function handleSelectEntityType(nextType: EntityType) {
    setEntityType(nextType);
    setSelectedIcon(getEntityPreset(nextType).icon);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!label.trim()) return;
    const parsedMs = eventDate ? Date.parse(eventDate) : NaN;
    onAdd({
      entityType,
      icon: selectedIcon,
      label: label.trim(),
      subtitle: subtitle.trim(),
      confidence,
      timestamp: !Number.isNaN(parsedMs) ? new Date(parsedMs).toISOString() : undefined,
      url: url.trim(),
      notes: notes.trim(),
      connectToNodeId: connectToNodeId || undefined,
      relationLabel: relationLabel.trim() || (lang === 'ka' ? 'დაკავშირებულია' : 'associated_with'),
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {lang === 'ka' ? 'ახალი OSINT ელემენტის დამატება' : 'Add OSINT Entity'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            title={lang === 'ka' ? 'დახურვა' : 'Close'}
            className="p-1 text-slate-400 hover:text-slate-200 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Entity Type Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              {lang === 'ka' ? 'ელემენტის ტიპი' : 'Entity Type'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {OSINT_ENTITY_TYPES.map((item) => {
                const tok = COLOR_TOKENS[item.color];
                const active = entityType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleSelectEntityType(item.type)}
                    className={`p-2 rounded-lg border text-left flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <GraphIcon id={item.icon} className={`w-3.5 h-3.5 shrink-0 ${tok.iconText}`} />
                    <span className="text-[11px] font-medium truncate">
                      {lang === 'ka' ? item.labelKa.split('/')[0].trim() : item.labelEn.split('/')[0].trim()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Sub-Icon Selector for Chosen Entity Type */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'ka' ? 'კონკრეტული ხატულა (არჩევა)' : 'Specific Icon'}
              </label>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {subIcons.length}
              </span>
            </div>
            <div className="p-2 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0B1120] grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-36 overflow-y-auto">
              {subIcons.map((sub) => {
                const tok = COLOR_TOKENS[preset.color];
                const subLabel = lang === 'ka' ? sub.labelKa : sub.labelEn;
                const active = selectedIcon === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedIcon(sub.id)}
                    title={subLabel}
                    className={`flex flex-col items-center justify-center gap-1 p-1.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 ring-1 ring-blue-500/40'
                        : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600 bg-white/70 dark:bg-[#1E293B]/70'
                    }`}
                  >
                    <span
                      style={{ borderColor: tok.hex }}
                      className={`w-7 h-7 rounded-full ${tok.softBg} border flex items-center justify-center`}
                    >
                      <GraphIcon id={sub.id} className={`w-3.5 h-3.5 ${tok.iconText}`} />
                    </span>
                    <span className="w-full text-center text-[9px] leading-tight text-slate-600 dark:text-slate-300 truncate">
                      {subLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'ka' ? 'სახელწოდება / მნიშვნელობა *' : 'Label / Indicator *'}
              </label>
              <input
                autoFocus
                required
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={lang === 'ka' ? preset.placeholderKa : preset.placeholderEn}
                className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'ka' ? 'როლი / ქვესათაური' : 'Subtitle / Role'}
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder={lang === 'ka' ? 'მაგ: დირექტორი, CDN Host' : 'e.g. Director, Edge Server'}
                className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'ka' ? 'სანდოობის დონე' : 'Confidence Level'}
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] rounded-lg border border-slate-200 dark:border-[#334155]">
                {(['High', 'Medium', 'Low'] as ConfidenceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setConfidence(lvl)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      confidence === lvl
                        ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {formatConfidence(lvl, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'ka' ? 'წყაროს ბმული (URL)' : 'Source URL'}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'ka' ? 'თარიღი და დრო (დროის ხაზისთვის)' : 'Event Date & Time (for Timeline)'}
              </label>
              {eventDate && (
                <button
                  type="button"
                  onClick={() => setEventDate('')}
                  className="text-[11px] text-slate-400 hover:text-rose-400"
                >
                  {lang === 'ka' ? 'გასუფთავება' : 'Clear'}
                </button>
              )}
            </div>
            <input
              type="datetime-local"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {existingNodes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'ka' ? 'დაკავშირება არსებულ კვანძთან (არასავალდებულო)' : 'Link to Existing Node (Optional)'}
                </label>
                <select
                  value={connectToNodeId}
                  onChange={(e) => setConnectToNodeId(e.target.value)}
                  className="w-full h-9 px-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-white"
                >
                  <option value="">{lang === 'ka' ? '— არ დაკავშირდეს —' : '— Standalone Node —'}</option>
                  {existingNodes
                    .filter((n) => n.shape !== 'group' || n.id === initialConnectToNodeId)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                </select>
              </div>
              {connectToNodeId && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'ka' ? 'კავშირის დასახელება' : 'Relationship Label'}
                  </label>
                  <input
                    type="text"
                    value={relationLabel}
                    onChange={(e) => setRelationLabel(e.target.value)}
                    placeholder={lang === 'ka' ? 'მაგ: ფლობს, მუშაობს, ელფოსტა...' : 'owns, works_at, linked_email...'}
                    className="w-full h-9 px-3 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {lang === 'ka' ? 'ანალიტიკოსის შენიშვნა' : 'Analyst Notes'}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={lang === 'ka' ? 'წყაროს კონტექსტი, დამატებითი დეტალები...' : 'Source context, verification evidence...'}
              className="w-full p-2.5 bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-white resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-[#334155]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {lang === 'ka' ? 'გაუქმება' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'ka' ? 'დამატება გრაფში' : 'Add to Graph'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

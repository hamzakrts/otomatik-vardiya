import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  Printer,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { getCalendarBounds } from '../utils/calendar';
import {
  buildBlankCells,
  cellText,
  dayInfo,
  formatQuickDate,
  formatSigned,
  generateQuickList,
  lastDayNightNames,
  nightBeforeFromHistory,
  rememberQuickList,
  listDates,
  parseNames,
  QUICK_CODE_COLOR,
  QUICK_CODE_LABEL,
  QUICK_DAILY_HOURS,
  QUICK_LIST_DRAFT_KEY,
  QuickCell,
  QuickCode,
  quickListToCsvBlob,
  quickListToPrintableHtml,
  quickListToTsv,
  QuickListResult,
  QuickManualMap,
  QuickSettings,
  refreshQuickResult,
  shiftHours,
  shiftLegend,
  validateQuickSettings,
  weekdayShort,
} from '../utils/quickList';
import {
  formatPeriodRange,
  isSchedulePeriod,
  isWeekly,
  nextPeriodStart,
  PERIOD_OPTIONS,
  PERIOD_QUESTION,
  periodFromStart,
  SchedulePeriod,
} from '../utils/periods';

interface QuickListPageProps {
  /** Shown as a back link on the public site */
  onBack?: () => void;
  /** Called only when the user presses "Bu listeyi ekibe aktar" */
  onExportToTeam: (result: QuickListResult) => void;
  /** Explains what the export button does in this context */
  exportHint: string;
}

interface Draft {
  namesRaw: string;
  period: SchedulePeriod;
  startDate: string;
  endDate: string;
  /** Worked the night before the first day → nöbet izni on day 1 */
  prevNight: string[];
  /** prevNight was filled from a list made earlier on this device */
  prevNightFromHistory: boolean;
  dayStart: string;
  dayEnd: string;
  nightStart: string;
  nightEnd: string;
  hasMid: boolean;
  midStart: string;
  midEnd: string;
  title: string;
  manual: QuickManualMap;
  matrixShown: boolean;
  result: QuickListResult | null;
}

function currentMonthRange(): { start: string; end: string } {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  const mm = String(m + 1).padStart(2, '0');
  return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(new Date(y, m + 1, 0).getDate()).padStart(2, '0')}` };
}

function defaultDraft(): Draft {
  const r = currentMonthRange();
  return {
    namesRaw: '',
    period: 'month',
    startDate: r.start,
    endDate: r.end,
    prevNight: [],
    prevNightFromHistory: false,
    dayStart: '08:00',
    dayEnd: '16:00',
    nightStart: '16:00',
    nightEnd: '08:00',
    hasMid: false,
    midStart: '10:00',
    midEnd: '18:00',
    title: 'Vardiya Listesi',
    manual: {},
    matrixShown: false,
    result: null,
  };
}

function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(QUICK_LIST_DRAFT_KEY);
    if (raw) {
      const parsed = { ...defaultDraft(), ...(JSON.parse(raw) as Partial<Draft>) };
      if (parsed.result && !parsed.result.settings) parsed.result = null;
      if (!isSchedulePeriod(parsed.period)) parsed.period = 'month';
      if (!Array.isArray(parsed.prevNight)) parsed.prevNight = [];
      const fixed = periodFromStart(parsed.period, parsed.startDate || currentMonthRange().start);
      parsed.startDate = fixed.start;
      parsed.endDate = fixed.end;
      return parsed;
    }
  } catch {
    // ignore broken drafts
  }
  return defaultDraft();
}

const fmtDate = (d: string) => d.split('-').reverse().join('.');
const addDay = (d: string, delta: number) => {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(y, m - 1, day + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const EDIT_OPTIONS: { code: QuickCode; label: string; hint: string }[] = [
  { code: 'Yİ', label: 'İzin', hint: 'Çalışmaz, o günün saati borcundan düşülür' },
  { code: 'R', label: 'Rapor', hint: 'Çalışmaz, o günün saati borcundan düşülür' },
  { code: 'B', label: 'Boş', hint: 'Bu gün vardiya yazılmasın' },
  { code: 'G', label: 'Gündüz', hint: 'Bu vardiya sabit kalsın' },
  { code: 'N', label: 'Gece', hint: 'Ertesi gün otomatik boş kalır' },
  { code: 'A', label: 'Ara', hint: 'Ara vardiya sabit kalsın' },
];

export const QuickListPage: React.FC<QuickListPageProps> = ({ onBack, onExportToTeam, exportHint }) => {
  const bounds = getCalendarBounds();
  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<{ name: string; date: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  const namesRef = useRef<HTMLTextAreaElement>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    try {
      localStorage.setItem(QUICK_LIST_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // storage full or disabled: the page still works for this visit
    }
  }, [draft]);

  // Grow the names box with its content so nothing scrolls sideways.
  useEffect(() => {
    const el = namesRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(88, el.scrollHeight + 2)}px`;
  }, [draft.namesRaw]);

  const names = useMemo(() => parseNames(draft.namesRaw), [draft.namesRaw]);
  const settings: QuickSettings = useMemo(
    () => ({
      names,
      startDate: draft.startDate,
      endDate: draft.endDate,
      period: draft.period,
      prevNight: draft.prevNight.filter((p) => names.includes(p)),
      dayStart: draft.dayStart,
      dayEnd: draft.dayEnd,
      nightStart: draft.nightStart,
      nightEnd: draft.nightEnd,
      hasMid: draft.hasMid,
      midStart: draft.midStart,
      midEnd: draft.midEnd,
    }),
    [names, draft.period, draft.prevNight, draft.startDate, draft.endDate, draft.dayStart, draft.dayEnd, draft.nightStart, draft.nightEnd, draft.hasMid, draft.midStart, draft.midEnd]
  );
  const hours = shiftHours(settings);
  const settingsKey = JSON.stringify(settings);

  // A generated list only stays on screen while its settings are unchanged.
  const result = draft.result && JSON.stringify(draft.result.settings) === settingsKey ? draft.result : null;
  const dates = useMemo(() => listDates(draft.startDate, draft.endDate), [draft.startDate, draft.endDate]);
  const days = useMemo(() => dates.map(dayInfo), [dates]);
  const prevNightSet = new Set(settings.prevNight);
  const matrix: QuickCell[][] = result
    ? result.cells
    : buildBlankCells(names, dates, draft.manual).map((row, p) =>
        prevNightSet.has(names[p]) && row.length > 0 && !row[0].manual ? [{ code: 'Nİ' as const }, ...row.slice(1)] : row
      );

  /** Moves the list to the period starting at `pickedStart`; fills last-night workers from this device. */
  const choosePeriod = (period: SchedulePeriod, pickedStart: string, carry?: string[]) => {
    if (!pickedStart) return;
    const r = periodFromStart(period, pickedStart);
    const known = carry ?? nightBeforeFromHistory(r.start);
    setDraft((prev) => ({
      ...prev,
      period,
      startDate: r.start,
      endDate: r.end,
      prevNight: known ?? (r.start === prev.startDate ? prev.prevNight : []),
      prevNightFromHistory: Boolean(known),
    }));
  };

  const togglePrevNight = (name: string) =>
    setDraft((prev) => ({
      ...prev,
      prevNightFromHistory: false,
      prevNight: prev.prevNight.includes(name) ? prev.prevNight.filter((x) => x !== name) : [...prev.prevNight, name],
    }));

  const goNextPeriod = () => {
    if (!result) return;
    choosePeriod(draft.period, nextPeriodStart(result.dates[result.dates.length - 1]), lastDayNightNames(result));
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
  };

  const showBlank = () => {
    const problem = validateQuickSettings(settings);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setDraft((prev) => ({ ...prev, matrixShown: true }));
    setTimeout(() => document.getElementById('hizli-cizelge')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const generate = () => {
    const problem = validateQuickSettings(settings);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    const res = generateQuickList(settings, draft.manual);
    rememberQuickList(res);
    setDraft((prev) => ({ ...prev, matrixShown: true, result: res }));
    setCopied(false);
  };

  const clearAuto = () => setDraft((prev) => ({ ...prev, result: null }));

  const applyEdit = (cell: QuickCell | null) => {
    if (!editing) return;
    const { name, date } = editing;
    setDraft((prev) => {
      const manual: QuickManualMap = { ...prev.manual, [name]: { ...(prev.manual[name] ?? {}) } };
      if (cell) manual[name][date] = { ...cell, manual: true };
      else delete manual[name][date];
      const res = prev.result && JSON.stringify(prev.result.settings) === settingsKey ? refreshQuickResult(prev.result, manual) : prev.result;
      return { ...prev, manual, result: res };
    });
    setEditing(null);
  };

  const openEditor = (name: string, date: string) => {
    const existing = draft.manual[name]?.[date];
    setNoteText(existing?.code === 'NOT' ? existing.note ?? '' : '');
    setEditing({ name, date });
  };

  const dateSet = new Set(dates);
  const manualCount = names.reduce(
    (a, n) => a + Object.keys(draft.manual[n] ?? {}).filter((d) => dateSet.has(d)).length,
    0
  );

  const handleCopy = async () => {
    if (!result) return;
    const text = quickListToTsv(result);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fileStem = () => {
    const base = (draft.title.trim() || 'vardiya-listesi')
      .toLocaleLowerCase('tr-TR')
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `${base || 'vardiya-listesi'}-${draft.startDate}`;
  };

  const handleDownload = () => {
    if (!result) return;
    const url = URL.createObjectURL(quickListToCsvBlob(result));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileStem()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrint = () => {
    if (!result) return;
    const html = quickListToPrintableHtml(result, draft.title.trim() || 'Vardiya Listesi');
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const win = window.open(url, '_blank');
    if (!win) {
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      frame.src = url;
      document.body.appendChild(frame);
      setTimeout(() => frame.remove(), 60000);
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const fieldCls =
    'w-full min-w-0 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600';
  const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

  const timePair = (title: string, startKey: keyof Draft, endKey: keyof Draft, h: number) => (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-slate-800 mb-1.5">
        {title} <span className="text-xs font-normal text-slate-500">· {h} saat</span>
      </legend>
      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0">
          <span className={labelCls}>Başlangıç</span>
          <input type="time" value={draft[startKey] as string} onChange={(e) => set(startKey, e.target.value as never)} className={`${fieldCls} font-mono`} required />
        </label>
        <label className="min-w-0">
          <span className={labelCls}>Bitiş</span>
          <input type="time" value={draft[endKey] as string} onChange={(e) => set(endKey, e.target.value as never)} className={`${fieldCls} font-mono`} required />
        </label>
      </div>
    </fieldset>
  );

  const editingCell = editing ? draft.manual[editing.name]?.[editing.date] : undefined;
  const editingDay = editing ? dayInfo(editing.date) : null;

  return (
    <div className="w-full max-w-[1200px] mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-5 overflow-x-hidden">
      {onBack && (
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-teal-800">
          <ArrowLeft className="w-4 h-4" /> Ana sayfa
        </button>
      )}

      <header className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-100 rounded-full px-2.5 py-1">
          <Zap className="w-3.5 h-3.5" /> Hesapsız · Ekipsiz · Tarayıcınızda çalışır
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Hızlı Liste Oluştur</h1>
        <p className="text-sm text-slate-600 max-w-[65ch]">
          Kişileri ve vardiya saatlerini yazın, boş çizelgede izin ve raporları işaretleyin, sonra "Çizelgeyi Oluştur" ile listeyi
          doldurun. Bilgiler yalnızca bu cihazda kalır.
        </p>
      </header>

      {/* 1. Form */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-slate-800">Kişiler</span>
          <span className="block text-xs text-slate-500 mb-1">Virgülle ayırın ya da her satıra bir isim yazın.</span>
          <textarea
            ref={namesRef}
            value={draft.namesRaw}
            onChange={(e) => set('namesRaw', e.target.value)}
            rows={3}
            wrap="soft"
            placeholder="Ayşe Yılmaz, Mehmet Kaya, Selin Arslan, Caner Koç"
            className={`${fieldCls} resize-none overflow-hidden whitespace-pre-wrap break-words leading-relaxed`}
          />
          {names.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {names.map((n) => (
                <span key={n} className="max-w-full truncate text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {n}
                </span>
              ))}
              <span className="text-xs text-slate-500 self-center">· {names.length} kişi</span>
            </div>
          )}
        </label>

        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-medium text-slate-800 mb-1.5">{PERIOD_QUESTION}</legend>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label={PERIOD_QUESTION}>
            {PERIOD_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={draft.period === o.id}
                onClick={() => choosePeriod(o.id, draft.startDate)}
                className={`text-left px-3 py-2 rounded-lg border text-sm transition-colors ${
                  draft.period === o.id ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
                }`}
              >
                <div className="font-semibold">{o.label}</div>
                <div className={`text-[11px] ${draft.period === o.id ? 'text-teal-50' : 'text-slate-500'}`}>{o.hint}</div>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
          <label className="min-w-0">
            <span className={labelCls}>{isWeekly(draft.period) ? 'Başlangıç haftası (Pazartesi)' : 'Başlangıç ayı'}</span>
            {isWeekly(draft.period) ? (
              <input
                type="date"
                value={draft.startDate}
                min={bounds.minDate}
                max={bounds.maxDate}
                step={7}
                onChange={(e) => choosePeriod(draft.period, e.target.value)}
                className={`${fieldCls} font-mono`}
                required
              />
            ) : (
              <input
                type="month"
                value={draft.startDate.slice(0, 7)}
                min={bounds.minMonthKey}
                max={bounds.maxMonthKey}
                onChange={(e) => e.target.value && choosePeriod(draft.period, `${e.target.value}-01`)}
                className={`${fieldCls} font-mono`}
                required
              />
            )}
          </label>
          <div className="min-w-0 text-sm rounded-lg bg-slate-50 border border-slate-200 px-3 py-2" data-testid="quick-period-range">
            <span className="block text-[11px] text-slate-500">Liste aralığı</span>
            <span className="font-mono font-semibold text-slate-900">{formatPeriodRange({ start: draft.startDate, end: draft.endDate })}</span>
            <span className="text-xs text-slate-500"> · {dates.length} gün</span>
          </div>
        </div>
        <p className="text-xs text-slate-500 -mt-3">
          {isWeekly(draft.period)
            ? 'Seçtiğiniz gün hangi haftadaysa liste o haftanın Pazartesi gününden başlar, Pazar günü biter.'
            : draft.period === 'threeMonths'
              ? 'Liste seçilen ayın 1’inden başlar, üçüncü ayın son gününe kadar yazılır.'
              : 'Liste seçilen ayın 1’inden son gününe kadar yazılır.'}{' '}
          Son seçilebilir gün {fmtDate(bounds.maxDate)}.
        </p>

        {names.length > 0 && (
          <fieldset className="min-w-0 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 space-y-2" data-testid="quick-prev-night">
            <legend className="px-1 text-sm font-medium text-slate-800">
              {fmtDate(addDay(draft.startDate, -1))} gecesi nöbette olan var mı?
            </legend>
            <p className="text-xs text-slate-600">
              Önceki dönemin son günü gece çalışan kişiyi seçin; {fmtDate(draft.startDate)} günü nöbet izninde (boş) kalır.
              {draft.prevNightFromHistory && ' Bu cihazda hazırlanan önceki listeden otomatik dolduruldu.'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {names.map((n) => {
                const on = draft.prevNight.includes(n);
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={on}
                    onClick={() => togglePrevNight(n)}
                    className={`max-w-full truncate text-xs px-2.5 py-1 rounded-full border ${
                      on ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {on ? '✓ ' : ''}
                    {n}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {timePair('Gündüz vardiyası', 'dayStart', 'dayEnd', hours.G)}
          {timePair('Gece vardiyası', 'nightStart', 'nightEnd', hours.N)}
        </div>

        <div className="space-y-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
            <input type="checkbox" checked={draft.hasMid} onChange={(e) => set('hasMid', e.target.checked)} className="w-4 h-4 accent-teal-700" />
            Ara vardiya var mı?
          </label>
          {draft.hasMid && <div className="sm:max-w-[50%]">{timePair('Ara vardiya', 'midStart', 'midEnd', hours.A)}</div>}
        </div>

        <label className="block sm:max-w-sm">
          <span className={labelCls}>Liste başlığı</span>
          <input value={draft.title} onChange={(e) => set('title', e.target.value)} className={fieldCls} maxLength={80} />
        </label>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <button
            type="button"
            onClick={showBlank}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-teal-800 bg-white border border-teal-300 hover:bg-teal-50 rounded-lg"
          >
            <CalendarDays className="w-4 h-4" /> Boş Çizelgeyi Göster
          </button>
          <button
            type="button"
            onClick={generate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            <Sparkles className="w-4 h-4" /> Çizelgeyi Oluştur
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-rose-700 flex items-start gap-1.5">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </p>
        )}
      </section>

      {/* 2. Matrix */}
      {(draft.matrixShown || result) && names.length > 0 && dates.length > 0 && (
        <section id="hizli-cizelge" className="bg-white border border-slate-200 rounded-2xl scroll-mt-4 min-w-0">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-100 space-y-3">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 truncate">{draft.title.trim() || 'Vardiya Listesi'}</h2>
                <p className="text-xs text-slate-500">
                  {fmtDate(dates[0])} – {fmtDate(dates[dates.length - 1])} · {names.length} kişi · {dates.length} gün
                  {manualCount > 0 && ` · ${manualCount} elle girilmiş hücre`}
                </p>
              </div>
              {result && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                    {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                  <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                    <Printer className="w-4 h-4" /> Yazdır / PDF
                  </button>
                  <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                    <Download className="w-4 h-4" /> Tabloyu İndir
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-600">
              {result
                ? 'Bir hücreye dokunarak değiştirebilirsiniz; elle girdikleriniz yeniden oluşturmada korunur.'
                : 'Boş çizelge: izin, rapor ya da sabit vardiyaları hücreye dokunarak girin, sonra "Çizelgeyi Oluştur"a basın.'}
            </p>
            {result && (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    result.weekendWithinOne ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {result.weekendWithinOne ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                  {result.weekendWithinOne ? 'Hafta sonu dengesi en fazla 1 gün farkla' : 'Hafta sonu dengesi tutturulamadı'}
                </span>
                <button type="button" onClick={generate} className="text-xs font-medium text-teal-800 hover:underline">
                  Yeniden oluştur
                </button>
                <button type="button" onClick={goNextPeriod} className="text-xs font-semibold text-indigo-800 hover:underline">
                  Sonraki dönemi hazırla →
                </button>
                <button type="button" onClick={clearAuto} className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:underline">
                  <Eraser className="w-3.5 h-3.5" /> Otomatik hücreleri temizle
                </button>
              </div>
            )}
          </div>

          {result && result.warnings.length > 0 && (
            <ul className="px-4 sm:px-6 py-2 bg-amber-50 text-xs text-amber-900 space-y-0.5 border-b border-amber-100">
              {result.warnings.map((w) => (
                <li key={w} className="flex gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span className="min-w-0 break-words">{w}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Scrolls both ways; names and dates stay pinned. */}
          <div
            className="max-h-[65vh] overflow-auto overscroll-contain"
            role="region"
            aria-label="Çizelge (yatay ve dikey kaydırılabilir)"
            tabIndex={0}
            data-testid="quick-matrix"
          >
            <table className="text-xs border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="sticky top-0 left-0 z-30 bg-slate-50 px-2 sm:px-3 py-2 text-left font-semibold text-slate-700 border-b border-r border-slate-200 min-w-[7.5rem] max-w-[9rem]">
                    Ad Soyad
                  </th>
                  {days.map((day) => (
                    <th
                      key={day.dateStr}
                      title={day.holidayName}
                      className={`sticky top-0 z-20 px-0.5 py-1.5 font-medium border-b border-slate-200 whitespace-nowrap min-w-[2.6rem] ${
                        day.weekendLike ? 'bg-rose-50 text-rose-900' : 'bg-slate-50 text-slate-600'
                      }`}
                    >
                      <div className="font-mono">{formatQuickDate(day.dateStr)}</div>
                      <div className="text-[10px] opacity-70">{weekdayShort(day.dateStr)}</div>
                    </th>
                  ))}
                  {result &&
                    ['Gündüz', 'Gece', ...(draft.hasMid ? ['Ara'] : []), 'İzin', 'Rapor', 'H.sonu', 'Çalışılan', 'Zorunlu', 'Fazla çalışma'].map((h) => (
                      <th key={h} className="sticky top-0 z-20 bg-slate-100 px-2 py-1.5 font-semibold text-slate-700 border-b border-l border-slate-200 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {names.map((name, p) => {
                  const s = result?.summary[p];
                  return (
                    <tr key={name}>
                      <th className="sticky left-0 z-10 bg-white px-2 sm:px-3 py-1 text-left font-medium text-slate-900 border-b border-r border-slate-200 min-w-[7.5rem] max-w-[9rem] truncate">
                        {name}
                      </th>
                      {matrix[p].map((cell, d) => {
                        const isManual = Boolean(draft.manual[name]?.[dates[d]]);
                        const col = QUICK_CODE_COLOR[cell.code];
                        return (
                          <td key={dates[d]} className="p-0 border-b border-slate-100">
                            <button
                              type="button"
                              onClick={() => openEditor(name, dates[d])}
                              title={`${name} · ${fmtDate(dates[d])}${cell.code ? ` · ${cell.code === 'NOT' ? cell.note : QUICK_CODE_LABEL[cell.code]}` : ''}${isManual ? ' (elle)' : ''}`}
                              className={`relative w-full min-w-[2.6rem] h-9 px-0.5 text-[11px] font-semibold truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                days[d].weekendLike && !cell.code ? 'bg-rose-50/40' : ''
                              }`}
                              style={cell.code ? { background: col.bg, color: col.fg } : undefined}
                            >
                              {cellText(cell) || <span className="text-slate-300">·</span>}
                              {isManual && <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-slate-900/60" aria-hidden />}
                            </button>
                          </td>
                        );
                      })}
                      {s && (
                        <>
                          {[s.day, s.night, ...(draft.hasMid ? [s.mid] : []), s.leaveDays, s.reportDays, s.weekendDuties, s.workedHours, s.requiredHours].map((v, i) => (
                            <td key={i} className="px-2 py-1 text-center font-mono tabular-nums border-b border-l border-slate-100 bg-slate-50/60">
                              {v}
                            </td>
                          ))}
                          <td
                            className={`px-2 py-1 text-center font-mono tabular-nums font-semibold border-b border-l border-slate-100 ${
                              s.overtime > 0 ? 'text-amber-800 bg-amber-50' : s.overtime < 0 ? 'text-rose-700 bg-rose-50' : 'text-emerald-700 bg-emerald-50'
                            }`}
                          >
                            {formatSigned(s.overtime)}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 sm:px-6 py-3 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
            <p>
              {result
                ? shiftLegend(result)
                : `G = Gündüz ${draft.dayStart}–${draft.dayEnd} · N = Gece ${draft.nightStart}–${draft.nightEnd}${
                    draft.hasMid ? ` · A = Ara ${draft.midStart}–${draft.midEnd}` : ''
                  } · Nİ = Gece sonrası dinlenme`}
              {' · '}Noktalı hücreler elle girildi.
            </p>
            <p>
              Zorunlu saat: hafta içi günler × {QUICK_DAILY_HOURS} saat (resmî tatiller düşülür, arifeler yarım gün; izin, rapor ve not
              günleri borçtan düşülür). Fazla çalışma = çalışılan − zorunlu.
            </p>
          </div>

          {/* Overtime summary that also reads well on a phone */}
          {result && (
            <div className="px-4 sm:px-6 py-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Fazla çalışma özeti</h3>
              <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {result.summary.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-2 text-xs border border-slate-100 rounded-lg px-3 py-1.5 min-w-0">
                    <span className="truncate text-slate-800 font-medium">{s.name}</span>
                    <span className="shrink-0 font-mono tabular-nums text-slate-600">
                      {s.workedHours} / {s.requiredHours} sa ·{' '}
                      <b className={s.overtime > 0 ? 'text-amber-800' : s.overtime < 0 ? 'text-rose-700' : 'text-emerald-700'}>
                        {formatSigned(s.overtime)} sa
                      </b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result && (
            <div className="px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center gap-3 rounded-b-2xl">
              <button
                type="button"
                onClick={() => onExportToTeam(result)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-teal-800 bg-white border border-teal-300 hover:bg-teal-50 rounded-lg"
              >
                <Upload className="w-4 h-4" /> Bu listeyi ekibe aktar
              </button>
              <p className="text-xs text-slate-500">{exportHint}</p>
            </div>
          )}
        </section>
      )}

      {/* Cell editor: bottom sheet on phones, small dialog on larger screens */}
      {editing && editingDay && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-end sm:items-center justify-center" onClick={() => setEditing(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hücreyi düzenle"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[380px] bg-white rounded-t-2xl sm:rounded-2xl p-4 space-y-3 shadow-xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">{editing.name}</div>
                <div className="text-xs text-slate-500">
                  {fmtDate(editing.date)} {weekdayShort(editing.date)}
                  {editingDay.holidayName ? ` · ${editingDay.holidayName}` : editingDay.weekendLike ? ' · hafta sonu' : ''}
                </div>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="p-1 text-slate-500 hover:text-slate-900" aria-label="Kapat">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {EDIT_OPTIONS.filter((o) => o.code !== 'A' || draft.hasMid).map((o) => (
                <button
                  key={o.code}
                  type="button"
                  onClick={() => applyEdit({ code: o.code })}
                  className={`text-left px-3 py-2 rounded-lg border text-sm ${
                    editingCell?.code === o.code ? 'border-teal-600 ring-2 ring-teal-600/20' : 'border-slate-200 hover:border-teal-400'
                  }`}
                  style={{ background: QUICK_CODE_COLOR[o.code].bg, color: QUICK_CODE_COLOR[o.code].fg }}
                >
                  <div className="font-semibold">{o.label}</div>
                  <div className="text-[10px] opacity-80 leading-tight">{o.hint}</div>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (noteText.trim()) applyEdit({ code: 'NOT', note: noteText.trim().slice(0, 20) });
              }}
              className="flex gap-2"
            >
              <input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Not (ör. Eğitim, Görev)"
                maxLength={20}
                className={fieldCls}
                aria-label="Hücre notu"
              />
              <button type="submit" disabled={!noteText.trim()} className="shrink-0 px-3 py-2 text-sm font-semibold text-white bg-fuchsia-800 rounded-lg disabled:opacity-40">
                Not ekle
              </button>
            </form>
            <p className="text-[11px] text-slate-500">Not yazılan gün izin gibi sayılır: kişi çalışmaz, saati borcundan düşülür.</p>
            <button
              type="button"
              onClick={() => applyEdit(null)}
              disabled={!editingCell}
              className="w-full px-3 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              Elle girişi kaldır (otomatik dolsun)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

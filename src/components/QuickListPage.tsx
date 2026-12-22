import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { getCalendarBounds } from '../utils/calendar';
import {
  formatQuickDate,
  generateQuickList,
  isNightTypeName,
  isOffTypeName,
  parseNames,
  QUICK_LIST_MAX_DAYS,
  quickListToCsvBlob,
  quickListToPrintableHtml,
  quickListToTsv,
  QuickListResult,
  QuickShiftType,
  quickTypeColor,
  validateQuickInput,
  weekdayShort,
} from '../utils/quickList';

interface QuickListPageProps {
  /** Shown as a back link on the public site */
  onBack?: () => void;
  /** Called only when the user presses "Bu listeyi ekibe aktar" */
  onExportToTeam: (result: QuickListResult) => void;
  /** Explains what the export button does in this context */
  exportHint: string;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function monthBounds(): { start: string; end: string } {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  const mm = String(m + 1).padStart(2, '0');
  return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

const DEFAULT_TYPES: QuickShiftType[] = [
  { name: 'Gündüz', perDay: null },
  { name: 'Gece', perDay: null },
  { name: 'Boş', perDay: null },
];

export const QuickListPage: React.FC<QuickListPageProps> = ({ onBack, onExportToTeam, exportHint }) => {
  const bounds = getCalendarBounds();
  const initial = monthBounds();
  const [namesRaw, setNamesRaw] = useState('');
  const [startDate, setStartDate] = useState(initial.start < bounds.minDate ? todayStr() : initial.start);
  const [endDate, setEndDate] = useState(initial.end);
  const [types, setTypes] = useState<QuickShiftType[]>(DEFAULT_TYPES);
  const [error, setError] = useState('');
  const [result, setResult] = useState<QuickListResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [title, setTitle] = useState('Vardiya Listesi');

  const names = useMemo(() => parseNames(namesRaw), [namesRaw]);

  const updateType = (i: number, patch: Partial<QuickShiftType>) =>
    setTypes((prev) => prev.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const input = { names, startDate, endDate, types };
    const problem = validateQuickInput(input);
    if (problem) {
      setError(problem);
      setResult(null);
      return;
    }
    setError('');
    setResult(generateQuickList(input));
    setCopied(false);
    setTimeout(() => document.getElementById('hizli-liste-sonuc')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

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
    const base = (title.trim() || 'vardiya-listesi')
      .toLocaleLowerCase('tr-TR')
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `${base || 'vardiya-listesi'}-${startDate}`;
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
    const html = quickListToPrintableHtml(result, title.trim() || 'Vardiya Listesi');
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const win = window.open(url, '_blank');
    if (!win) {
      // Pop-up blocked: print through a hidden frame instead.
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      frame.src = url;
      document.body.appendChild(frame);
      setTimeout(() => frame.remove(), 60000);
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const fieldCls =
    'px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600';
  const inputCls = `mt-1 w-full ${fieldCls}`;

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 sm:py-10 space-y-6">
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
          İsimleri, tarih aralığını ve vardiya tiplerini yazın; adil dağıtılmış listeyi tek tıkla alın. Hiçbir bilgi sunucuya
          gönderilmez ve ekip tablosuna yazılmaz.
        </p>
      </header>

      <form onSubmit={handleGenerate} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-800">İsimler</span>
            <span className="block text-xs text-slate-500">Virgülle ayırın ya da her satıra bir isim yazın.</span>
            <textarea
              value={namesRaw}
              onChange={(e) => setNamesRaw(e.target.value)}
              rows={6}
              placeholder={'Ayşe Yılmaz, Mehmet Kaya\nSelin Arslan'}
              className={`${inputCls} resize-y`}
            />
            <span className="text-xs text-slate-500">{names.length} kişi</span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-slate-800">Başlangıç tarihi</span>
              <input
                type="date"
                value={startDate}
                min={bounds.minDate}
                max={bounds.maxDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (e.target.value > endDate) setEndDate(e.target.value);
                }}
                className={`${inputCls} font-mono`}
                required
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-800">Bitiş tarihi</span>
              <input
                type="date"
                value={endDate}
                min={startDate || bounds.minDate}
                max={bounds.maxDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={`${inputCls} font-mono`}
                required
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Seçilebilecek son gün {bounds.maxDate.split('-').reverse().join('.')}; bir listede en fazla {QUICK_LIST_MAX_DAYS} gün olur.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <span className="text-sm font-medium text-slate-800">Vardiya tipleri</span>
            <span className="block text-xs text-slate-500">
              "Kişi/gün" boş kalırsa kişiler eşit paylaştırılır. "Boş" gibi tipler izin günü, "Gece" ise ertesi gün dinlenme sayılır.
            </span>
          </div>
          <ul className="space-y-2">
            {types.map((t, i) => (
              <li key={i} className="flex items-center gap-2">
                <input
                  value={t.name}
                  onChange={(e) => updateType(i, { name: e.target.value })}
                  placeholder="Vardiya adı"
                  aria-label={`${i + 1}. vardiya adı`}
                  className={`${fieldCls} min-w-0 flex-1`}
                />
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={t.perDay ?? ''}
                  onChange={(e) => updateType(i, { perDay: e.target.value === '' ? null : Number(e.target.value) })}
                  placeholder="Kişi/gün"
                  aria-label={`${t.name || `${i + 1}. vardiya`} için günlük kişi sayısı`}
                  className={`${fieldCls} w-24 shrink-0 font-mono`}
                />
                <span className="w-14 shrink-0 text-[10px] text-slate-500 text-center">
                  {isOffTypeName(t.name) ? 'izin' : isNightTypeName(t.name) ? 'gece' : t.name.trim() ? 'çalışma' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setTypes((prev) => prev.filter((_, idx) => idx !== i))}
                  disabled={types.length <= 1}
                  className="p-2 text-slate-400 hover:text-rose-700 disabled:opacity-30"
                  aria-label={`${t.name || 'Vardiya'} tipini kaldır`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setTypes((prev) => [...prev, { name: '', perDay: null }])}
            disabled={types.length >= 6}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 hover:underline disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Vardiya tipi ekle
          </button>

          <label className="block pt-2">
            <span className="text-sm font-medium text-slate-800">Liste başlığı</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} maxLength={80} />
          </label>
        </div>

        <div className="lg:col-span-2 flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            <Sparkles className="w-4 h-4" /> Listeyi Oluştur
          </button>
          {error && (
            <p role="alert" className="text-sm font-medium text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> {error}
            </p>
          )}
        </div>
      </form>

      {result && (
        <section id="hizli-liste-sonuc" className="bg-white border border-slate-200 rounded-2xl overflow-hidden scroll-mt-4">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{title.trim() || 'Vardiya Listesi'}</h2>
              <p className="text-xs text-slate-500">
                {result.dates[0].split('-').reverse().join('.')} – {result.dates[result.dates.length - 1].split('-').reverse().join('.')} ·{' '}
                {result.input.names.length} kişi · {result.dates.length} gün
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Kopyalandı' : 'Kopyala'}
              </button>
              <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                <Printer className="w-4 h-4" /> Yazdır / PDF
              </button>
              <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                <Download className="w-4 h-4" /> Tabloyu İndir (Excel/CSV)
              </button>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <ul className="px-4 sm:px-6 py-2 bg-amber-50 text-xs text-amber-900 list-disc list-inside">
              {result.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}

          <div className="overflow-x-auto">
            <table className="text-xs border-collapse min-w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left font-semibold border-b border-r border-slate-200">Ad Soyad</th>
                  {result.dates.map((d) => (
                    <th key={d} className="px-1.5 py-1.5 font-medium border-b border-slate-200 whitespace-nowrap">
                      <div className="font-mono">{formatQuickDate(d)}</div>
                      <div className="text-[10px] text-slate-400">{weekdayShort(d)}</div>
                    </th>
                  ))}
                  {result.input.types.map((t) => (
                    <th key={t.name} className="px-2 py-1.5 font-semibold border-b border-l border-slate-200 whitespace-nowrap">
                      {t.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.input.names.map((name, pi) => (
                  <tr key={name} className="border-b border-slate-100">
                    <th className="sticky left-0 z-10 bg-white px-3 py-1.5 text-left font-medium text-slate-900 border-r border-slate-200 whitespace-nowrap">
                      {name}
                    </th>
                    {result.grid[pi].map((ti, di) => (
                      <td
                        key={di}
                        title={ti >= 0 ? result.input.types[ti].name : ''}
                        className="px-1 py-1.5 text-center font-semibold text-slate-800"
                        style={{ background: quickTypeColor(result, ti) }}
                      >
                        {ti >= 0 ? result.input.types[ti].name.slice(0, 3) : ''}
                      </td>
                    ))}
                    {result.counts[pi].map((c, ti) => (
                      <td key={ti} className="px-2 py-1.5 text-center font-mono tabular-nums border-l border-slate-100">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={() => onExportToTeam(result)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-teal-800 bg-white border border-teal-300 hover:bg-teal-50 rounded-lg"
            >
              <Upload className="w-4 h-4" /> Bu listeyi ekibe aktar
            </button>
            <p className="text-xs text-slate-500">{exportHint}</p>
          </div>
        </section>
      )}
    </div>
  );
};

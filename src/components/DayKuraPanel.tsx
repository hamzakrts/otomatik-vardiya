import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Dices, RotateCcw, Undo2 } from 'lucide-react';

export interface KuraCandidate {
  id: string;
  name: string;
  /** Short availability / özel-durum tag shown next to the name (e.g. "izinli", "sadece G"). */
  note?: string;
  /** On leave / unavailable that day: shown greyed and left out of the draw. */
  disabled?: boolean;
}

export interface KuraDay {
  key: string;
  label: string;
  weekendLike?: boolean;
}

interface DayKuraPanelProps {
  /** Selectable days (calendar order). */
  days: KuraDay[];
  /** Work shifts a winner can be assigned. */
  shifts: { id: string; label: string }[];
  /** People eligible to be drawn on the given day (with availability notes). */
  candidatesForDay: (dayKey: string) => KuraCandidate[];
  /** Write the drawn winners into that day's shift. */
  applyWinners: (dayKey: string, shiftId: string, winnerIds: string[]) => void;
  /** Undo the most recent apply (parent owns the snapshot). */
  undoLast: () => void;
  canUndo: boolean;
  /** First weekday padding (0=Mon) for a Mon–Sun calendar layout; omit for a plain day strip. */
  firstWeekday?: number;
  defaultOpen?: boolean;
  /** Outside request (e.g. clicking a day header in the grid): open, select that day, scroll in. */
  request?: { day: string; nonce: number } | null;
}

/** Elle yazılan "kaç kişi" değerini 1..maxN aralığına kıstırır (boş/geçersiz = 1). */
function clampCount(raw: string, maxN: number): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, Math.max(1, maxN));
}

const WHEEL_COLORS = ['#0f766e', '#0d9488', '#14b8a6', '#334155', '#475569', '#0891b2', '#0e7490', '#1e293b'];
const SIZE = 240;
const R = SIZE / 2;

const pointOnCircle = (cx: number, cy: number, r: number, angleDeg: number) => {
  const a = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
};

/**
 * "Gün Bazlı Kura Çarkı": pick a day, a shift and how many people; spin an animated wheel that
 * draws that many winners, preview them, then assign the shift to the winners (undoable).
 */
export const DayKuraPanel: React.FC<DayKuraPanelProps> = ({
  days,
  shifts,
  candidatesForDay,
  applyWinners,
  undoLast,
  canUndo,
  firstWeekday,
  defaultOpen = false,
  request = null,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const sectionRef = useRef<HTMLElement>(null);
  const [dayKey, setDayKey] = useState<string>('');
  const [shiftId, setShiftId] = useState<string>(shifts[0]?.id ?? '');
  // Elle yazmaya izin vermek için ham metin; sınır yalnız blur/çekiliş anında uygulanır.
  const [countRaw, setCountRaw] = useState('1');
  const [winners, setWinners] = useState<string[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [applied, setApplied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Kuraya kimlerin katılacağı: tıklanarak seçilir (varsayılan: o gün uygun olan herkes).
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const candidates = useMemo(() => (dayKey ? candidatesForDay(dayKey) : []), [dayKey, candidatesForDay]);
  const selectable = useMemo(() => candidates.filter((c) => !c.disabled), [candidates]);
  const pool = useMemo(() => selectable.filter((c) => selected.has(c.id)), [selectable, selected]);
  const nameOf = useMemo(() => new Map(candidates.map((c) => [c.id, c.name])), [candidates]);
  const remaining = useMemo(() => pool.filter((c) => !winners.includes(c.id)), [pool, winners]);
  const maxCount = Math.min(pool.length, 20);
  const wheelItems = remaining.length > 0 ? remaining : pool;

  const reset = (keepDay = true) => {
    if (timer.current) clearTimeout(timer.current);
    setWinners([]);
    setSpinning(false);
    setRotation(0);
    setApplied(false);
    if (!keepDay) setDayKey('');
  };

  const pickDay = (k: string) => {
    setDayKey(k);
    reset();
  };

  // Yeni gün seçilince katılımcıları varsayılan olarak "uygun olan herkes" yap.
  useEffect(() => {
    if (!dayKey) return;
    setSelected(new Set(candidatesForDay(dayKey).filter((c) => !c.disabled).map((c) => c.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  const toggleCandidate = (id: string) => {
    reset();
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const selectAll = () => {
    reset();
    setSelected(new Set(selectable.map((c) => c.id)));
  };
  const clearAll = () => {
    reset();
    setSelected(new Set());
  };

  // A day header clicked in the grid opens the panel on that day and scrolls it into view.
  useEffect(() => {
    if (!request) return;
    setOpen(true);
    pickDay(request.day);
    const t = setTimeout(() => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.nonce]);

  const spinOnce = () => {
    if (spinning || remaining.length === 0 || winners.length >= target) return;
    // Çekiliş anında ham değeri sınıra çek (kullanıcı blur etmemiş olabilir).
    if (String(target) !== countRaw) setCountRaw(String(target));
    setSpinning(true);
    const winnerIdx = Math.floor(Math.random() * remaining.length);
    const seg = 360 / wheelItems.length;
    const center = seg * winnerIdx + seg / 2;
    const base = ((360 - center) % 360 + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    const delta = (base - current + 360) % 360;
    setRotation((r) => r + 360 * 5 + delta);
    timer.current = setTimeout(() => {
      setWinners((w) => [...w, remaining[winnerIdx].id]);
      setSpinning(false);
    }, 3600);
  };

  const target = clampCount(countRaw, maxCount);
  const done = winners.length >= target;

  const onApply = () => {
    if (winners.length === 0 || !dayKey || !shiftId) return;
    applyWinners(dayKey, shiftId, winners);
    setApplied(true);
  };

  const seg = 360 / Math.max(1, wheelItems.length);

  return (
    <section ref={sectionRef} className="bg-white border border-slate-200 rounded-xl no-print scroll-mt-20">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Dices className="w-4 h-4 text-teal-700 shrink-0" />
          <span className="text-sm font-semibold text-slate-900">Gün Bazlı Kura Çarkı</span>
          <span className="text-xs text-slate-500 truncate">Bir güne vardiyayı kurayla dağıt</span>
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-100 pt-3">
          <div>
            <div className="text-xs font-medium text-slate-700 mb-1.5">1. Gün seçin</div>
            {typeof firstWeekday === 'number' ? (
              <div className="grid grid-cols-7 gap-1 text-center">
                {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((w) => (
                  <div key={w} className="text-[10px] font-semibold text-slate-400">
                    {w}
                  </div>
                ))}
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <div key={`pad-${i}`} />
                ))}
                {days.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => pickDay(d.key)}
                    aria-pressed={dayKey === d.key}
                    className={`h-9 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      dayKey === d.key
                        ? 'bg-teal-700 text-white border-teal-700'
                        : d.weekendLike
                        ? 'bg-rose-50/60 text-rose-900 border-rose-100 hover:border-teal-400'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-teal-400'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {days.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => pickDay(d.key)}
                    aria-pressed={dayKey === d.key}
                    className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                      dayKey === d.key ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {dayKey && (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-xs text-slate-700">
                  <span className="block mb-1 font-medium">2. Vardiya</span>
                  <select
                    value={shiftId}
                    onChange={(e) => {
                      setShiftId(e.target.value);
                      reset();
                    }}
                    className="px-2 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 cursor-pointer"
                  >
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-slate-700">
                  <span className="block mb-1 font-medium">3. Kaç kişi</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, maxCount)}
                    value={countRaw}
                    onChange={(e) => {
                      setCountRaw(e.target.value);
                      reset();
                    }}
                    onBlur={() => setCountRaw(String(clampCount(countRaw, maxCount)))}
                    className="w-20 px-2 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                  />
                </label>
                <span className="text-[11px] text-slate-500">{pool.length} kişi seçili</span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-700">Katılacaklar ({pool.length}/{selectable.length})</span>
                  <span className="flex gap-2 text-[11px]">
                    <button type="button" className="text-teal-700 hover:underline" onClick={selectAll}>
                      Tümünü Seç
                    </button>
                    <button type="button" className="text-slate-500 hover:underline" onClick={clearAll}>
                      Temizle
                    </button>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {candidates.map((c) => {
                    const on = !c.disabled && selected.has(c.id);
                    if (c.disabled) {
                      return (
                        <span
                          key={c.id}
                          title={c.note}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full border border-slate-200 bg-slate-50 text-slate-400 line-through cursor-not-allowed"
                        >
                          {c.name}
                        </span>
                      );
                    }
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCandidate(c.id)}
                        aria-pressed={on}
                        title={c.note}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border transition-colors ${
                          on ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {c.name}
                        {c.note && <span className={`text-[10px] ${on ? 'text-teal-100' : 'text-slate-400'}`}>· {c.note}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
                  <svg
                    viewBox={`0 0 ${SIZE} ${SIZE}`}
                    width={SIZE}
                    height={SIZE}
                    style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? 'transform 3.6s cubic-bezier(0.17,0.67,0.12,0.99)' : 'none' }}
                  >
                    {wheelItems.length === 0 ? (
                      <circle cx={R} cy={R} r={R - 2} fill="#e2e8f0" />
                    ) : (
                      wheelItems.map((c, i) => {
                        const a0 = seg * i;
                        const a1 = seg * (i + 1);
                        const p0 = pointOnCircle(R, R, R - 2, a0);
                        const p1 = pointOnCircle(R, R, R - 2, a1);
                        const large = a1 - a0 > 180 ? 1 : 0;
                        const mid = pointOnCircle(R, R, R * 0.62, (a0 + a1) / 2);
                        return (
                          <g key={c.id}>
                            <path
                              d={`M ${R} ${R} L ${p0.x} ${p0.y} A ${R - 2} ${R - 2} 0 ${large} 1 ${p1.x} ${p1.y} Z`}
                              fill={WHEEL_COLORS[i % WHEEL_COLORS.length]}
                            />
                            {wheelItems.length <= 14 && (
                              <text
                                x={mid.x}
                                y={mid.y}
                                fill="#fff"
                                fontSize="10"
                                fontWeight="600"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${(a0 + a1) / 2}, ${mid.x}, ${mid.y})`}
                              >
                                {c.name.length > 10 ? `${c.name.slice(0, 9)}…` : c.name}
                              </text>
                            )}
                          </g>
                        );
                      })
                    )}
                  </svg>
                  <div className="absolute left-1/2 -top-1 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-rose-600" />
                </div>

                <div className="flex-1 min-w-0 w-full space-y-2">
                  <div className="text-xs text-slate-600">
                    Seçilen {winners.length}/{target}
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                    {winners.map((id, i) => (
                      <span key={id} className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                        <span className="text-[10px] text-teal-500">{i + 1}.</span>
                        {nameOf.get(id) ?? '—'}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {!done && (
                      <button
                        type="button"
                        onClick={spinOnce}
                        disabled={spinning || remaining.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        {winners.length === 0 ? 'Çarkı çevir' : 'Sıradakini çek'}
                      </button>
                    )}
                    {done && !applied && (
                      <button
                        type="button"
                        onClick={onApply}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                      >
                        Vardiyayı uygula
                      </button>
                    )}
                    {applied && <span className="text-xs font-medium text-emerald-700">Uygulandı ✓</span>}
                    {winners.length > 0 && (
                      <button
                        type="button"
                        onClick={() => reset()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Tekrar çek
                      </button>
                    )}
                    {canUndo && (
                      <button
                        type="button"
                        onClick={() => {
                          undoLast();
                          setApplied(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Son kurayı geri al
                      </button>
                    )}
                  </div>
                  {candidates.some((c) => c.disabled) && (
                    <p className="text-[11px] text-slate-500 leading-snug">
                      İzinli / uygun olmayan kişiler kuraya dahil edilmez:{' '}
                      {candidates.filter((c) => c.disabled).map((c) => `${c.name}${c.note ? ` (${c.note})` : ''}`).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};

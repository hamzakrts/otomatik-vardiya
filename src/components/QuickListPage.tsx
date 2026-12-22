import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  MousePointerSquareDashed,
  Paintbrush,
  Download,
  Eraser,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { getCalendarBounds } from '../utils/calendar';
import {
  buildBlankCells,
  cellText,
  codeColor,
  codeLabel,
  dayInfo,
  defaultQuickShifts,
  formatQuickDate,
  formatSigned,
  generateQuickList,
  hourCodeShortNames,
  QuickShortNames,
  SHORT_NAME_MAX,
  SHORTABLE_SPECIALS,
  shortNameOf,
  lastDayFromHistory,
  lastDayShifts,
  listDates,
  newMidShift,
  nextDayText,
  parseNames,
  QUICK_DAILY_HOURS,
  QUICK_LIST_DRAFT_KEY,
  QUICK_LIST_MAX_MID,
  QUICK_LIST_MAX_PEOPLE,
  QUICK_LIST_SAMPLE_FLAG,
  QuickCell,
  QuickCode,
  quickListToCsvBlob,
  quickListToPrintableHtml,
  quickListToTsv,
  QuickListResult,
  QuickManualMap,
  QuickSettings,
  QuickShift,
  refreshQuickResult,
  rememberQuickList,
  removeShift,
  SAMPLE_NAMES,
  sampleManual,
  sampleShifts,
  shiftHoursOf,
  shiftLegendFor,
  shiftTimeText,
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
  shifts: QuickShift[];
  /** name → shift worked on the day before the first day (previous list's last day) */
  prevLast: Record<string, string>;
  /** prevLast was filled from a list made earlier on this device */
  prevLastFromHistory: boolean;
  /** "En fazla kaç gün arka arkaya günaşırı nöbet tutulacak?" — null = Sınırsız */
  maxAlternate: number | null;
  /** Üst üste en fazla boş gün (Nİ dahil); null = sınırsız */
  maxDaysOff: number | null;
  maxOvertimeGap: number | null;
  /** Kısa ad / etiket per code (display and exports only; rules use the shift id) */
  shortNames: QuickShortNames;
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
    shifts: defaultQuickShifts(),
    prevLast: {},
    prevLastFromHistory: false,
    maxAlternate: null,
    maxDaysOff: null,
    maxOvertimeGap: null,
    shortNames: {},
    title: 'Vardiya Listesi',
    manual: {},
    matrixShown: false,
    result: null,
  };
}

const TIME_OK = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Older drafts (fixed Gündüz/Gece/Ara fields) become a shift list. */
function migrateOldDraft(old: Record<string, unknown>): Partial<Draft> {
  const t = (k: string, fb: string) => (typeof old[k] === 'string' && TIME_OK.test(old[k] as string) ? (old[k] as string) : fb);
  const shifts = defaultQuickShifts(parseNames(String(old.namesRaw ?? '')).length || 8);
  shifts[0] = { ...shifts[0], start: t('dayStart', '08:00'), end: t('dayEnd', '16:00') };
  shifts[1] = { ...shifts[1], start: t('nightStart', '16:00'), end: t('nightEnd', '08:00') };
  if (old.hasMid) shifts.push({ ...newMidShift(shifts)!, start: t('midStart', '10:00'), end: t('midEnd', '18:00') });
  return {
    namesRaw: String(old.namesRaw ?? ''),
    title: typeof old.title === 'string' ? old.title : 'Vardiya Listesi',
    period: isSchedulePeriod(old.period) ? old.period : 'month',
    startDate: typeof old.startDate === 'string' ? old.startDate : undefined,
    manual: (old.manual as QuickManualMap) ?? {},
    shifts,
  };
}

function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(QUICK_LIST_DRAFT_KEY);
    const oldRaw = raw ? null : localStorage.getItem('ov_quick_list_draft_v1');
    const source: Partial<Draft> | null = raw ? (JSON.parse(raw) as Partial<Draft>) : oldRaw ? migrateOldDraft(JSON.parse(oldRaw)) : null;
    if (source) {
      const parsed: Draft = { ...defaultDraft(), ...Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined)) };
      if (parsed.result && !Array.isArray(parsed.result.settings?.shifts)) parsed.result = null;
      if (!isSchedulePeriod(parsed.period)) parsed.period = 'month';
      if (!Array.isArray(parsed.shifts) || parsed.shifts.length === 0) parsed.shifts = defaultQuickShifts();
      if (!parsed.prevLast || typeof parsed.prevLast !== 'object') parsed.prevLast = {};
      if (!parsed.shortNames || typeof parsed.shortNames !== 'object') parsed.shortNames = {};
      if (typeof parsed.maxAlternate !== 'number' || !(parsed.maxAlternate >= 1)) parsed.maxAlternate = null;
      if (typeof parsed.maxDaysOff !== 'number' || !(parsed.maxDaysOff >= 1)) parsed.maxDaysOff = null;
      if (typeof parsed.maxOvertimeGap !== 'number' || !(parsed.maxOvertimeGap > 0)) parsed.maxOvertimeGap = null;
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

const SPECIAL_OPTIONS: { code: QuickCode; label: string; hint: string }[] = [
  { code: 'Yİ', label: 'İzin', hint: 'Çalışmaz, o günün saati borcundan düşülür' },
  { code: 'R', label: 'Rapor', hint: 'Çalışmaz, o günün saati borcundan düşülür' },
  { code: 'B', label: 'Boş', hint: 'Bu gün vardiya yazılmasın' },
];

export const QuickListPage: React.FC<QuickListPageProps> = ({ onExportToTeam, exportHint }) => {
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
  const settings: QuickSettings = useMemo(() => {
    const prevLast = Object.fromEntries(
      Object.entries(draft.prevLast).filter(([n, id]) => names.includes(n) && draft.shifts.some((s) => s.id === id && s.nextDay !== 'auto'))
    );
    return {
      names,
      startDate: draft.startDate,
      endDate: draft.endDate,
      period: draft.period,
      shifts: draft.shifts,
      prevLast,
      maxAlternate: draft.maxAlternate,
      maxDaysOff: draft.maxDaysOff,
      maxOvertimeGap: draft.maxOvertimeGap,
    };
  }, [names, draft.period, draft.prevLast, draft.startDate, draft.endDate, draft.shifts, draft.maxAlternate, draft.maxDaysOff, draft.maxOvertimeGap]);
  const settingsKey = JSON.stringify(settings);

  // A generated list only stays on screen while its settings are unchanged.
  const result = draft.result && JSON.stringify(draft.result.settings) === settingsKey ? draft.result : null;
  const dates = useMemo(() => listDates(draft.startDate, draft.endDate), [draft.startDate, draft.endDate]);
  const days = useMemo(() => dates.map(dayInfo), [dates]);
  const shiftById = useMemo(() => new Map(draft.shifts.map((s) => [s.id, s])), [draft.shifts]);
  const ruleShifts = draft.shifts.filter((s) => s.nextDay !== 'auto');

  /** Blank matrix; day 1 shows what the previous period's last shift requires. */
  const matrix: QuickCell[][] = result
    ? result.cells
    : buildBlankCells(names, dates, draft.manual).map((row, p) => {
        const carried = settings.prevLast?.[names[p]];
        const rule = carried ? shiftById.get(carried)?.nextDay : undefined;
        if (!rule || rule === 'auto' || row.length === 0 || row[0].manual) return row;
        return [{ code: rule === 'off' ? 'Nİ' : rule, forced: true }, ...row.slice(1)];
      });

  /* ---------------- period ---------------- */

  /** Moves the list to the period starting at `pickedStart`; fills last-day shifts from this device. */
  const choosePeriod = (period: SchedulePeriod, pickedStart: string, carry?: Record<string, string>) => {
    if (!pickedStart) return;
    const r = periodFromStart(period, pickedStart);
    const known = carry ?? lastDayFromHistory(r.start);
    setDraft((prev) => ({
      ...prev,
      period,
      startDate: r.start,
      endDate: r.end,
      prevLast: known ?? (r.start === prev.startDate ? prev.prevLast : {}),
      prevLastFromHistory: Boolean(known),
    }));
  };

  const togglePrevLast = (name: string, shiftId: string) =>
    setDraft((prev) => {
      const next = { ...prev.prevLast };
      if (next[name] === shiftId) delete next[name];
      else next[name] = shiftId;
      return { ...prev, prevLast: next, prevLastFromHistory: false };
    });

  const goNextPeriod = () => {
    if (!result) return;
    choosePeriod(draft.period, nextPeriodStart(result.dates[result.dates.length - 1]), lastDayShifts(result));
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
  };

  /* ---------------- shifts ---------------- */

  const updateShift = (id: string, patch: Partial<QuickShift>) =>
    setDraft((prev) => ({ ...prev, shifts: prev.shifts.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  const addMid = () =>
    setDraft((prev) => {
      const mid = newMidShift(prev.shifts);
      return mid ? { ...prev, shifts: [...prev.shifts, mid] } : prev;
    });

  const setShortName = (code: string, value: string) =>
    setDraft((prev) => ({ ...prev, shortNames: { ...prev.shortNames, [code]: value.replace(/\s+/g, ' ').slice(0, SHORT_NAME_MAX) } }));

  const applyShortTemplate = (kind: 'default' | 'hours') =>
    setDraft((prev) => ({ ...prev, shortNames: kind === 'hours' ? hourCodeShortNames(prev.shifts) : {} }));

  const deleteMid = (id: string) =>
    setDraft((prev) => {
      const manual: QuickManualMap = {};
      for (const [n, m] of Object.entries(prev.manual)) {
        manual[n] = Object.fromEntries(Object.entries(m).filter(([, c]) => c.code !== id));
      }
      const prevLast = Object.fromEntries(Object.entries(prev.prevLast).filter(([, v]) => v !== id));
      const shortNames = { ...prev.shortNames };
      delete shortNames[id];
      return { ...prev, shifts: removeShift(prev.shifts, id), manual, prevLast, shortNames };
    });

  /* ---------------- actions ---------------- */

  const scrollToMatrix = () =>
    setTimeout(() => document.getElementById('hizli-cizelge')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);

  const showBlank = () => {
    const problem = validateQuickSettings(settings);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setDraft((prev) => ({ ...prev, matrixShown: true }));
    scrollToMatrix();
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

  /** "Örnek Veri ile Doldur": names, an ara vardiya chain, a few izin/rapor cells, then the list. */
  const fillSample = () => {
    const r = periodFromStart('month', currentMonthRange().start);
    const sampleDates = listDates(r.start, r.end);
    const shifts = sampleShifts();
    const manual = sampleManual(SAMPLE_NAMES, sampleDates);
    const s: QuickSettings = { names: SAMPLE_NAMES, startDate: r.start, endDate: r.end, period: 'month', shifts, prevLast: {}, maxAlternate: null, maxDaysOff: null };
    const res = generateQuickList(s, manual);
    rememberQuickList(res);
    setDraft({
      ...defaultDraft(),
      namesRaw: SAMPLE_NAMES.join(', '),
      period: 'month',
      startDate: r.start,
      endDate: r.end,
      shifts,
      title: 'Örnek Vardiya Listesi',
      shortNames: {},
      maxDaysOff: null,
      maxOvertimeGap: null,
      manual,
      matrixShown: true,
      result: res,
    });
    setError('');
    scrollToMatrix();
  };

  // Opened from the home page's "Örnek Veri ile Doldur" button.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(QUICK_LIST_SAMPLE_FLAG)) {
        sessionStorage.removeItem(QUICK_LIST_SAMPLE_FLAG);
        fillSample();
      }
    } catch {
      // sessionStorage unavailable
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearAuto = () => setDraft((prev) => ({ ...prev, result: null }));

  /* ---------------- matrix editing: stamps, multi-select, row copy, undo ---------------- */

  type Stamp = QuickCode | 'CLEAR';
  const [stamp, setStamp] = useState<Stamp | null>(null);
  const [multi, setMulti] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [anchor, setAnchor] = useState<{ p: number; d: number } | null>(null);
  const [rowClip, setRowClip] = useState<{ name: string; cells: (QuickCell | null)[] } | null>(null);
  const [undoStack, setUndoStack] = useState<{ manual: QuickManualMap; result: QuickListResult | null; label: string }[]>([]);
  const [flash, setFlash] = useState('');
  const drag = useRef<{ p: number; d: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const keyOf = (p: number, d: number) => `${p}:${d}`;
  const parseKey = (k: string) => {
    const [p, d] = k.split(':').map(Number);
    return { p, d };
  };
  const rectKeys = (a: { p: number; d: number }, b: { p: number; d: number }) => {
    const out: string[] = [];
    for (let p = Math.min(a.p, b.p); p <= Math.max(a.p, b.p); p++)
      for (let d = Math.min(a.d, b.d); d <= Math.max(a.d, b.d); d++) out.push(keyOf(p, d));
    return out;
  };
  const say = (msg: string) => {
    setFlash(msg);
    window.setTimeout(() => setFlash((m) => (m === msg ? '' : m)), 2500);
  };

  /** Writes or removes many manual cells as one undoable step. */
  const applyMany = (targets: { name: string; date: string; cell: QuickCell | null }[], label: string) => {
    if (targets.length === 0) return;
    const prev = draft;
    const manual: QuickManualMap = { ...prev.manual };
    const touched = new Set<string>();
    for (const t of targets) {
      if (!touched.has(t.name)) {
        manual[t.name] = { ...(manual[t.name] ?? {}) };
        touched.add(t.name);
      }
      if (t.cell) manual[t.name][t.date] = { ...t.cell, manual: true };
      else delete manual[t.name][t.date];
    }
    const res = prev.result && JSON.stringify(prev.result.settings) === settingsKey ? refreshQuickResult(prev.result, manual) : prev.result;
    setUndoStack((st) => [...st.slice(-29), { manual: prev.manual, result: prev.result, label }]);
    setDraft({ ...prev, manual, result: res });
  };

  const undo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setUndoStack(undoStack.slice(0, -1));
    setDraft((prev) => ({ ...prev, manual: last.manual, result: last.result }));
    say(`Geri alındı: ${last.label}`);
  };

  const stampCell = (st: Stamp): QuickCell | null => (st === 'CLEAR' ? null : { code: st });
  const stampLabel = (st: Stamp) =>
    st === 'CLEAR' ? 'Temizle' : st === 'Yİ' ? 'İzin' : st === 'R' ? 'Rapor' : st === 'B' ? 'Boş' : shiftById.get(st)?.label ?? st;

  const applyStamp = (keys: string[], st: Stamp) => {
    const targets = keys
      .map(parseKey)
      .filter(({ p, d }) => names[p] !== undefined && dates[d] !== undefined)
      .map(({ p, d }) => ({ name: names[p], date: dates[d], cell: stampCell(st) }));
    applyMany(targets, `${stampLabel(st)} (${targets.length} hücre)`);
  };

  const clearSelection = () => setSelected(new Set());

  const onStampButton = (st: Stamp) => {
    if (selected.size > 0) {
      applyStamp([...selected], st);
      say(`${stampLabel(st)} ${selected.size} hücreye uygulandı.`);
      clearSelection();
      return;
    }
    setStamp((cur) => (cur === st ? null : st));
  };

  const sourceRow = (): number | null => {
    const rows = new Set([...selected].map((k) => parseKey(k).p));
    if (rows.size === 1) return [...rows][0];
    return anchor ? anchor.p : null;
  };

  const copyRow = () => {
    const p = sourceRow();
    if (p === null || !matrix[p]) return;
    // Copied as shown (blank days too), so the pasted row looks exactly the same.
    const cellsCopy = matrix[p].map((c) => (c.code === 'NOT' ? { code: c.code, note: c.note } : { code: c.code }));
    setRowClip({ name: names[p], cells: cellsCopy });
    say(`${names[p]} satırı kopyalandı.`);
  };

  const pasteRow = () => {
    if (!rowClip) return;
    const rows = new Set([...selected].map((k) => parseKey(k).p));
    if (rows.size === 0 && anchor) rows.add(anchor.p);
    const targets: { name: string; date: string; cell: QuickCell | null }[] = [];
    rows.forEach((p) => {
      if (!names[p] || names[p] === rowClip.name) return;
      dates.forEach((date, d) => targets.push({ name: names[p], date, cell: rowClip.cells[d] ?? null }));
    });
    if (targets.length === 0) {
      say('Yapıştırmak için başka bir kişinin satırından hücre seçin.');
      return;
    }
    applyMany(targets, `Satır yapıştırma (${rows.size} kişi)`);
    say(`${rowClip.name} satırı ${rows.size} kişiye yapıştırıldı.`);
    clearSelection();
  };

  const handleCellClick = (p: number, d: number) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    const k = keyOf(p, d);
    setAnchor({ p, d });
    if (multi) {
      setSelected((cur) => {
        const next = new Set(cur);
        if (next.has(k)) next.delete(k);
        else next.add(k);
        return next;
      });
      return;
    }
    if (stamp) {
      applyStamp([k], stamp);
      return;
    }
    clearSelection();
    openEditor(names[p], dates[d]);
  };

  const handleCellPointerDown = (e: React.PointerEvent, p: number, d: number) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.shiftKey && anchor) {
      e.preventDefault();
      const keys = rectKeys(anchor, { p, d });
      suppressClick.current = true;
      if (stamp) applyStamp(keys, stamp);
      else setSelected(new Set(keys));
      return;
    }
    drag.current = { p, d, moved: false };
  };

  const handleCellPointerEnter = (p: number, d: number) => {
    const g = drag.current;
    if (!g) return;
    if (g.p !== p || g.d !== d) g.moved = true;
    if (g.moved) setSelected(new Set(rectKeys(g, { p, d })));
  };

  // Latest handlers for window listeners (pointerup ends a drag, keyboard shortcuts).
  const live = useRef({ stamp, selected, applyStamp, undo, copyRow, pasteRow, clearSelection, editingOpen: false });
  live.current = { stamp, selected, applyStamp, undo, copyRow, pasteRow, clearSelection, editingOpen: Boolean(editing) };

  useEffect(() => {
    const onUp = () => {
      const g = drag.current;
      drag.current = null;
      if (!g || !g.moved) return;
      suppressClick.current = true;
      setAnchor({ p: g.p, d: g.d });
      const { stamp: st, selected: sel, applyStamp: apply, clearSelection: clear } = live.current;
      if (st && sel.size > 0) {
        apply([...sel], st);
        clear();
      }
      // a click may not follow if the pointer left the table
      window.setTimeout(() => (suppressClick.current = false), 0);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && live.current.editingOpen) {
        setEditing(null);
        return;
      }
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (!document.getElementById('hizli-cizelge')) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'z' && !e.shiftKey) {
        e.preventDefault();
        live.current.undo();
      } else if (mod && k === 'c' && live.current.selected.size > 0 && !window.getSelection()?.toString()) {
        live.current.copyRow();
      } else if (mod && k === 'v' && live.current.selected.size > 0) {
        e.preventDefault();
        live.current.pasteRow();
      } else if (e.key === 'Escape') {
        if (live.current.editingOpen) {
          setEditing(null);
          return;
        }
        live.current.clearSelection();
        setStamp(null);
      }
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // A different list (names or dates) makes old selections meaningless.
  useEffect(() => {
    setSelected(new Set());
    setAnchor(null);
  }, [names.length, dates.length, draft.startDate]);

  const applyEdit = (cell: QuickCell | null) => {
    if (!editing) return;
    applyMany([{ name: editing.name, date: editing.date, cell }], 'Hücre düzenleme');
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
  const duplicateShorts = (() => {
    const seen = new Map<string, number>();
    for (const code of [...draft.shifts.map((x) => x.id), 'Nİ', 'B', 'Yİ', 'R']) {
      const t = shortNameOf(code, draft.shortNames).trim();
      if (t) seen.set(t, (seen.get(t) ?? 0) + 1);
    }
    return [...seen.entries()].filter(([, n]) => n > 1).map(([t]) => `“${t}”`);
  })();
  const dailyTotal = draft.shifts.reduce((a, s) => a + (Number.isFinite(s.count) ? s.count : 0), 0);

  const handleCopy = async () => {
    if (!result) return;
    const text = quickListToTsv(result, draft.shortNames);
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
    const url = URL.createObjectURL(quickListToCsvBlob(result, draft.shortNames));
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
    const html = quickListToPrintableHtml(result, draft.title.trim() || 'Vardiya Listesi', draft.shortNames);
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

  const editingCell = editing ? draft.manual[editing.name]?.[editing.date] : undefined;
  const editingDay = editing ? dayInfo(editing.date) : null;
  const summaryCols = result
    ? [...result.settings.shifts.map((s) => s.label), 'Nöbet', 'Mesai', 'Günaşırı', 'İzin', 'Rapor', 'H.sonu', 'Çalışılan', 'Zorunlu', 'Fazla çalışma']
    : [];

  return (
    <div className="w-full max-w-[1200px] mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-5 overflow-x-hidden">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-100 rounded-full px-2.5 py-1">
          <Zap className="w-3.5 h-3.5" /> Hesapsız · Ekipsiz · Tarayıcınızda çalışır
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Hızlı Liste Oluştur</h1>
        <p className="text-sm text-slate-600 max-w-[65ch]">
          Kişileri, dönemi ve vardiyaları yazın; boş çizelgede izin ve raporları işaretleyin, sonra "Çizelgeyi Oluştur" ile listeyi
          doldurun. Bilgiler yalnızca bu cihazda kalır.
        </p>
        <button
          type="button"
          onClick={fillSample}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline"
        >
          <Wand2 className="w-4 h-4" /> Örnek Veri ile Doldur
        </button>
      </header>

      {/* 1. Form */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-slate-800">Kişiler</span>
          <span className="block text-xs text-slate-500 mb-1">Virgülle ayırın ya da her satıra bir isim yazın (en fazla {QUICK_LIST_MAX_PEOPLE}).</span>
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

        {/* Shifts: hours, daily headcount and the next-day rule */}
        <fieldset className="min-w-0 space-y-3" data-testid="quick-shifts">
          <legend className="text-sm font-medium text-slate-800 mb-1">Vardiyalar</legend>
          <p className="text-xs text-slate-500 -mt-1">
            Her vardiya için saat aralığını ve o vardiyada her gün kaç kişi çalışacağını yazın. “Hafta sonu kişi” Cumartesi, Pazar ve
            resmî tatiller içindir; boş bırakılırsa hafta içi sayısı kullanılır. Hafta içi günlük ihtiyaç: <b>{dailyTotal} kişi</b>
            {names.length > 0 && dailyTotal > names.length && <span className="text-rose-700"> (kişi sayısından fazla)</span>}.
          </p>
          <div className="grid gap-3 lg:grid-cols-2">
            {draft.shifts.map((s) => (
              <div key={s.id} className="min-w-0 rounded-xl border border-slate-200 p-3 space-y-2.5" data-shift={s.id}>
                <div className="flex items-center gap-2">
                  <span
                    className="shrink-0 inline-flex items-center justify-center min-w-[2rem] h-7 px-1.5 rounded-md text-xs font-bold"
                    style={{ background: codeColor(draft.shifts, s.id).bg, color: codeColor(draft.shifts, s.id).fg }}
                  >
                    {s.id}
                  </span>
                  {s.kind === 'mid' ? (
                    <input
                      value={s.label}
                      onChange={(e) => updateShift(s.id, { label: e.target.value.slice(0, 24) || 'Ara' })}
                      className={`${fieldCls} font-medium`}
                      aria-label="Ara vardiya adı"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-slate-900">{s.label} vardiyası</span>
                  )}
                  <span className="ml-auto shrink-0 text-xs text-slate-500">{shiftHoursOf(s)} saat</span>
                  {s.kind === 'mid' && (
                    <button
                      type="button"
                      onClick={() => deleteMid(s.id)}
                      className="shrink-0 p-1.5 text-slate-500 hover:text-rose-700"
                      aria-label={`${s.label} vardiyasını kaldır`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="min-w-0">
                    <span className={labelCls}>Başlangıç</span>
                    <input type="time" value={s.start} onChange={(e) => updateShift(s.id, { start: e.target.value })} className={`${fieldCls} font-mono px-2`} required />
                  </label>
                  <label className="min-w-0">
                    <span className={labelCls}>Bitiş</span>
                    <input type="time" value={s.end} onChange={(e) => updateShift(s.id, { end: e.target.value })} className={`${fieldCls} font-mono px-2`} required />
                  </label>
                  <label className="min-w-0">
                    <span className={labelCls}>Kişi / gün</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={QUICK_LIST_MAX_PEOPLE}
                      value={Number.isFinite(s.count) ? s.count : ''}
                      onChange={(e) => updateShift(s.id, { count: Math.max(0, Math.min(QUICK_LIST_MAX_PEOPLE, Math.floor(Number(e.target.value) || 0))) })}
                      className={`${fieldCls} font-mono px-2`}
                      aria-label={`${s.label} kişi sayısı`}
                      required
                    />
                  </label>
                  <label className="min-w-0">
                    <span className={labelCls}>Hafta sonu kişi</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={QUICK_LIST_MAX_PEOPLE}
                      placeholder={String(Number.isFinite(s.count) ? s.count : '')}
                      value={typeof s.weekendCount === 'number' ? s.weekendCount : ''}
                      onChange={(e) =>
                        updateShift(s.id, {
                          weekendCount:
                            e.target.value === ''
                              ? null
                              : Math.max(0, Math.min(QUICK_LIST_MAX_PEOPLE, Math.floor(Number(e.target.value) || 0))),
                        })
                      }
                      className={`${fieldCls} font-mono px-2`}
                      aria-label={`${s.label} hafta sonu kişi sayısı`}
                      title="Cumartesi, Pazar ve resmî tatiller. Boş bırakılırsa hafta içi sayısı kullanılır."
                    />
                  </label>
                </div>
                <label className="block min-w-0">
                  <span className={labelCls}>Sonraki gün için özel durum var mı?</span>
                  <select
                    value={s.nextDay}
                    onChange={(e) => updateShift(s.id, { nextDay: e.target.value })}
                    className={fieldCls}
                    aria-label={`${s.label} sonrası sonraki gün`}
                  >
                    <option value="auto">Yok / Otomatik</option>
                    <option value="off">Boş Gün</option>
                    {draft.shifts.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ({shiftTimeText(t)})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block min-w-0 sm:max-w-[14rem]">
                  <span className={labelCls}>Kısa Ad / Etiket</span>
                  <input
                    value={shortNameOf(s.id, draft.shortNames)}
                    onChange={(e) => setShortName(s.id, e.target.value)}
                    maxLength={SHORT_NAME_MAX}
                    placeholder="Boş bırakılabilir"
                    className={`${fieldCls} font-mono`}
                    aria-label={`${s.label} kısa adı`}
                    data-short={s.id}
                  />
                </label>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addMid}
            disabled={draft.shifts.filter((s) => s.kind === 'mid').length >= QUICK_LIST_MAX_MID}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-teal-800 bg-white border border-dashed border-teal-400 hover:bg-teal-50 rounded-lg disabled:opacity-40"
          >
            <Plus className="w-4 h-4" /> Ara Vardiya Ekle
          </button>
        </fieldset>

        <fieldset className="min-w-0 rounded-lg border border-slate-200 p-3 space-y-2.5" data-testid="quick-short-names">
          <legend className="px-1 text-sm font-medium text-slate-800">Kısa Ad / Etiket</legend>
          <p className="text-xs text-slate-500">
            Çizelgede ve çıktılarda (Kopyala, Yazdır, PDF, CSV) görünecek kısa adlar. Vardiya kısa adları yukarıdaki kartlarda
            değiştirilir. Boş bırakılan kısa ad hücrede boş görünür; renk ve üzerine gelince çıkan açıklama türünü gösterir. Kurallar ve
            hesaplar kısa addan etkilenmez.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyShortTemplate('hours')}
              data-testid="short-template-hours"
              className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg"
            >
              Saat Kodu (8/16/24/Boş)
            </button>
            <button
              type="button"
              onClick={() => applyShortTemplate('default')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-teal-400 rounded-lg"
            >
              Varsayılan (G/N/A, Nİ, Boş)
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {SHORTABLE_SPECIALS.map(({ code, label }) => (
              <label key={code} className="min-w-0">
                <span className={labelCls}>{label}</span>
                <input
                  value={shortNameOf(code, draft.shortNames)}
                  onChange={(e) => setShortName(code, e.target.value)}
                  maxLength={SHORT_NAME_MAX}
                  placeholder="Boş bırakılabilir"
                  className={`${fieldCls} font-mono`}
                  aria-label={`${label} kısa adı`}
                  data-short={code}
                />
              </label>
            ))}
          </div>
          {duplicateShorts.length > 0 && (
            <p className="text-xs text-amber-800 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Aynı kısa ad birden fazla türde kullanılıyor: {duplicateShorts.join(', ')}. Çıktıda bu türler birbirinden ayırt edilemez.
            </p>
          )}
        </fieldset>

        <label className="block sm:max-w-md">
          <span className="text-sm font-medium text-slate-800">En fazla kaç gün arka arkaya günaşırı nöbet tutulacak?</span>
          <span className="block text-xs text-slate-500 mb-1">
            Nöbet: gece vardiyası ya da ertesi günü boş kalan vardiya. Boş bırakırsanız ya da 0 yazarsanız sınırsız sayılır.
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={31}
            placeholder="Sınırsız"
            value={draft.maxAlternate ?? ''}
            onChange={(e) => {
              const v = Math.floor(Number(e.target.value));
              set('maxAlternate', Number.isFinite(v) && v >= 1 ? Math.min(31, v) : null);
            }}
            className={`${fieldCls} font-mono sm:max-w-[10rem]`}
            data-testid="quick-max-alternate"
            aria-label="Arka arkaya en fazla günaşırı nöbet sayısı"
          />
        </label>

        <label className="block sm:max-w-md">
          <span className="text-sm font-medium text-slate-800">En fazla kaç gün boş kalınabilir?</span>
          <span className="block text-xs text-slate-500 mb-1">
            Nöbet izni / çıkışı dahil üst üste boş kalınabilecek en fazla gün. Boş bırakırsanız ya da 0 yazarsanız sınırsız sayılır;
            kişi sayıları yetmezse liste yine oluşturulur ve uyarı gösterilir.
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={31}
            placeholder="Sınırsız"
            value={draft.maxDaysOff ?? ''}
            onChange={(e) => {
              const v = Math.floor(Number(e.target.value));
              set('maxDaysOff', Number.isFinite(v) && v >= 1 ? Math.min(31, v) : null);
            }}
            className={`${fieldCls} font-mono sm:max-w-[10rem]`}
            data-testid="quick-max-days-off"
            aria-label="Üst üste en fazla boş gün sayısı"
          />
        </label>

        <label className="block sm:max-w-md">
          <span className="text-sm font-medium text-slate-800">En fazla fazla mesai farkı (saat)</span>
          <span className="block text-xs text-slate-500 mb-1">
            Fazla mesai = çalışılan − zorunlu saat (izin ve rapor zorunlu saatten düşülür). Kişiler arasındaki fark bu sınıra çekilmeye
            çalışılır. Boş bırakırsanız ya da 0 yazarsanız otomatik (esnek) çalışır: hedef en uzun bir vardiyanın saatidir.
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={200}
            placeholder="Otomatik"
            value={draft.maxOvertimeGap ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              set('maxOvertimeGap', Number.isFinite(v) && v > 0 ? Math.min(200, v) : null);
            }}
            className={`${fieldCls} font-mono sm:max-w-[10rem]`}
            data-testid="quick-max-ot-gap"
            aria-label="En fazla fazla mesai farkı (saat)"
          />
        </label>

        {names.length > 0 && ruleShifts.length > 0 && (
          <fieldset className="min-w-0 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 space-y-2" data-testid="quick-prev-last">
            <legend className="px-1 text-sm font-medium text-slate-800">
              Önceki dönemin son günü ({fmtDate(addDay(draft.startDate, -1))}) bu vardiyalarda çalışan var mı?
            </legend>
            <p className="text-xs text-slate-600">
              Seçtiğiniz kişiye {fmtDate(draft.startDate)} günü o vardiyanın sonraki gün kuralı uygulanır.
              {draft.prevLastFromHistory && ' Bu cihazda hazırlanan önceki listeden otomatik dolduruldu.'}
            </p>
            {ruleShifts.map((s) => (
              <div key={s.id} className="space-y-1">
                <div className="text-xs font-medium text-slate-700">
                  {s.label} ({shiftTimeText(s)}) → ertesi gün: {nextDayText(draft.shifts, s.nextDay)}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {names.map((n) => {
                    const on = draft.prevLast[n] === s.id;
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={on}
                        onClick={() => togglePrevLast(n, s.id)}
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
              </div>
            ))}
          </fieldset>
        )}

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
        <section id="hizli-cizelge" className="bg-white border border-slate-200 rounded-2xl scroll-mt-20 min-w-0">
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
                    <Download className="w-4 h-4" /> Tabloyu İndir (CSV)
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

          {/* Stamp / brush bar: stays visible while the page scrolls */}
          <div
            className="sticky top-16 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-6 py-2 space-y-1.5"
            data-testid="quick-stamp-bar"
          >
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="toolbar" aria-label="Damga çubuğu">
              <Paintbrush className="w-4 h-4 text-slate-500 shrink-0" aria-hidden />
              {(
                [
                  { st: 'Yİ', text: 'İzin' },
                  { st: 'R', text: 'Rapor' },
                  { st: 'B', text: 'Boş' },
                  ...draft.shifts.map((x) => ({ st: x.id, text: x.label })),
                  { st: 'CLEAR', text: 'Temizle' },
                ] as { st: Stamp; text: string }[]
              ).map(({ st, text }) => {
                const col = st === 'CLEAR' ? { bg: '#ffffff', fg: '#334155' } : codeColor(draft.shifts, st);
                const on = stamp === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={on}
                    data-stamp={st}
                    onClick={() => onStampButton(st)}
                    title={
                      (st === 'CLEAR' ? 'Elle girilen hücreyi siler; otomatik hücreler yeniden oluşturmada dolar. ' : '') +
                      (selected.size > 0 ? `Seçili ${selected.size} hücreye uygula` : on ? 'Damgayı bırak' : 'Damgayı seç, hücrelere dokunarak uygula')
                    }
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                      on ? 'ring-2 ring-offset-1 ring-teal-700 border-teal-700' : 'border-slate-200 hover:border-teal-400'
                    }`}
                    style={{ background: col.bg, color: col.fg }}
                  >
                    {st === 'CLEAR' && <Eraser className="w-3.5 h-3.5" />}
                    {text}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                aria-pressed={multi}
                onClick={() => {
                  setMulti((m) => !m);
                  if (multi) clearSelection();
                }}
                data-testid="quick-multi-toggle"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-medium ${
                  multi ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                }`}
              >
                <MousePointerSquareDashed className="w-3.5 h-3.5" /> Çoklu Seç{multi ? ': açık' : ''}
              </button>
              <button
                type="button"
                onClick={copyRow}
                disabled={sourceRow() === null}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-teal-400 disabled:opacity-40"
              >
                <Copy className="w-3.5 h-3.5" /> Satırı Kopyala
              </button>
              <button
                type="button"
                onClick={pasteRow}
                disabled={!rowClip || (selected.size === 0 && !anchor)}
                title={rowClip ? `${rowClip.name} satırını seçili kişilere yapıştır` : 'Önce bir satır kopyalayın'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-teal-400 disabled:opacity-40"
              >
                <ClipboardPaste className="w-3.5 h-3.5" /> Satıra Yapıştır
              </button>
              <button
                type="button"
                onClick={undo}
                disabled={undoStack.length === 0}
                data-testid="quick-undo"
                title={undoStack.length ? `Geri al: ${undoStack[undoStack.length - 1].label}` : 'Geri alınacak işlem yok'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-teal-400 disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" /> Geri Al{undoStack.length ? ` (${undoStack.length})` : ''}
              </button>
              {selected.size > 0 && (
                <button type="button" onClick={clearSelection} className="px-2 py-1.5 text-slate-600 hover:underline">
                  Seçimi temizle ({selected.size})
                </button>
              )}
              <span className="text-slate-500 min-w-0" aria-live="polite">
                {flash ||
                  (selected.size > 0
                    ? `${selected.size} hücre seçili: bir damgaya dokunun.`
                    : stamp
                      ? `“${stampLabel(stamp)}” damgası seçili: hücreye dokunun ya da sürükleyin.`
                      : multi
                        ? 'Hücrelere dokunarak seçin, sonra bir damgaya basın.'
                        : 'Damga seçin ya da sürükleyerek / Shift+Tık ile aralık seçin.')}
              </span>
            </div>
          </div>

          {/* Scrolls both ways; names and dates stay pinned. */}
          <div
            className="max-h-[65vh] overflow-auto overscroll-contain"
            role="region"
            aria-label="Çizelge (yatay ve dikey kaydırılabilir)"
            tabIndex={0}
            data-testid="quick-matrix"
          >
            <table className="text-xs border-separate border-spacing-0 select-none">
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
                  {summaryCols.map((h) => (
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
                        const col = codeColor(draft.shifts, cell.code);
                        const isSel = selected.has(keyOf(p, d));
                        return (
                          <td key={dates[d]} className="p-0 border-b border-slate-100">
                            <button
                              type="button"
                              onClick={() => handleCellClick(p, d)}
                              onPointerDown={(e) => handleCellPointerDown(e, p, d)}
                              onPointerEnter={() => handleCellPointerEnter(p, d)}
                              aria-pressed={isSel || undefined}
                              data-p={p}
                              data-d={d}
                              title={`${name} · ${fmtDate(dates[d])}${cell.code ? ` · ${cell.code === 'NOT' ? cell.note : codeLabel(draft.shifts, cell.code)}` : ''}${isManual ? ' (elle)' : cell.forced ? ' (sonraki gün kuralı)' : ''}`}
                              data-code={cell.code}
                              className={`relative w-full min-w-[2.6rem] h-9 px-0.5 text-[11px] font-semibold truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                days[d].weekendLike && !cell.code ? 'bg-rose-50/40' : ''
                              } ${cell.forced ? 'italic' : ''} ${isSel ? 'ring-2 ring-inset ring-indigo-600' : ''} ${
                                stamp ? 'cursor-copy' : 'cursor-pointer'
                              }`}
                              style={isSel ? { background: '#e0e7ff', color: '#1e1b4b' } : cell.code ? { background: col.bg, color: col.fg } : undefined}
                            >
                              {cell.code ? (
                                cellText(cell, draft.shortNames) || <span className="sr-only">{codeLabel(draft.shifts, cell.code)}</span>
                              ) : (
                                <span className="text-slate-300">·</span>
                              )}
                              {isManual && <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-slate-900/60" aria-hidden />}
                            </button>
                          </td>
                        );
                      })}
                      {s && result && (
                        <>
                          {[
                            ...result.settings.shifts.map((sh) => s.counts[sh.id] ?? 0),
                            s.duty ?? 0,
                            s.mesai ?? 0,
                            s.alternate ?? 0,
                            s.leaveDays,
                            s.reportDays,
                            s.weekendDuties,
                            s.workedHours,
                            s.requiredHours,
                          ].map((v, i) => (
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
              {shiftLegendFor(result ? result.settings.shifts : draft.shifts, draft.shortNames)}
              {' · '}Noktalı hücreler elle girildi, eğik yazılanlar sonraki gün kuralından geldi.
            </p>
            <p>
              Zorunlu saat: hafta içi günler × {QUICK_DAILY_HOURS} saat (resmî tatiller düşülür, arifeler yarım gün; izin, rapor ve not
              günleri borçtan düşülür). Fazla çalışma = çalışılan − zorunlu.
            </p>
          </div>

          {/* Overtime summary that also reads well on a phone */}
          {result && (
            <div className="px-4 sm:px-6 py-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Kişi başı özet</h3>
              {result.balance && (
                <p className="text-xs text-slate-600 mb-2" data-testid="quick-balance">
                  Kişiler arası fark: nöbet <b className={result.balance.dutySpread > 1 ? 'text-amber-800' : 'text-emerald-700'}>{result.balance.dutySpread}</b>
                  {' · '}mesai <b className={result.balance.mesaiSpread > 1 ? 'text-amber-800' : 'text-emerald-700'}>{result.balance.mesaiSpread}</b>
                  {' · '}günaşırı <b className={result.balance.alternateSpread > 1 ? 'text-amber-800' : 'text-emerald-700'}>{result.balance.alternateSpread}</b>
                  {typeof result.balance.overtimeSpread === 'number' && (
                    <>
                      {' · '}fazla mesai <b data-testid="quick-ot-spread">{String(result.balance.overtimeSpread).replace('.', ',')} sa</b>
                      {typeof result.balance.overtimeRung === 'number' && (
                        <span data-testid="quick-ot-rung">
                          {' '}(basamak {result.balance.overtimeRung} sa
                          {result.balance.overtimeLimit ? ` / sınır ${result.balance.overtimeLimit} sa` : ' / otomatik'})
                        </span>
                      )}
                      {(result.balance.belowOwed ?? 0) > 0 && (
                        <> · zorunlu saatin altında <b className="text-amber-800">{result.balance.belowOwed} kişi</b></>
                      )}
                    </>
                  )}
                  {result.balance.offViolations > 0 && <> · boş gün sınırı aşımı <b className="text-amber-800">{result.balance.offViolations}</b></>}
                  <span className="text-slate-500"> (izin ve rapor zorunlu saatten düşülür; fazla mesai = çalışılan − zorunlu)</span>
                </p>
              )}
              <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {result.summary.map((s) => (
                  <li
                    key={s.name}
                    className={`text-xs border rounded-lg px-3 py-1.5 min-w-0 ${s.balanceNote ? 'border-amber-300 bg-amber-50/60' : 'border-slate-100'}`}
                    data-person-summary={s.name}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-800 font-medium">{s.name}</span>
                      <span className="shrink-0 font-mono tabular-nums text-slate-600">
                        {s.workedHours} / {s.requiredHours} sa ·{' '}
                        <b className={s.overtime > 0 ? 'text-amber-800' : s.overtime < 0 ? 'text-rose-700' : 'text-emerald-700'}>
                          {formatSigned(s.overtime)} sa
                        </b>
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-500">
                      {s.duty ?? 0} nöbet · {s.mesai ?? 0} mesai · {s.alternate ?? 0} günaşırı
                      {s.workableDays ? ` · ${(s.workedHours / s.workableDays).toFixed(1).replace('.', ',')} sa/çalışılabilir gün` : ''}
                    </div>
                    {s.balanceNote && (
                      <div className="text-amber-800 flex items-start gap-1">
                        <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                        Dengesiz: {s.balanceNote}
                      </div>
                    )}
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
            className="w-full sm:w-[400px] bg-white rounded-t-2xl sm:rounded-2xl p-4 space-y-3 shadow-xl max-h-[85vh] overflow-y-auto"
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
              {[
                ...SPECIAL_OPTIONS,
                ...draft.shifts.map((s) => ({
                  code: s.id,
                  label: `${s.label} ${shiftTimeText(s)}`,
                  hint: s.nextDay === 'auto' ? 'Bu vardiya sabit kalsın' : `Ertesi gün: ${nextDayText(draft.shifts, s.nextDay)}`,
                })),
              ].map((o) => {
                const col = codeColor(draft.shifts, o.code);
                return (
                  <button
                    key={o.code}
                    type="button"
                    onClick={() => applyEdit({ code: o.code })}
                    className={`text-left px-3 py-2 rounded-lg border text-sm ${
                      editingCell?.code === o.code ? 'border-teal-600 ring-2 ring-teal-600/20' : 'border-slate-200 hover:border-teal-400'
                    }`}
                    style={{ background: col.bg, color: col.fg }}
                  >
                    <div className="font-semibold truncate">{o.label}</div>
                    <div className="text-[10px] opacity-80 leading-tight">{o.hint}</div>
                  </button>
                );
              })}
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

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  SlidersHorizontal,
  Upload,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { dailyFullHours, DEFAULT_WEEKLY_HOURS, getCalendarBounds } from '../utils/calendar';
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
  generateQuickAlternative,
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
  QUICK_LIST_DRAFT_KEY,
  quickStore,
  QUICK_LIST_MAX_MID,
  QUICK_LIST_MAX_PEOPLE,
  QUICK_LIST_SAMPLE_FLAG,
  QuickCell,
  QuickCode,
  quickListToCsvBlob,
  quickListToPrintableHtml,
  quickListToTsv,
  QuickLeave,
  QuickLeaveCount,
  QuickLeaveType,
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
import { GridEditToolbar, SELECTED_CELL_STYLE, useGridEditing } from './GridEditing';
import { HoursSummaryCells, HoursSummaryHead } from './HoursSummary';
import { AdSlot } from './AdSlot';
import { DayKuraPanel, KuraCandidate } from './DayKuraPanel';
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
  /** Called only when the user presses "Bu Listeyi Ekibe Taşı" */
  onExportToTeam: (result: QuickListResult) => void;
  /** Explains what the move button does in this context */
  exportHint: string;
  /** Public site only: reserve the ad spots below the form and below the list (off unless VITE_AD_SLOTS=on). */
  showAdSlots?: boolean;
}

/** "Özel Durum": kişi ya yalnızca bir vardiyaya kısıtlanır ya da part-time hedef saate sahip olur. */
interface SpecialStatus {
  restrictShift?: string;
  partTime?: { period: 'weekly' | 'monthly'; hours: number };
}

interface Draft {
  namesRaw: string;
  period: SchedulePeriod;
  startDate: string;
  endDate: string;
  shifts: QuickShift[];
  /** "Haftalık zorunlu çalışma süresi" (saat); varsayılan 40. Günlük zorunlu saat = /5. */
  weeklyHours: number;
  /** name → shift worked on the day before the first day (previous list's last day) */
  prevLast: Record<string, string>;
  /** prevLast was filled from a list made earlier on this device */
  prevLastFromHistory: boolean;
  /** name → haftalık izin ({count:1|2, type:'weekday'|'weekend'|'random'}); eksik = rastgele */
  leaveModes: Record<string, QuickLeave>;
  /** name → "Özel Durum": sadece bir vardiya ya da part-time hedef saat; eksik = normal */
  special: Record<string, SpecialStatus>;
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
    weeklyHours: DEFAULT_WEEKLY_HOURS,
    prevLast: {},
    prevLastFromHistory: false,
    leaveModes: {},
    special: {},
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


function loadDraft(): Draft {
  try {
    // This visit only: nothing is restored from localStorage or from an earlier session.
    const raw = quickStore.get(QUICK_LIST_DRAFT_KEY);
    const source: Partial<Draft> | null = raw ? (JSON.parse(raw) as Partial<Draft>) : null;
    if (source) {
      const parsed: Draft = { ...defaultDraft(), ...Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined)) };
      if (parsed.result && !Array.isArray(parsed.result.settings?.shifts)) parsed.result = null;
      if (!isSchedulePeriod(parsed.period)) parsed.period = 'month';
      if (!Array.isArray(parsed.shifts) || parsed.shifts.length === 0) parsed.shifts = defaultQuickShifts();
      if (!parsed.prevLast || typeof parsed.prevLast !== 'object') parsed.prevLast = {};
      if (!parsed.leaveModes || typeof parsed.leaveModes !== 'object') parsed.leaveModes = {};
      if (!parsed.special || typeof parsed.special !== 'object') parsed.special = {};
      if (!parsed.shortNames || typeof parsed.shortNames !== 'object') parsed.shortNames = {};
      if (typeof parsed.weeklyHours !== 'number' || !(parsed.weeklyHours > 0)) parsed.weeklyHours = DEFAULT_WEEKLY_HOURS;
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

/** "Haftalık zorunlu çalışma süresi" hazır seçenekleri (saat). */
const WEEKLY_HOURS_PRESETS = [40, 45, 48];

/** "Haftalık izin günü sayısı" ve izin tipi seçenekleri (kişiye özel). */
const LEAVE_COUNT_OPTIONS: QuickLeaveCount[] = [1, 2, 'random'];
const LEAVE_COUNT_LABEL: Record<string, string> = { '1': '1 gün', '2': '2 gün', random: 'Rastgele' };
const parseLeaveCount = (v: string): QuickLeaveCount => (v === 'random' ? 'random' : v === '2' ? 2 : 1);
const LEAVE_TYPE_OPTIONS: { id: QuickLeaveType; label: string; hint: string }[] = [
  { id: 'random', label: 'Rastgele', hint: 'Sabit gün zorlamadan aylık dengeye göre dağıt' },
  { id: 'weekday', label: 'Hafta içi', hint: 'İzin günleri hafta içine (Pzt–Cum) gelir' },
  { id: 'weekend', label: 'Hafta sonu', hint: 'İzin günleri hafta sonuna (Cmt–Paz) gelir' },
];
const DEFAULT_LEAVE: QuickLeave = { count: 1, type: 'random' };

export const QuickListPage: React.FC<QuickListPageProps> = ({ onExportToTeam, exportHint, showAdSlots = false }) => {
  const bounds = getCalendarBounds();
  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<{ name: string; date: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  // Çizelgede gün başlığına tıklanınca kura panelini o güne açmak için istek.
  const [kuraReq, setKuraReq] = useState<{ day: string; nonce: number } | null>(null);
  const namesRef = useRef<HTMLTextAreaElement>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((prev) => ({ ...prev, [key]: value }));

  const updateLeave = (name: string, patch: Partial<QuickLeave>) =>
    setDraft((prev) => {
      const cur = prev.leaveModes[name] ?? DEFAULT_LEAVE;
      const nextLeave: QuickLeave = { ...cur, ...patch };
      const next = { ...prev.leaveModes };
      // Keep the entry whenever it differs from the default so the chosen day count
      // persists even while the type is Rastgele (the engine ignores random anyway).
      if (nextLeave.type === 'random' && nextLeave.count === 1) delete next[name];
      else next[name] = nextLeave;
      return { ...prev, leaveModes: next };
    });
  const setSpecial = (name: string, value: SpecialStatus | null) =>
    setDraft((prev) => {
      const next = { ...prev.special };
      if (!value || (!value.restrictShift && !value.partTime)) delete next[name];
      else next[name] = value;
      return { ...prev, special: next };
    });
  const setAllLeaveType = (type: QuickLeaveType) =>
    setDraft((prev) => {
      if (type === 'random') return { ...prev, leaveModes: {} };
      const next: Record<string, QuickLeave> = {};
      for (const n of parseNames(prev.namesRaw)) next[n] = { count: prev.leaveModes[n]?.count ?? 1, type };
      return { ...prev, leaveModes: next };
    });

  useEffect(() => {
    // sessionStorage: survives a reload in this tab, gone in a new session.
    quickStore.set(QUICK_LIST_DRAFT_KEY, JSON.stringify(draft));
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
    const leaveModes = Object.fromEntries(
      Object.entries(draft.leaveModes).filter(([n, lv]) => names.includes(n) && lv && lv.type !== 'random')
    );
    // "Özel Durum" → per-person arrays aligned to names (invalid/removed shift ids dropped).
    const validShift = (id?: string) => (id && draft.shifts.some((s) => s.id === id) ? id : null);
    const restrictShift = names.map((n) => validShift(draft.special[n]?.restrictShift));
    const partTime = names.map((n) => draft.special[n]?.partTime ?? null);
    const hasSpecial = restrictShift.some(Boolean) || partTime.some(Boolean);
    return {
      names,
      startDate: draft.startDate,
      endDate: draft.endDate,
      period: draft.period,
      shifts: draft.shifts,
      weeklyHours: draft.weeklyHours,
      prevLast,
      maxAlternate: draft.maxAlternate,
      maxDaysOff: draft.maxDaysOff,
      maxOvertimeGap: draft.maxOvertimeGap,
      leaveModes,
      ...(hasSpecial ? { restrictShift, partTime } : {}),
    };
  }, [names, draft.period, draft.prevLast, draft.leaveModes, draft.special, draft.weeklyHours, draft.startDate, draft.endDate, draft.shifts, draft.maxAlternate, draft.maxDaysOff, draft.maxOvertimeGap]);
  const settingsKey = JSON.stringify(settings);

  // A generated list only stays on screen while its settings are unchanged.
  const result = draft.result && JSON.stringify(draft.result.settings) === settingsKey ? draft.result : null;
  const dates = useMemo(() => listDates(draft.startDate, draft.endDate), [draft.startDate, draft.endDate]);
  const days = useMemo(() => dates.map((d) => dayInfo(d, dailyFullHours(draft.weeklyHours))), [dates, draft.weeklyHours]);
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
    const apply = () => setDraft((prev) => ({ ...prev, matrixShown: true, result: res }));
    if (draft.result) ed.commit('Yeniden oluştur', apply);
    else apply();
    setCopied(false);
  };

  /** "Örnek Veri ile Doldur": names, an ara vardiya chain, a few izin/rapor cells, then the list. */
  const fillSample = () => {
    const r = periodFromStart('month', currentMonthRange().start);
    const sampleDates = listDates(r.start, r.end);
    const shifts = sampleShifts();
    const manual = sampleManual(SAMPLE_NAMES, sampleDates);
    const s: QuickSettings = { names: SAMPLE_NAMES, startDate: r.start, endDate: r.end, period: 'month', shifts, prevLast: {}, maxAlternate: null, maxDaysOff: null, maxOvertimeGap: null };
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

  /* ---------------- matrix editing: the shared stamps / selection / row copy / undo ---------------- */

  type Stamp = QuickCode | 'CLEAR';
  type Snap = { manual: QuickManualMap; result: QuickListResult | null };
  const draftRef = useRef(draft);
  draftRef.current = draft;

  /** Writes or removes many manual cells (no undo step: the caller records one). */
  const writeManual = (targets: { name: string; date: string; cell: QuickCell | null }[]) => {
    if (targets.length === 0) return;
    const prev = draftRef.current;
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
    const next = { ...prev, manual, result: res };
    draftRef.current = next;
    setDraft(next);
  };

  const stampLabel = (st: Stamp) =>
    st === 'CLEAR' ? 'Temizle' : st === 'Yİ' ? 'İzin' : st === 'R' ? 'Rapor' : st === 'B' ? 'Boş' : shiftById.get(st)?.label ?? st;

  const ed = useGridEditing<QuickCell, Snap>({
    rows: names.length,
    cols: dates.length,
    scopeId: 'hizli-cizelge',
    rowName: (r) => names[r],
    stampLabel,
    stampValue: (st) => (st === 'CLEAR' ? null : { code: st }),
    // Copied as shown (blank days too), so the pasted row looks exactly the same.
    readRow: (r) => (matrix[r] ?? []).map((c) => (c.code === 'NOT' ? { code: c.code, note: c.note } : { code: c.code })),
    write: (updates) =>
      writeManual(updates.filter((u) => names[u.r] !== undefined && dates[u.c] !== undefined).map((u) => ({ name: names[u.r], date: dates[u.c], cell: u.value }))),
    snapshot: () => ({ manual: draftRef.current.manual, result: draftRef.current.result }),
    restore: (snap) => setDraft((prev) => ({ ...prev, manual: snap.manual, result: snap.result })),
    onOpen: ({ r, c }) => openEditor(names[r], dates[c]),
    editorOpen: Boolean(editing),
    onCloseEditor: () => setEditing(null),
    resetKey: draft.startDate,
  });
  const { stamp } = ed;
  const applyMany = (targets: { name: string; date: string; cell: QuickCell | null }[], label: string) => {
    if (targets.length) ed.commit(label, () => writeManual(targets));
  };

  /** "Çizelgeyi Yenile": another valid version (manual cells and hard rules kept); undo goes back. */
  const [refreshing, setRefreshing] = useState(false);
  const refreshSchedule = () => {
    const shown = draftRef.current.result;
    if (!shown || JSON.stringify(shown.settings) !== settingsKey) {
      generate();
      return;
    }
    setRefreshing(true);
    window.setTimeout(() => {
      const alt = generateQuickAlternative(settings, draftRef.current.manual, shown);
      setRefreshing(false);
      if (!alt) {
        ed.say('Kuralları bozmadan farklı bir ihtimal bulunamadı; çizelge aynı kaldı.');
        return;
      }
      ed.commit('Çizelgeyi Yenile', () => {
        rememberQuickList(alt);
        setDraft((prev) => ({ ...prev, result: alt }));
      });
      const changed = alt.cells.reduce((a, row, p) => a + row.filter((c, d) => c.code !== shown.cells[p]?.[d]?.code).length, 0);
      ed.say(`Yeni ihtimal: ${changed} hücre değişti. Geri Al ile önceki çizelgeye dönebilirsiniz.`);
    }, 30);
  };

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

  /** Back to the form (people, period, labels and rules); the list stays as it is. */
  const editRules = () => {
    const form = document.getElementById('hizli-form');
    // An instant jump: a smooth scroll over a long list is slow and can be cut short.
    form?.scrollIntoView({ behavior: 'auto', block: 'start' });
    namesRef.current?.focus({ preventScroll: true });
  };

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
  const editingDay = editing ? dayInfo(editing.date, dailyFullHours(draft.weeklyHours)) : null;
  // Beside each person only Zorunlu · Çalışılan · Fazla Mesai (same component as the
  // team schedule); shift, nöbet, izin … counts are never rendered.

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
      <section id="hizli-form" className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 scroll-mt-20" data-testid="quick-form">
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

        {names.length > 0 && (
          <details className="min-w-0 rounded-lg border border-slate-200 p-3">
            <summary className="text-sm font-medium text-slate-800 cursor-pointer select-none">
              Haftalık izin günü sayısı ve izin tipi (kişiye özel)
              <span className="ml-1 text-xs font-normal text-slate-500">— isteğe bağlı, varsayılan Rastgele</span>
            </summary>
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500">Tümüne tip uygula:</span>
                {LEAVE_TYPE_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    title={o.hint}
                    onClick={() => setAllLeaveType(o.id)}
                    className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:border-teal-400"
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {names.map((n) => {
                  const lv = draft.leaveModes[n] ?? DEFAULT_LEAVE;
                  const selectCls =
                    'px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 cursor-pointer';
                  return (
                    <div key={n} className="flex flex-wrap items-center gap-2 py-1.5">
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{n}</span>
                      <select
                        value={String(lv.count)}
                        onChange={(e) => updateLeave(n, { count: parseLeaveCount(e.target.value) })}
                        className={selectCls}
                        aria-label={`${n} haftalık izin günü sayısı`}
                        title="Haftalık izin günü sayısı"
                      >
                        {LEAVE_COUNT_OPTIONS.map((c) => (
                          <option key={String(c)} value={String(c)}>
                            {LEAVE_COUNT_LABEL[String(c)]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={lv.type}
                        onChange={(e) => updateLeave(n, { type: e.target.value as QuickLeaveType })}
                        className={selectCls}
                        aria-label={`${n} izin tipi`}
                        title="İzin tipi"
                      >
                        {LEAVE_TYPE_OPTIONS.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Haftalık izin günü sayısı 1 gün, 2 gün ya da Rastgele’dir (Rastgele = haftadan haftaya 1–2 gün değişir). Hafta içi = izin Pazartesi–Cuma’ya; Hafta sonu = Cumartesi–Pazar’a gelir. İzin tipi Rastgele = sabit gün zorlamadan aylık dengeye göre (gün sayısı etkisizdir). İzin günleri “Hİ” olarak işaretlenir; hafta içi izinde o günün zorunlu saati kişinin borcundan düşülür, yıllık izin hafta sonu/tatil 0 saat kuralıyla çakışmaz.
              </p>
            </div>
          </details>
        )}

        {names.length > 0 && (
          <details className="min-w-0 rounded-lg border border-slate-200 p-3">
            <summary className="text-sm font-medium text-slate-800 cursor-pointer select-none">
              Özel durum (kişiye özel)
              <span className="ml-1 text-xs font-normal text-slate-500">— isteğe bağlı: sadece bir vardiya ya da part-time</span>
            </summary>
            <div className="mt-3 space-y-3">
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {names.map((n) => {
                  const sp = draft.special[n];
                  const selVal = sp?.partTime ? 'pt' : sp?.restrictShift && draft.shifts.some((s) => s.id === sp.restrictShift) ? `shift:${sp.restrictShift}` : '';
                  const selectCls =
                    'px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 cursor-pointer';
                  const onSelect = (v: string) => {
                    if (v === '') setSpecial(n, null);
                    else if (v === 'pt') setSpecial(n, { partTime: { period: sp?.partTime?.period ?? 'weekly', hours: sp?.partTime?.hours ?? draft.weeklyHours } });
                    else setSpecial(n, { restrictShift: v.slice('shift:'.length) });
                  };
                  const maxH = sp?.partTime?.period === 'monthly' ? 744 : 168;
                  return (
                    <div key={n} className="flex flex-wrap items-center gap-2 py-1.5">
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{n}</span>
                      <select value={selVal} onChange={(e) => onSelect(e.target.value)} className={selectCls} aria-label={`${n} özel durum`} title="Özel durum">
                        <option value="">Normal</option>
                        {draft.shifts.map((s) => (
                          <option key={s.id} value={`shift:${s.id}`}>
                            Sadece {s.label || s.id}
                          </option>
                        ))}
                        <option value="pt">Part-Time</option>
                      </select>
                      {sp?.partTime && (
                        <>
                          <select
                            value={sp.partTime.period}
                            onChange={(e) => setSpecial(n, { partTime: { period: e.target.value as 'weekly' | 'monthly', hours: sp.partTime!.hours } })}
                            className={selectCls}
                            aria-label={`${n} part-time periyodu`}
                            title="Part-time periyodu"
                          >
                            <option value="weekly">Haftalık</option>
                            <option value="monthly">Aylık</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={maxH}
                            step={1}
                            value={sp.partTime.hours}
                            onChange={(e) => {
                              const h = Math.max(1, Math.min(maxH, Math.round(Number(e.target.value) || 0)));
                              setSpecial(n, { partTime: { period: sp.partTime!.period, hours: h } });
                            }}
                            className="w-20 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                            aria-label={`${n} part-time saat`}
                            title="Part-time çalışma saati"
                          />
                          <span className="text-[11px] text-slate-500">saat</span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                “Sadece X” seçilen kişi yalnızca o vardiyaya yazılır. “Part-Time” kişinin hedef (zorunlu) saatini girdiğiniz haftalık/aylık değere göre belirler; fazla mesai bu hedefe göre hesaplanır. Haftalık 1–168, aylık 1–744 saat girilebilir.
              </p>
            </div>
          </details>
        )}

        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-medium text-slate-800 mb-1.5">Haftalık zorunlu çalışma süresi</legend>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Haftalık zorunlu çalışma süresi">
            {WEEKLY_HOURS_PRESETS.map((h) => (
              <button
                key={h}
                type="button"
                role="radio"
                aria-checked={draft.weeklyHours === h}
                onClick={() => set('weeklyHours', h)}
                className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  draft.weeklyHours === h ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
                }`}
              >
                {h} saat
              </button>
            ))}
            <button
              type="button"
              role="radio"
              aria-checked={!WEEKLY_HOURS_PRESETS.includes(draft.weeklyHours)}
              onClick={() => set('weeklyHours', WEEKLY_HOURS_PRESETS.includes(draft.weeklyHours) ? 42 : draft.weeklyHours)}
              className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                !WEEKLY_HOURS_PRESETS.includes(draft.weeklyHours) ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
              }`}
            >
              Diğer
            </button>
            {!WEEKLY_HOURS_PRESETS.includes(draft.weeklyHours) && (
              <label className="flex items-center gap-1.5 text-sm text-slate-700">
                <input
                  type="number"
                  min={1}
                  max={80}
                  step={1}
                  value={draft.weeklyHours}
                  onChange={(e) => set('weeklyHours', Math.max(1, Math.min(80, Number(e.target.value) || 1)))}
                  className="w-20 px-2 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                  aria-label="Haftalık zorunlu çalışma süresi (saat)"
                />
                <span className="text-xs text-slate-500">saat</span>
              </label>
            )}
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">
            Günlük zorunlu saat = haftalık süre ÷ 5 (varsayılan 40 → günde 8 saat). Aylık zorunlu saat ve fazla mesai bu değere göre hesaplanır; hafta sonu ve resmî tatiller 0 saattir.
          </p>
        </fieldset>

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

      {/* Ad spot (b): the gap below the form, away from its buttons. Off unless VITE_AD_SLOTS=on. */}
      {showAdSlots && <AdSlot placement="form-alti" className="!px-0 !my-6" />}

      {/* 2. Matrix */}
      {result && names.length > 0 && dates.length > 0 && (
        <div className="mb-3">
          <DayKuraPanel
            days={dates.map((d, i) => ({ key: d, label: String(Number(d.slice(8, 10))), weekendLike: days[i]?.weekendLike }))}
            shifts={draft.shifts.map((s) => ({ id: s.id, label: s.label || s.id }))}
            candidatesForDay={(dateStr) => {
              const ci = dates.indexOf(dateStr);
              return names.map<KuraCandidate>((n, p) => {
                const code = matrix[p]?.[ci]?.code ?? '';
                const onLeave = ['Yİ', 'R', 'B', 'Nİ'].includes(code);
                const notes: string[] = [];
                if (onLeave) notes.push(code === 'Yİ' ? 'izin' : code === 'R' ? 'rapor' : code === 'Nİ' ? 'nöbet izni' : 'boş');
                else if (code) notes.push(`atanmış: ${shiftById.get(code)?.label ?? code}`);
                const sp = draft.special[n];
                if (sp?.restrictShift) notes.push(`sadece ${shiftById.get(sp.restrictShift)?.label ?? sp.restrictShift}`);
                if (sp?.partTime) notes.push('part-time');
                return { id: n, name: n, note: notes.join(' · ') || undefined, disabled: onLeave };
              });
            }}
            applyWinners={(dateStr, shiftId, winnerIds) =>
              applyMany(winnerIds.map((n) => ({ name: n, date: dateStr, cell: { code: shiftId } })), 'Gün Kurası')
            }
            undoLast={() => {}}
            canUndo={false}
            request={kuraReq}
          />
        </div>
      )}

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
                  <button type="button" onClick={handleCopy} data-testid="quick-copy-text" title="Tabloyu düz metin olarak panoya kopyalar" className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                    {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Kopyalandı' : 'Metin Olarak Kopyala'}
                  </button>
                  <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                    <Printer className="w-4 h-4" /> Yazdır / Sade Görünüm
                  </button>
                  <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
                    <Download className="w-4 h-4" /> Tabloyu İndir (CSV)
                  </button>
                  <button
                    type="button"
                    onClick={editRules}
                    data-testid="quick-edit-rules"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <SlidersHorizontal className="w-4 h-4" /> Kuralları Düzenle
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

          {/* Stamp / brush bar (shared with the team schedule): stays visible while the page scrolls */}
          <GridEditToolbar
            ed={ed}
            testPrefix="quick"
            stampLabel={stampLabel}
            onRefresh={result ? refreshSchedule : undefined}
            refreshing={refreshing}
            stamps={[
              { st: 'Yİ', text: 'İzin' },
              { st: 'R', text: 'Rapor' },
              { st: 'B', text: 'Boş' },
              ...draft.shifts.map((x) => ({ st: x.id, text: x.label })),
              { st: 'CLEAR', text: 'Temizle' },
            ].map((o) => ({ ...o, ...(o.st === 'CLEAR' ? {} : codeColor(draft.shifts, o.st)) }))}
          />

          {result && (
            <div className="px-3 sm:px-6 py-1.5 flex items-center gap-2 text-[11px] text-slate-500 border-b border-slate-100">
              <span>Sağdaki sütunlar: Zorunlu · Çalışılan · Fazla Mesai (Çalışılan − Zorunlu).</span>
            </div>
          )}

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
                      <button
                        type="button"
                        disabled={!result}
                        onClick={() => setKuraReq({ day: day.dateStr, nonce: Date.now() })}
                        title={result ? 'Bu güne kura çek' : undefined}
                        className={`w-full ${result ? 'cursor-pointer hover:text-teal-700' : 'cursor-default'}`}
                      >
                        <div className="font-mono">{formatQuickDate(day.dateStr)}</div>
                        <div className="text-[10px] opacity-70">{weekdayShort(day.dateStr)}</div>
                      </button>
                    </th>
                  ))}
                  {result && <HoursSummaryHead sticky className="sticky top-0 z-30" />}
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
                        const isSel = ed.isSelected(p, d);
                        return (
                          <td key={dates[d]} className="p-0 border-b border-slate-100">
                            <button
                              type="button"
                              {...ed.cellProps(p, d)}
                              aria-pressed={isSel || undefined}
                              data-p={p}
                              data-d={d}
                              title={`${name} · ${fmtDate(dates[d])}${cell.code ? ` · ${cell.code === 'NOT' ? cell.note : codeLabel(draft.shifts, cell.code)}` : ''}${isManual ? ' (elle)' : cell.forced ? ' (sonraki gün kuralı)' : ''}`}
                              data-code={cell.code}
                              className={`relative w-full min-w-[2.6rem] h-9 px-0.5 text-[11px] font-semibold truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                days[d].weekendLike && !cell.code ? 'bg-rose-50/40' : ''
                              } ${cell.forced ? 'italic' : ''} ${
                                stamp ? 'cursor-copy' : 'cursor-pointer'
                              }`}
                              style={isSel ? SELECTED_CELL_STYLE : cell.code ? { background: col.bg, color: col.fg } : undefined}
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
                          <HoursSummaryCells name={name} required={s.requiredHours} worked={s.workedHours} overtime={s.overtime} sticky />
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
              Zorunlu saat: hafta içi günler × {Math.round(dailyFullHours(draft.weeklyHours) * 10) / 10} saat (haftalık {draft.weeklyHours} saat ÷ 5),
              arife {Math.round((dailyFullHours(draft.weeklyHours) * 5) / 8 * 10) / 10} saat (resmî tatiller düşülür). Hafta içi izin, rapor ve not
              günleri zorunlu saatten düşülür; hafta sonu ve resmî tatile denk gelen izin 0 saat sayılır, ayrıca eklenmez. Fazla Mesai =
              Çalışılan − Zorunlu.
            </p>
          </div>

          {/* Overtime summary that also reads well on a phone */}
          {result && (
            <div className="px-4 sm:px-6 py-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Kişi başı özet</h3>
              {result.balance && (
                <p className="text-xs text-slate-600 mb-2" data-testid="quick-balance">
                  Kişiler arası fark:
                  {typeof result.balance.overtimeSpread === 'number' && (
                    <>
                      {' '}fazla mesai <b data-testid="quick-ot-spread">{String(result.balance.overtimeSpread).replace('.', ',')} sa</b>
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
        </section>
      )}

      {/* Ad spot (a): below the list, before the team card. Off unless VITE_AD_SLOTS=on. */}
      {showAdSlots && result && <AdSlot placement="liste-alti" className="!px-0 !my-6" />}

      {/* Team side, only after a list exists: names, labels and dates go to the team draft. */}
      {result && (
        <section className="bg-white border border-teal-200 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4" data-testid="quick-move-to-team">
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-700" aria-hidden /> Bu Listeyi Ekibe Taşı
            </h2>
            <p className="text-sm text-slate-600">
              {result.settings.names.length} kişi, {result.settings.shifts.length} vardiya etiketi ve {fmtDate(result.dates[0])} –{' '}
              {fmtDate(result.dates[result.dates.length - 1])} aralığı ekibin taslak çizelgesine aktarılır. İzin talepleri, ekip
              sohbeti ve fotoğraf paylaşımı ekip alanında.
            </p>
            <p className="text-xs text-slate-500">{exportHint}</p>
            <p className="text-xs font-medium text-amber-800" data-testid="quick-not-saved-note">
              Sayfa kapandığında hızlı liste silinir; kalıcı saklamak için ekibe taşıyın.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onExportToTeam(result)}
            data-testid="quick-move-to-team-button"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            <Upload className="w-4 h-4" /> Bu Listeyi Ekibe Taşı
          </button>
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

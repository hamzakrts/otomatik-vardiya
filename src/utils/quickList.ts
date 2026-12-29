/**
 * "Hızlı Liste Oluştur": account-free, team-free schedule generator.
 * Runs entirely in the browser; nothing is written to the database unless the
 * manager explicitly presses "Bu listeyi ekibe aktar".
 *
 * Flow: settings (names, period, shifts with hours, daily headcount and a
 * per-shift "next day" rule) → blank matrix → manual cells (izin, rapor, notes,
 * fixed shifts) → "Çizelgeyi Oluştur" fills the rest.
 */
import { HOURS_COLUMNS } from './summaryColumns';
import type { MonthSchedule, ShiftDefinition, Team, TeamMember } from '../types';
import {
  addDaysToDateStr,
  dailyFullHours,
  FULL_DAY_OWED_HOURS,
  getCalendarBounds,
  getWeekdayIndexFromDateStr,
  halfDayHoursFor,
  listSpecialDays,
  WEEKDAY_SHORT_TR,
} from './calendar';
import { isWeekly, type SchedulePeriod } from './periods';
import { calcHoursBetween } from './shifts';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Nİ vardiya sonrası boş gün · Yİ izin · R rapor · B çalışmasın · NOT serbest not */
export type QuickSpecial = '' | 'Nİ' | 'Yİ' | 'R' | 'B' | 'NOT' | 'Hİ';
/** A special code or a shift id (G, N, A, A2, …) */
export type QuickCode = string;

/** "Sonraki gün için özel durum": nothing, a free day, or a fixed shift */
export type QuickNextDay = 'auto' | 'off' | string;

/**
 * Per-person weekly leave ("Haftalık izin günü sayısı" + izin tipi):
 * - type 'weekday' : `count` weekday (Mon–Fri) leave days each week
 * - type 'weekend' : `count` weekend (Sat–Sun) leave days each week
 * - type 'random'  : no forced weekly day; leave is spread by the monthly balance (default)
 * count is 1 or 2 and is ignored when type is 'random'.
 */
export type QuickLeaveType = 'weekday' | 'weekend' | 'random';
/** Day count per week: 1, 2, or 'random' (1 or 2, varying week to week). */
export type QuickLeaveCount = 1 | 2 | 'random';
export interface QuickLeave {
  count: QuickLeaveCount;
  type: QuickLeaveType;
}

/**
 * Per-person "Özel Durum" (special status): either a shift this person may ONLY work
 * (every other work shift is forbidden), a part-time weekly/monthly target, or neither.
 */
export interface PartTimeConfig {
  period: 'weekly' | 'monthly';
  /** Contracted hours for that period (validated 1..168 weekly / 1..744 monthly in the UI). */
  hours: number;
}

/** Contracted target hours for a part-time person across a `days`-long list. */
export function partTimeRequired(cfg: PartTimeConfig, days: number): number {
  const perDay = cfg.period === 'weekly' ? cfg.hours / 7 : cfg.hours / 30.4375;
  return Math.round(perDay * days * 10) / 10;
}

export interface QuickShift {
  /** G = gündüz, N = gece, A / A2 / A3… = ara vardiyalar */
  id: string;
  kind: 'day' | 'night' | 'mid';
  label: string;
  start: string;
  end: string;
  /** People needed every day */
  count: number;
  /** People needed on Saturdays, Sundays and holidays; empty = same as `count` */
  weekendCount?: number | null;
  nextDay: QuickNextDay;
}

export interface QuickCell {
  code: QuickCode;
  /** Text for NOT cells */
  note?: string;
  /** Entered by hand: kept as-is when the list is (re)generated */
  manual?: boolean;
  /** Written by a previous day's "next day" rule; moves together with that shift */
  forced?: boolean;
}

export interface QuickSettings {
  names: string[];
  startDate: string;
  endDate: string;
  /** "Vardiya programınız kaç günlük olacak?" — weekly lists run Monday → Sunday */
  period?: SchedulePeriod;
  shifts: QuickShift[];
  /** "Haftalık zorunlu çalışma süresi" — weekly mandatory hours (default 40); spread over 5 weekdays. */
  weeklyHours?: number;
  /**
   * Shift each person worked on the day before startDate (end of the previous list),
   * so that shift's next-day rule applies to day 1.
   */
  prevLast?: Record<string, string>;
  /**
   * "En fazla kaç gün arka arkaya günaşırı nöbet tutulacak?" — 0 or empty = no limit.
   * A nöbet is a night shift or any shift followed by a free day.
   */
  maxAlternate?: number | null;
  /** "En fazla kaç gün boş kalınabilir?" (Nİ dahil, üst üste) — 0 or empty = no limit */
  maxDaysOff?: number | null;
  /** Largest allowed overtime gap between people, in hours (empty / 0 = automatic) */
  maxOvertimeGap?: number | null;
  /**
   * Per-person weekly leave, by person name (same keying as prevLast).
   * Missing or type 'random' = today's behaviour (no forced weekly leave day).
   */
  leaveModes?: Record<string, QuickLeave>;
  /**
   * "Özel Durum" — per person (aligned to `names`). A non-null entry restricts that person
   * to ONLY the named work shift (e.g. "Sadece A Mesaisi"); every other work shift is refused.
   */
  restrictShift?: (string | null)[];
  /**
   * "Özel Durum · Part-Time" — per person (aligned to `names`). A non-null entry replaces the
   * person's owed/target hours with the contracted part-time hours (so overtime = worked − target).
   */
  partTime?: (PartTimeConfig | null)[];
}

/** Manual cells by person name and date, so they survive edits to the name list. */
export type QuickManualMap = Record<string, Record<string, QuickCell>>;

export interface QuickDayInfo {
  dateStr: string;
  weekday: number;
  /** Saturday, Sunday or an official holiday: counts as a weekend duty day */
  weekendLike: boolean;
  holidayName?: string;
  /** Hours a full-time person owes that day (8 weekday, 4 arife, 0 weekend/holiday) */
  requiredHours: number;
}

export interface QuickSummaryRow {
  name: string;
  /** Shift id → number of days */
  counts: Record<string, number>;
  leaveDays: number;
  reportDays: number;
  weekendDuties: number;
  weekendAvailable: number;
  weekendTarget: number;
  workedHours: number;
  requiredHours: number;
  /** workedHours - requiredHours (positive = fazla çalışma) */
  overtime: number;
  /** Nöbet days (night shifts and shifts followed by a free day) */
  duty: number;
  /** Other work days (mesai) */
  mesai: number;
  /** Nöbets that come two days after another nöbet (günaşırı) */
  alternate: number;
  /** Set when this person's nöbet/mesai mix is far from the others */
  balanceNote?: string;
  /** Days the person could work (not izin, rapor, not or boş) */
  workableDays?: number;
}

export interface QuickBalance {
  dutySpread: number;
  mesaiSpread: number;
  alternateSpread: number;
  /** People with more free days in a row than the limit */
  offViolations: number;
  /** Largest minus smallest overtime (worked − owed hours) */
  overtimeSpread?: number;
  /** Ladder rung (0, 8, 16, … limit) the gap sits on */
  overtimeRung?: number;
  /** The limit the user entered (absent = automatic) */
  overtimeLimit?: number;
  /** People below their owed hours */
  belowOwed?: number;
}

export interface QuickListResult {
  settings: QuickSettings;
  dates: string[];
  days: QuickDayInfo[];
  /** cells[personIndex][dateIndex] */
  cells: QuickCell[][];
  /** Shift id → hours */
  hours: Record<string, number>;
  summary: QuickSummaryRow[];
  weekendWithinOne: boolean;
  balance?: QuickBalance;
  warnings: string[];
  createdAt: string;
  /** Seed of this version ("Çizelgeyi Yenile"); absent for the first one */
  seed?: number;
}

export const QUICK_LIST_MAX_DAYS = 93;
export const QUICK_LIST_MAX_PEOPLE = 60;
export const QUICK_LIST_MAX_MID = 6;
export const QUICK_LIST_PENDING_KEY = 'ov_quick_list_pending_v3';
/** Set when "Bu Listeyi Ekibe Taşı" sends the visitor to sign in: open the transfer dialog once after sign-in. */
export const QUICK_LIST_MOVE_PROMPT_KEY = 'ov_quick_list_move_prompt';
export const QUICK_LIST_DRAFT_KEY = 'ov_quick_list_draft_v2';
export const QUICK_DAILY_HOURS = FULL_DAY_OWED_HOURS;
/** Last-day shifts of lists made on this device, for the next period's day-1 rule. */
export const QUICK_LIST_HISTORY_KEY = 'ov_quick_list_history_v2';
/** Set by the home page's "Örnek Veri ile Doldur" button */
export const QUICK_LIST_SAMPLE_FLAG = 'ov_quick_list_fill_sample';

/* ------------------------------------------------------------------ */
/* Storage: Hızlı Liste lives only as long as the visit                */
/* ------------------------------------------------------------------ */
/*
 * Names, labels, rules and the generated list are never written to localStorage.
 * They sit in sessionStorage so a reload or back/forward in the same tab keeps
 * them, and they are wiped when a new visit starts (a page opened by typing the
 * address, a link, a bookmark or a restored tab), so a new session starts empty.
 * Team data lives in Supabase and is not touched here.
 */
const QUICK_SESSION_KEYS = [QUICK_LIST_DRAFT_KEY, QUICK_LIST_HISTORY_KEY, QUICK_LIST_PENDING_KEY, QUICK_LIST_MOVE_PROMPT_KEY];
/** Keys older versions kept in localStorage: removed on every load. */
const QUICK_LEGACY_LOCAL_KEYS = ['ov_quick_list_draft_v1', QUICK_LIST_DRAFT_KEY, QUICK_LIST_HISTORY_KEY, QUICK_LIST_PENDING_KEY];

/** Same tab, same visit: a reload or back/forward. Anything else is a new visit. */
function isSameVisitLoad(): boolean {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'reload' || nav?.type === 'back_forward';
  } catch {
    return false;
  }
}

/** Runs once per page load, before any Hızlı Liste state is read. */
function resetQuickListStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const k of QUICK_LEGACY_LOCAL_KEYS) window.localStorage.removeItem(k);
  } catch {
    // storage disabled
  }
  if (isSameVisitLoad()) return;
  try {
    for (const k of QUICK_SESSION_KEYS) window.sessionStorage.removeItem(k);
  } catch {
    // storage disabled
  }
}
resetQuickListStorage();

/** Hızlı Liste storage for this visit only (sessionStorage; never localStorage). */
export const quickStore = {
  get(key: string): string | null {
    try {
      return typeof window === 'undefined' ? null : window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): boolean {
    try {
      window.sessionStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(key: string): void {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // storage disabled
    }
  },
};

const SPECIAL_LABEL: Record<Exclude<QuickSpecial, ''>, string> = {
  'Nİ': 'Boş gün (vardiya sonrası)',
  'Yİ': 'İzin',
  R: 'Rapor',
  B: 'Boş (çalışmasın)',
  NOT: 'Not',
  'Hİ': 'Haftalık izin',
};
const SPECIAL_SHORT: Record<Exclude<QuickSpecial, ''>, string> = {
  'Nİ': 'Nİ',
  'Yİ': 'İzin',
  R: 'Rapor',
  B: 'Boş',
  NOT: 'Not',
  'Hİ': 'Hİ',
};
const SPECIAL_COLOR: Record<QuickSpecial, { bg: string; fg: string }> = {
  '': { bg: '#ffffff', fg: '#94a3b8' },
  'Nİ': { bg: '#f1f5f9', fg: '#64748b' },
  'Yİ': { bg: '#fef3c7', fg: '#78350f' },
  R: { bg: '#ffedd5', fg: '#9a3412' },
  B: { bg: '#ffe4e6', fg: '#9f1239' },
  NOT: { bg: '#fae8ff', fg: '#701a75' },
  'Hİ': { bg: '#ccfbf1', fg: '#115e59' },
};
const SHIFT_COLORS: Record<string, { bg: string; fg: string }> = {
  G: { bg: '#e0f2fe', fg: '#0c4a6e' },
  N: { bg: '#ede9fe', fg: '#4c1d95' },
};
const MID_COLORS = [
  { bg: '#dcfce7', fg: '#14532d' },
  { bg: '#cffafe', fg: '#164e63' },
  { bg: '#fef9c3', fg: '#713f12' },
  { bg: '#e0e7ff', fg: '#312e81' },
  { bg: '#fce7f3', fg: '#831843' },
  { bg: '#ecfccb', fg: '#365314' },
];

/** Days the person is excused: they do not owe hours and cannot be scheduled */
const EXCUSED: QuickCode[] = ['Yİ', 'R', 'NOT'];
const isSpecial = (c: QuickCode): c is QuickSpecial => c === '' || c in SPECIAL_LABEL;

/* ------------------------------------------------------------------ */
/* Shift helpers                                                       */
/* ------------------------------------------------------------------ */

const lower = (s: string) => s.toLocaleLowerCase('tr-TR');

export function defaultQuickShifts(peopleCount = 8): QuickShift[] {
  const n = Math.max(3, peopleCount);
  return [
    { id: 'G', kind: 'day', label: 'Gündüz', start: '08:00', end: '16:00', count: Math.max(1, Math.round(n / 5)), nextDay: 'auto' },
    { id: 'N', kind: 'night', label: 'Gece', start: '16:00', end: '08:00', count: Math.max(1, Math.round(n / 6)), nextDay: 'off' },
  ];
}

/** New ara vardiya with the next free id (A, A2, A3…). */
export function newMidShift(shifts: QuickShift[]): QuickShift | null {
  const mids = shifts.filter((s) => s.kind === 'mid');
  if (mids.length >= QUICK_LIST_MAX_MID) return null;
  let i = 1;
  const taken = new Set(shifts.map((s) => s.id));
  while (taken.has(i === 1 ? 'A' : `A${i}`)) i++;
  return {
    id: i === 1 ? 'A' : `A${i}`,
    kind: 'mid',
    label: i === 1 ? 'Ara' : `Ara ${i}`,
    start: '12:00',
    end: '20:00',
    count: 1,
    nextDay: 'auto',
  };
}

/** Removes a shift and resets rules that pointed at it. */
export function removeShift(shifts: QuickShift[], id: string): QuickShift[] {
  return shifts.filter((s) => s.id !== id).map((s) => (s.nextDay === id ? { ...s, nextDay: 'auto' } : s));
}

export function shiftHoursOf(s: Pick<QuickShift, 'start' | 'end'>): number {
  return calcHoursBetween(s.start, s.end);
}

export function shiftTimeText(s: Pick<QuickShift, 'start' | 'end'>): string {
  return `${s.start}–${s.end}`;
}

/** Headcount of a shift on a given day (weekend count falls back to the weekday count). */
export function shiftNeed(s: QuickShift, weekendLike: boolean): number {
  return weekendLike && typeof s.weekendCount === 'number' && Number.isFinite(s.weekendCount) ? s.weekendCount : s.count;
}

/** Nöbet = night shift or a shift followed by a free day (counts towards the günaşırı limit). */
export function isDutyShift(s: QuickShift | undefined): boolean {
  return Boolean(s && (s.kind === 'night' || s.nextDay === 'off'));
}

/** Günaşırı limit, or Infinity when empty / 0 / invalid ("Sınırsız"). */
export function alternateLimit(v: number | null | undefined): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 1 ? Math.floor(v) : Infinity;
}

/**
 * True when the person worked a nöbet on the day before the period (the previous
 * period's last day, index -1). Then day index 1 would be günaşırı across the
 * period boundary, so it is never given a nöbet and is counted as günaşırı if it has one.
 */
export function prevDayDuty(settings: QuickSettings, name: string): boolean {
  const prev = settings.prevLast ?? {};
  const key = Object.keys(prev).find((k) => lower(k) === lower(name));
  const c = key ? prev[key] : undefined;
  return Boolean(c && isDutyShift(settings.shifts.find((s) => s.id === c)));
}

/** Hand-entered nöbets on day 2 for people who held a nöbet on the previous period's last day. */
export function boundaryWarnings(settings: QuickSettings, cells: QuickCell[][], dates: string[]): string[] {
  if (dates.length < 2) return [];
  const byId = new Map(settings.shifts.map((s) => [s.id, s]));
  const out: string[] = [];
  settings.names.forEach((name, p) => {
    if (!prevDayDuty(settings, name)) return;
    const c = cells[p]?.[1]?.code ?? '';
    if (isDutyShift(byId.get(c))) {
      out.push(
        `${name}: önceki dönemin son günü (${fmt(addDaysToDateStr(dates[0], -1))}) nöbet tuttuğu için ${fmt(dates[1])} günü nöbete yazılmamalı (günaşırı); elle girilen hücre nedeniyle nöbet yazılı.`
      );
    }
  });
  return out;
}

/** Warnings for people whose every-other-day nöbet run is longer than the limit. */
export function alternateWarnings(settings: QuickSettings, cells: QuickCell[][], dates: string[]): string[] {
  const limit = alternateLimit(settings.maxAlternate);
  if (!Number.isFinite(limit)) return [];
  const byId = new Map(settings.shifts.map((s) => [s.id, s]));
  const out: string[] = [];
  settings.names.forEach((name, p) => {
    let run = prevDayDuty(settings, name) ? 1 : 0;
    let last = run ? -1 : -10;
    for (let d = 0; d < dates.length; d++) {
      if (!isDutyShift(byId.get(cells[p]?.[d]?.code ?? ''))) continue;
      run = d - last === 2 ? run + 1 : 1;
      last = d;
      if (run > limit) {
        out.push(`${name}: ${fmt(dates[d])} itibarıyla arka arkaya ${run} günaşırı nöbet var (sınır ${limit}); elle girilen hücreler ya da sonraki gün kuralları nedeniyle tutturulamadı.`);
        break;
      }
    }
  });
  return out;
}

/** Codes that are not the generator's choice (izin, rapor, not, boş): they end a free-day run. */
const UNAVAILABLE: QuickCode[] = ['Yİ', 'R', 'NOT', 'B', 'Hİ'];

interface PersonMix {
  duty: number[];
  mesai: number[];
  alternate: number[];
  avail: number[];
  dutyTarget: number[];
  mesaiTarget: number[];
  /** Hours worked and owed (only when the owed hours are known) */
  worked?: number[];
  required?: number[];
  overtime?: number[];
}

/** Owed hours and shift hours, used to share work so that overtime comes out equal. */
export interface HoursContext {
  required: number[];
  hours: Record<string, number>;
  /** Why the gap could not close, found by the engine */
  reason?: string;
  /** Why someone stays below their owed hours, found by the engine */
  floorReason?: string;
}

/** Overtime gap ladder: 0, 8, 16, … and finally the limit itself. */
export const LADDER_STEP = 8;
/** Index of the lowest ladder rung that holds this gap (past the limit it keeps counting in 8 h steps). */
export function ladderIndex(spread: number, limit: number): number {
  const s = Math.max(0, spread - 1e-9);
  if (!Number.isFinite(limit)) return Math.ceil(s / LADDER_STEP);
  const below = Math.ceil(limit / LADDER_STEP - 1e-9); // rungs 0 … under the limit
  if (s <= limit) return Math.min(Math.ceil(s / LADDER_STEP), below);
  return below + Math.ceil((s - limit) / LADDER_STEP);
}
/** Hours of the ladder rung that holds this gap. */
export function ladderRung(spread: number, limit: number): number {
  const i = ladderIndex(spread, limit);
  if (!Number.isFinite(limit)) return i * LADDER_STEP;
  const below = Math.ceil(limit / LADDER_STEP - 1e-9);
  if (i < below) return i * LADDER_STEP;
  return limit + (i - below) * LADDER_STEP;
}

/** The overtime gap the engine aims for: the setting, or one longest shift when automatic. */
export function overtimeGapTarget(settings: QuickSettings, hours: Record<string, number>): { target: number; set: boolean } {
  const v = settings.maxOvertimeGap;
  if (v != null && Number.isFinite(v) && v > 0) return { target: v, set: true };
  return { target: Math.max(0, ...settings.shifts.map((x) => hours[x.id] ?? 0)), set: false };
}

/**
 * Each person's share of the work: owed hours (after izin / rapor) plus the same overtime
 * for everyone. Someone with 10 days of leave owes 80 hours less and gets that much less
 * work, so worked − owed ends up equal instead of piling on the others.
 */
export function hourShares(required: number[], totalWorked: number, active: number[]): number[] {
  const sumReq = active.reduce((a, p) => a + required[p], 0);
  const meanOt = active.length ? (totalWorked - sumReq) / active.length : 0;
  const w = required.map((r, p) => (active.includes(p) ? Math.max(0, r + meanOt) : 0));
  const sw = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (sw > 0 ? x / sw : 0));
}

/** Nöbet / mesai / günaşırı counts per person and their fair share by available days. */
export function personMix(settings: QuickSettings, cells: QuickCell[][], ctx?: HoursContext): PersonMix {
  const byId = new Map(settings.shifts.map((s) => [s.id, s]));
  const duty: number[] = [];
  const mesai: number[] = [];
  const alternate: number[] = [];
  const avail: number[] = [];
  cells.forEach((row, p) => {
    let du = 0;
    let me = 0;
    let al = 0;
    let av = 0;
    const prevDuty = prevDayDuty(settings, settings.names[p] ?? '');
    row.forEach((c, d) => {
      if (!UNAVAILABLE.includes(c.code)) av++;
      const sh = byId.get(c.code);
      if (!sh) return;
      if (isDutyShift(sh)) {
        du++;
        // day index 1 counts against the previous period's last day (index -1)
        if (d >= 2 ? isDutyShift(byId.get(row[d - 2].code)) : d === 1 && prevDuty) al++;
      } else me++;
    });
    duty.push(du);
    mesai.push(me);
    alternate.push(al);
    avail.push(av);
  });
  if (ctx) {
    const worked = cells.map((row) => row.reduce((a, c) => a + (byId.has(c.code) ? ctx.hours[c.code] ?? 0 : 0), 0));
    const active = avail.map((a, p) => (a > 0 ? p : -1)).filter((p) => p >= 0);
    const shares = hourShares(ctx.required, worked.reduce((a, b) => a + b, 0), active);
    const byShare = (arr: number[]) => {
      const total = arr.reduce((a, b) => a + b, 0);
      return shares.map((x) => total * x);
    };
    return {
      duty,
      mesai,
      alternate,
      avail,
      dutyTarget: byShare(duty),
      mesaiTarget: byShare(mesai),
      worked,
      required: ctx.required,
      overtime: worked.map((w, p) => w - ctx.required[p]),
    };
  }
  const share = (arr: number[]) => {
    const total = arr.reduce((a, b) => a + b, 0);
    const sumAv = avail.reduce((a, b) => a + b, 0);
    return avail.map((a) => (sumAv > 0 ? (total * a) / sumAv : 0));
  };
  return { duty, mesai, alternate, avail, dutyTarget: share(duty), mesaiTarget: share(mesai) };
}

const spreadOf = (arr: number[]) => (arr.length ? Math.max(...arr) - Math.min(...arr) : 0);

/** Free-day runs (boş + Nİ) longer than the limit. */
export function offRunWarnings(settings: QuickSettings, cells: QuickCell[][], dates: string[]): string[] {
  const limit = alternateLimit(settings.maxDaysOff);
  if (!Number.isFinite(limit)) return [];
  const out: string[] = [];
  settings.names.forEach((name, p) => {
    let start = -1;
    const flush = (end: number) => {
      if (start >= 0 && end - start > limit) {
        out.push(`${name}: ${fmt(dates[start])} – ${fmt(dates[end - 1])} arası ${end - start} gün üst üste boş (sınır ${limit} gün); kişi sayıları, kurallar ya da elle girilen hücreler nedeniyle tutturulamadı.`);
      }
      start = -1;
    };
    cells[p].forEach((c, d) => {
      if (c.code === '' || c.code === 'Nİ') {
        if (start < 0) start = d;
      } else flush(d);
    });
    flush(cells[p].length);
  });
  return out;
}

/** Spreads plus warnings when nöbet, mesai or günaşırı counts differ by more than one. */
export function balanceReport(settings: QuickSettings, cells: QuickCell[][], dates: string[], searched = true, ctx?: HoursContext) {
  const mix = personMix(settings, cells, ctx);
  const idx = settings.names.map((_, p) => p).filter((p) => mix.avail[p] > 0);
  const dutyDev = idx.map((p) => mix.duty[p] - mix.dutyTarget[p]);
  const mesaiDev = idx.map((p) => mix.mesai[p] - mix.mesaiTarget[p]);
  const alt = idx.map((p) => mix.alternate[p]);
  const warnings: string[] = [];
  const notes: Record<number, string> = {};
  const extremes = (arr: number[], label: (p: number) => string) => {
    const hi = idx[arr.indexOf(Math.max(...arr))];
    const lo = idx[arr.indexOf(Math.min(...arr))];
    return `en çok ${label(hi)}, en az ${label(lo)}`;
  };
  const name = (p: number) => settings.names[p];
  // When counts drift apart because hours were evened out (a nöbet is longer than a
  // gündüz), say so: that is the 8 h ladder at work, not a failure.
  const otNow = ctx && mix.overtime && idx.length > 1 ? spreadOf(idx.map((p) => mix.overtime![p])) : Infinity;
  const ladderNote =
    searched && otNow <= LADDER_STEP + 1e-9
      ? ` Fazla mesai farkı ${Math.round(otNow * 10) / 10} sa basamağında tutuldu; vardiya saatleri farklı olduğundan saatler eşitlenince sayılar 1'den fazla ayrışabilir.`
      : '';
  if (idx.length > 1 && spreadOf(dutyDev) > 1.5) {
    warnings.push(`Nöbet sayıları zorunlu saate göre en fazla 1 farkla dağıtılamadı: ${extremes(dutyDev, (p) => `${name(p)} (${mix.duty[p]})`)}.${ladderNote}`);
  }
  if (idx.length > 1 && spreadOf(alt) > 1) {
    warnings.push(
      `Günaşırı nöbet adedi farkı 1'i aşıyor: ${extremes(alt, (p) => `${name(p)} (${mix.alternate[p]})`)}. ${searched ? 'İzin, rapor, sonraki gün kuralları ya da elle girilen hücreler nedeniyle farkı düşürecek bir takas bulunamadı.' : 'Elle yapılan değişikliklerden sonra; “Yeniden oluştur” takaslarla dengelemeyi dener.'}`
    );
  }
  if (idx.length > 1 && spreadOf(mesaiDev) > 1.5) {
    warnings.push(`Mesai sayıları zorunlu saate göre en fazla 1 farkla dağıtılamadı: ${extremes(mesaiDev, (p) => `${name(p)} (${mix.mesai[p]})`)}.${ladderNote}`);
  }
  idx.forEach((p) => {
    const dd = mix.duty[p] - mix.dutyTarget[p];
    const md = mix.mesai[p] - mix.mesaiTarget[p];
    if (Math.abs(dd) > 1.5 || Math.abs(md) > 2) {
      notes[p] = `${mix.duty[p]} nöbet + ${mix.mesai[p]} mesai (beklenen yaklaşık ${Math.round(mix.dutyTarget[p])} nöbet + ${Math.round(mix.mesaiTarget[p])} mesai)`;
      warnings.push(`${name(p)}: ${notes[p]}; izin, rapor, kurallar ya da elle girilen hücreler nedeniyle dengelenemedi.`);
    }
  });
  // Overtime (worked − owed): one line with the reason when the gap stays above one shift.
  let overtimeSpread = 0;
  let overtimeRung: number | undefined;
  let belowOwed = 0;
  if (ctx && mix.overtime && mix.worked) {
    // Hard floor: nobody below their owed hours.
    const under = idx.filter((p) => mix.overtime![p] < -1e-9);
    belowOwed = under.length;
    if (under.length) {
      const worst = under.reduce((a, p) => (mix.overtime![p] < mix.overtime![a] ? p : a), under[0]);
      const tw = idx.reduce((a, p) => a + mix.worked![p], 0);
      const tr = idx.reduce((a, p) => a + ctx.required[p], 0);
      const r1 = (v: number) => Math.round(v * 10) / 10;
      const reason = !searched
        ? 'elle yapılan değişikliklerden sonra; “Yeniden oluştur” tabanı yeniden dener'
        : tw < tr - 1e-9
        ? `günlük kişi sayılarıyla toplam ${r1(tw)} sa vardiya var, toplam zorunlu saat ${r1(tr)} sa; kişi sayıları artmadan herkes zorunlu saatini dolduramaz`
        : ctx.floorReason ?? 'kurallar nedeniyle başka birinden vardiya alınamıyor';
      warnings.push(
        `Zorunlu saat tabanı tutmadı: ${under.length} kişi zorunlu saatin altında (en çok ${name(worst)}, ${r1(mix.overtime[worst])} sa). Neden: ${reason}.`
      );
    }
  }
  if (ctx && mix.overtime && idx.length > 1) {
    const ot = idx.map((p) => mix.overtime![p]);
    overtimeSpread = Math.round(spreadOf(ot) * 10) / 10;
    const byId = new Map(settings.shifts.map((x) => [x.id, x]));
    const gap = overtimeGapTarget(settings, ctx.hours);
    overtimeRung = ladderRung(overtimeSpread, gap.set ? gap.target : Infinity);
    const tol = gap.target;
    if (overtimeSpread > tol + 1e-9) {
      const hi = idx[ot.indexOf(Math.max(...ot))];
      const lo = idx[ot.indexOf(Math.min(...ot))];
      const sign = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}`;
      const free = cells[lo].filter((c) => c.code === '').length;
      const leave = cells[lo].filter((c) => UNAVAILABLE.includes(c.code)).length;
      const nobetRest = cells[lo].filter((c) => c.code === 'Nİ').length;
      const hasWork = cells[lo].some((c) => byId.has(c.code));
      const reason = !searched
        ? 'elle yapılan değişikliklerden sonra; “Yeniden oluştur” takaslarla kapatmayı dener'
        : ctx.reason
        ? ctx.reason
        : free === 0
        ? `${name(lo)} için boş gün kalmadı (${leave} gün izin/rapor/boş, ${nobetRest} gün nöbet çıkışı)`
        : !hasWork
        ? `${name(lo)} müsait günlerinde hiçbir vardiyaya yazılamıyor`
        : `${name(lo)} kişisinin kalan ${free} boş günü, sonraki gün kuralları, günaşırı / boş gün sınırları, 2. gün nöbet yasağı ya da günlük kişi sayıları nedeniyle başka birinin vardiyasıyla takas edilemiyor`;
      warnings.push(
        `Fazla mesai farkı ${overtimeSpread} sa (${gap.set ? 'sınır' : 'otomatik hedef'} ${tol} sa): en çok ${name(hi)} (${sign(mix.overtime[hi])} sa), en az ${name(lo)} (${sign(mix.overtime[lo])} sa). Neden: ${reason}.`
      );
    }
  }
  const offWarn = offRunWarnings(settings, cells, dates);
  return {
    mix,
    notes,
    warnings: [...warnings, ...offWarn],
    balance: {
      // fark by available days: someone on leave for a week is not "1 behind"
      dutySpread: idx.length > 1 ? Math.round(spreadOf(dutyDev)) : 0,
      mesaiSpread: idx.length > 1 ? Math.round(spreadOf(mesaiDev)) : 0,
      alternateSpread: spreadOf(alt),
      offViolations: offWarn.length,
      overtimeSpread,
      overtimeRung,
      overtimeLimit: ctx ? (overtimeGapTarget(settings, ctx.hours).set ? settings.maxOvertimeGap ?? undefined : undefined) : undefined,
      belowOwed,
    } as QuickBalance,
  };
}

export function nextDayText(shifts: QuickShift[], rule: QuickNextDay): string {
  if (rule === 'auto') return 'Yok / Otomatik';
  if (rule === 'off') return 'Boş Gün';
  const t = shifts.find((s) => s.id === rule);
  return t ? `${t.label} (${shiftTimeText(t)})` : 'Yok / Otomatik';
}

export function codeLabel(shifts: QuickShift[], c: QuickCode): string {
  if (c === '') return '';
  if (isSpecial(c)) return SPECIAL_LABEL[c as Exclude<QuickSpecial, ''>];
  const s = shifts.find((x) => x.id === c);
  return s ? `${s.label} ${shiftTimeText(s)}` : c;
}

export function codeColor(shifts: QuickShift[], c: QuickCode): { bg: string; fg: string } {
  if (isSpecial(c)) return SPECIAL_COLOR[c];
  if (SHIFT_COLORS[c]) return SHIFT_COLORS[c];
  const mids = shifts.filter((s) => s.kind === 'mid');
  const i = Math.max(0, mids.findIndex((s) => s.id === c));
  return MID_COLORS[i % MID_COLORS.length];
}

/**
 * Kısa ad / etiket shown in cells and exports, by code (shift id, 'Nİ', 'B').
 * A missing key means the default (shift id, "Nİ", "Boş"); an empty string shows an
 * empty cell (its colour and tooltip still tell the type).
 */
export type QuickShortNames = Record<string, string>;

/** Codes whose kısa ad can be changed besides the shifts. */
export const SHORTABLE_SPECIALS: { code: 'Nİ' | 'B'; label: string }[] = [
  { code: 'Nİ', label: 'Nöbet İzni / Çıkışı (vardiya sonrası boş gün)' },
  { code: 'B', label: 'Boş (çalışmasın)' },
];
export const SHORT_NAME_MAX = 6;

export function defaultShortName(code: QuickCode): string {
  if (code === '') return '';
  if (isSpecial(code)) return SPECIAL_SHORT[code as Exclude<QuickSpecial, ''>];
  return code;
}

export function shortNameOf(code: QuickCode, short?: QuickShortNames): string {
  if (short && Object.prototype.hasOwnProperty.call(short, code)) return short[code];
  return defaultShortName(code);
}

/** "Saat Kodu (8/16/24/Boş)": each shift shows its hours, free days stay empty. */
export function hourCodeShortNames(shifts: QuickShift[]): QuickShortNames {
  const out: QuickShortNames = { 'Nİ': '', B: '' };
  for (const s of shifts) out[s.id] = String(shiftHoursOf(s));
  return out;
}

export function cellText(c: QuickCell, short?: QuickShortNames): string {
  if (c.code === 'NOT') return c.note || 'Not';
  if (c.code === 'Yİ' || c.code === 'R') return defaultShortName(c.code);
  return shortNameOf(c.code, short);
}

/* ------------------------------------------------------------------ */
/* Device history (previous period's last day)                         */
/* ------------------------------------------------------------------ */

interface QuickHistoryEntry {
  endDate: string;
  /** name → shift id worked on the last day */
  last: Record<string, string>;
}

function readHistory(): QuickHistoryEntry[] {
  try {
    const raw = quickStore.get(QUICK_LIST_HISTORY_KEY);
    const list = raw ? (JSON.parse(raw) as QuickHistoryEntry[]) : [];
    return Array.isArray(list) ? list.filter((e) => e && typeof e.endDate === 'string' && e.last && typeof e.last === 'object') : [];
  } catch {
    return [];
  }
}

/** Shift each person worked on the list's last day (only work shifts). */
export function lastDayShifts(r: QuickListResult): Record<string, string> {
  const last = r.dates.length - 1;
  const out: Record<string, string> = {};
  if (last < 0) return out;
  const ids = new Set(r.settings.shifts.map((s) => s.id));
  r.settings.names.forEach((name, p) => {
    const c = r.cells[p]?.[last]?.code;
    if (c && ids.has(c)) out[name] = c;
  });
  return out;
}

/** Remembers who worked which shift on the last day (latest list per end date wins). */
export function rememberQuickList(r: QuickListResult): void {
  const endDate = r.dates[r.dates.length - 1];
  if (!endDate) return;
  const list = readHistory().filter((e) => e.endDate !== endDate);
  list.push({ endDate, last: lastDayShifts(r) });
  list.sort((a, b) => a.endDate.localeCompare(b.endDate));
  quickStore.set(QUICK_LIST_HISTORY_KEY, JSON.stringify(list.slice(-24)));
}

/** Last-day shifts of a list made here that ended the day before `startDate`, if any. */
export function lastDayFromHistory(startDate: string): Record<string, string> | null {
  const prev = addDaysToDateStr(startDate, -1);
  const hit = readHistory().find((e) => e.endDate === prev);
  return hit ? { ...hit.last } : null;
}

/* ------------------------------------------------------------------ */
/* Input helpers                                                       */
/* ------------------------------------------------------------------ */

/** Splits names typed with commas or new lines; trims, removes blanks and duplicates. */
export function parseNames(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\n;]+/)) {
    const name = part.trim().replace(/\s+/g, ' ');
    if (!name) continue;
    const key = lower(name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

export function listDates(start: string, end: string): string[] {
  const out: string[] = [];
  if (!start || !end || end < start) return out;
  let d = start;
  while (d <= end && out.length <= QUICK_LIST_MAX_DAYS) {
    out.push(d);
    d = addDaysToDateStr(d, 1);
  }
  return out;
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateQuickSettings(s: QuickSettings): string | null {
  const { minDate, maxDate } = getCalendarBounds();
  if (s.names.length < 3) return 'En az üç kişi adı yazın (virgülle ya da alt alta).';
  if (s.names.length > QUICK_LIST_MAX_PEOPLE) return `En fazla ${QUICK_LIST_MAX_PEOPLE} kişi ekleyebilirsiniz.`;
  if (!s.startDate || !s.endDate) return 'Başlangıç ve bitiş tarihini seçin.';
  if (s.endDate < s.startDate) return 'Bitiş tarihi başlangıçtan önce olamaz.';
  if (s.startDate < minDate || s.endDate > maxDate) {
    return `Tarihler ${fmt(minDate)} ile ${fmt(maxDate)} arasında olmalı.`;
  }
  if (listDates(s.startDate, s.endDate).length > QUICK_LIST_MAX_DAYS) return `Bir listede en fazla ${QUICK_LIST_MAX_DAYS} gün olabilir.`;
  if (s.period && isWeekly(s.period)) {
    if (getWeekdayIndexFromDateStr(s.startDate) !== 0) return 'Haftalık liste Pazartesi günü başlamalı.';
    if (getWeekdayIndexFromDateStr(s.endDate) !== 6) return 'Haftalık liste Pazar günü bitmeli.';
  }
  if (s.shifts.length === 0) return 'En az bir vardiya tanımlayın.';
  const ids = new Set(s.shifts.map((x) => x.id));
  for (const sh of s.shifts) {
    if (!TIME_RE.test(sh.start) || !TIME_RE.test(sh.end)) return `${sh.label} saatlerini SS:DD biçiminde girin.`;
    if (!Number.isInteger(sh.count) || sh.count < 0 || sh.count > QUICK_LIST_MAX_PEOPLE) {
      return `${sh.label} için kişi sayısı 0 ile ${QUICK_LIST_MAX_PEOPLE} arasında olmalı.`;
    }
    if (sh.weekendCount != null && (!Number.isInteger(sh.weekendCount) || sh.weekendCount < 0 || sh.weekendCount > QUICK_LIST_MAX_PEOPLE)) {
      return `${sh.label} için hafta sonu kişi sayısı 0 ile ${QUICK_LIST_MAX_PEOPLE} arasında olmalı (boş bırakılabilir).`;
    }
    if (sh.nextDay !== 'auto' && sh.nextDay !== 'off' && !ids.has(sh.nextDay)) return `${sh.label} için sonraki gün kuralı geçersiz.`;
  }
  if (s.maxDaysOff != null && (!Number.isFinite(s.maxDaysOff) || s.maxDaysOff < 0)) return 'Boş gün sınırı geçersiz.';
  if (s.maxOvertimeGap != null && (!Number.isFinite(s.maxOvertimeGap) || s.maxOvertimeGap < 0)) return 'Fazla mesai farkı sınırı geçersiz.';
  if (s.shifts.every((x) => x.count === 0 && !x.weekendCount)) return 'En az bir vardiyada kişi sayısı 1 veya daha fazla olmalı.';
  return null;
}

const holidayCache = new Map<number, Map<string, { name: string; halfDay?: boolean }>>();
function holidaysOf(year: number) {
  let m = holidayCache.get(year);
  if (!m) {
    m = new Map(listSpecialDays(year).filter((d) => d.kind === 'holiday').map((d) => [d.dateStr, { name: d.name, halfDay: d.halfDay }]));
    holidayCache.set(year, m);
  }
  return m;
}

export function dayInfo(dateStr: string, fullDayHours: number = QUICK_DAILY_HOURS): QuickDayInfo {
  const weekday = getWeekdayIndexFromDateStr(dateStr);
  const hol = holidaysOf(Number(dateStr.slice(0, 4))).get(dateStr);
  const isWeekend = weekday >= 5;
  const fullHoliday = Boolean(hol && !hol.halfDay);
  const weekendLike = isWeekend || fullHoliday;
  // Same rule as the team's dayOwedHours: weekday = fullDayHours, arife = scaled half day,
  // weekend / resmî tatil 0. fullDayHours comes from the weekly mandatory hours (40 → 8).
  const requiredHours = weekendLike ? 0 : hol?.halfDay ? halfDayHoursFor(fullDayHours) : fullDayHours;
  return { dateStr, weekday, weekendLike, holidayName: hol?.name, requiredHours };
}

/** Blank matrix (only manual cells filled) for the current settings. */
export function buildBlankCells(names: string[], dates: string[], manual: QuickManualMap): QuickCell[][] {
  return names.map((name) => dates.map((d) => manual[name]?.[d] ?? { code: '' }));
}

/* ------------------------------------------------------------------ */
/* Generator                                                           */
/* ------------------------------------------------------------------ */

const MAX_CHAIN = 4;

/**
 * Optional inputs used when a team schedule runs through the same engine:
 * the team's own calendar (holidays, admin leave, per-day counts), who may
 * take which shift on which day, and weekend balance carried from earlier months.
 */
export interface QuickEngineHooks {
  /** Day info per date (replaces the built-in Turkish calendar) */
  days?: QuickDayInfo[];
  /** Hours per shift id (replaces the start/end calculation) */
  hours?: Record<string, number>;
  /** People needed on day index d for a shift (replaces count / weekendCount) */
  need?: (d: number, shiftId: string) => number;
  /** False when person p may not take the shift on day d (exempt, not on the day's list…) */
  allowed?: (p: number, d: number, shiftId: string) => boolean;
  /** Added to each person's weekend share (carried from earlier months) */
  weekendCarry?: number[];
  /** Owed hours per person (replaces day hours minus izin / rapor days) */
  required?: number[];
  /** Extra cost when choosing who takes a shift (lower = preferred) */
  extraScore?: (p: number, d: number, shiftId: string, codeAt: (p: number, d: number) => QuickCode) => number;
  /**
   * "Çizelgeyi Yenile": a non-zero seed breaks near-ties in a different order, so the same
   * rules give another valid schedule. Hard rules are checked as always.
   */
  seed?: number;
}

/** Short shortage count from the warnings ("… için yeterli kişi yok"). */
const shortages = (warnings: string[]) => warnings.filter((w) => w.includes('yeterli kişi yok')).length;

/**
 * True when b keeps every hard line a holds: nobody (more) below owed hours, the same
 * or a lower overtime rung, günaşırı gap within one (or no worse), free-day limit and
 * daily headcounts no worse.
 */
export function holdsHardLines(a: { balance?: QuickBalance; warnings: string[] }, b: { balance?: QuickBalance; warnings: string[] }): boolean {
  const x = a.balance;
  const y = b.balance;
  if (!x || !y) return true;
  return (
    (y.belowOwed ?? 0) <= (x.belowOwed ?? 0) &&
    (y.overtimeRung ?? 0) <= (x.overtimeRung ?? 0) &&
    y.alternateSpread <= Math.max(x.alternateSpread, 1) &&
    y.offViolations <= x.offViolations &&
    shortages(b.warnings) <= shortages(a.warnings)
  );
}

/** Same codes in every cell? */
export function sameCodes(a: QuickCell[][], b: QuickCell[][]): boolean {
  return a.length === b.length && a.every((row, p) => row.length === b[p].length && row.every((c, d) => c.code === b[p][d].code));
}

/** Next seed after the one shown (seeds spread out so neighbours differ). */
export const nextSeed = (prev?: number, i = 1) => (((prev ?? 0) + i * 2654435761) >>> 0) || 1;

/**
 * "Çizelgeyi Yenile": another schedule from the same rules and manual cells, different
 * from the one shown and holding every hard line it held. null when no such version
 * turns up within a few tries.
 */
export function generateQuickAlternative(
  settings: QuickSettings,
  manual: QuickManualMap,
  shown: QuickListResult,
  hooks: QuickEngineHooks = {},
  tries = 12
): QuickListResult | null {
  for (let i = 1; i <= tries; i++) {
    const r = generateQuickList(settings, manual, { ...hooks, seed: nextSeed(shown.seed, i) });
    if (!sameCodes(r.cells, shown.cells) && holdsHardLines(shown, r)) return r;
  }
  return null;
}

export function generateQuickList(settings: QuickSettings, manual: QuickManualMap, hooks: QuickEngineHooks = {}): QuickListResult {
  const names = settings.names;
  const n = names.length;
  const shifts = settings.shifts;
  const byId = new Map(shifts.map((s) => [s.id, s]));
  const dates = listDates(settings.startDate, settings.endDate);
  const dayHours = dailyFullHours(settings.weeklyHours);
  const days = hooks.days ?? dates.map((d) => dayInfo(d, dayHours));
  const D = dates.length;
  const hours: Record<string, number> = Object.fromEntries(shifts.map((s) => [s.id, hooks.hours?.[s.id] ?? shiftHoursOf(s)]));
  const needOf = (d: number, sh: QuickShift) => (hooks.need ? hooks.need(d, sh.id) : shiftNeed(sh, days[d].weekendLike));
  // "Özel Durum · Sadece X vardiyası": a restricted person may take only that one work shift.
  const restrictOf = settings.restrictShift ?? [];
  const restrictOk = (p: number, c: QuickCode) => {
    const r = restrictOf[p];
    if (!r) return true;
    // Only work-shift placements are restricted; Nİ / izin / rapor / boş stay allowed.
    return !byId.has(c) || c === r;
  };
  const allowedAt = (p: number, d: number, c: QuickCode) =>
    (hooks.allowed ? hooks.allowed(p, d, c) : true) && restrictOk(p, c);
  const isWork = (c: QuickCode) => byId.has(c);
  const hoursOf = (c: QuickCode) => hours[c] ?? 0;
  const label = (c: QuickCode) => byId.get(c)?.label ?? codeLabel(shifts, c);
  const warnings: string[] = [];

  const cells: QuickCell[][] = buildBlankCells(names, dates, manual).map((row) => row.map((c) => ({ ...c })));
  const isManual = (p: number, d: number) => Boolean(cells[p][d].manual);
  const isForced = (p: number, d: number) => Boolean(cells[p][d].forced);
  const code = (p: number, d: number): QuickCode => (d >= 0 && d < D ? cells[p][d].code : '');

  // Running totals
  const worked = names.map(() => 0);
  const counts = names.map(() => Object.fromEntries(shifts.map((s) => [s.id, 0])) as Record<string, number>);
  const wkDuties = names.map(() => 0);
  const addWork = (p: number, d: number, c: QuickCode, sign = 1) => {
    if (!isWork(c)) return;
    worked[p] += sign * hoursOf(c);
    counts[p][c] += sign;
    if (days[d].weekendLike) wkDuties[p] += sign;
  };
  for (let p = 0; p < n; p++) for (let d = 0; d < D; d++) addWork(p, d, code(p, d));

  /** Writes the next-day rule of shift `c` (worked on day d) into day d+1, following chains. */
  const applyRule = (p: number, d: number, c: QuickCode, depth = 0, conflicts?: string[]) => {
    const rule = byId.get(c)?.nextDay ?? 'auto';
    const t = d + 1;
    if (rule === 'auto' || t < 0 || t >= D || depth > MAX_CHAIN) return;
    const next = cells[p][t];
    if (next.manual) {
      const clash = rule === 'off' ? isWork(next.code) : isWork(next.code) && next.code !== rule;
      if (clash && conflicts) {
        conflicts.push(
          `${names[p]}: ${fmt(dates[t])} için "${label(c)}" sonrası ${rule === 'off' ? 'boş gün' : `"${label(rule)}"`} gerekiyor, ancak elle "${label(next.code)}" girilmiş.`
        );
      }
      return;
    }
    if (rule === 'off') {
      if (next.code === '' || next.forced) cells[p][t] = { code: 'Nİ', forced: true };
      return;
    }
    if (next.code !== '' && !next.forced) return;
    if (next.forced && isWork(next.code)) return; // already chained
    cells[p][t] = { code: rule, forced: true };
    addWork(p, t, rule);
    applyRule(p, t, rule, depth + 1, conflicts);
  };

  /** Removes what shift `c` on day d wrote into the following days. */
  const clearRule = (p: number, d: number, c: QuickCode, depth = 0) => {
    const rule = byId.get(c)?.nextDay ?? 'auto';
    const t = d + 1;
    if (rule === 'auto' || t >= D || depth > MAX_CHAIN) return;
    const next = cells[p][t];
    if (!next.forced) return;
    if (isWork(next.code)) {
      clearRule(p, t, next.code, depth + 1);
      addWork(p, t, next.code, -1);
    }
    cells[p][t] = { code: '' };
  };

  // Rules from hand-entered shifts, and from the previous period's last day.
  const conflicts: string[] = [];
  const prevLast = settings.prevLast ?? {};
  const prevByLower = new Map(Object.entries(prevLast).map(([k, v]) => [lower(k), v]));
  for (let p = 0; p < n; p++) {
    const carried = prevByLower.get(lower(names[p]));
    if (carried && isWork(carried)) applyRule(p, -1, carried, 0, conflicts);
    for (let d = 0; d < D; d++) if (isManual(p, d) && isWork(code(p, d))) applyRule(p, d, code(p, d), 0, conflicts);
  }
  warnings.push(...conflicts.map((w) => w.replace(/^(.+?): (\d\d\.\d\d\.\d{4}) için/, (m, who, date) => (date === fmt(dates[0]) && prevByLower.has(lower(who)) ? `${who}: önceki dönemin son günü nedeniyle ${date} için` : m))));

  // Weekly leave ("Haftalık izin günü sayısı" + izin tipi): place forced Hİ rest days per
  // person before the fill, so owed hours and availability already reflect them. A missing
  // entry or type 'random' keeps today's behaviour (no forced weekly day).
  const leaveByLower = new Map(Object.entries(settings.leaveModes ?? {}).map(([k, v]) => [lower(k), v]));
  if ([...leaveByLower.values()].some((lv) => lv && lv.type !== 'random')) {
    const leaveSeed = hooks.seed ? Math.floor(hooks.seed) >>> 0 : 0;
    const lpick = (p: number, w: number, k: number) => {
      let h = ((leaveSeed + 0x9e3779b9) ^ Math.imul(p + 1, 2654435761) ^ Math.imul(w + 1, 40503) ^ Math.imul(k + 1, 1013904223)) >>> 0;
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    // Group day indices into weeks (a new week begins on Monday / at the first day).
    const weeks: number[][] = [];
    for (let d = 0; d < D; d++) {
      if (d === 0 || days[d].weekday === 0) weeks.push([]);
      weeks[weeks.length - 1].push(d);
    }
    const placeRest = (p: number, d: number) => {
      const c = cells[p][d];
      if (c.manual || c.forced || c.code !== '') return;
      cells[p][d] = { code: 'Hİ', forced: true };
    };
    const isOpen = (p: number, d: number) => cells[p][d].code === '' && !cells[p][d].manual && !cells[p][d].forced;
    for (let p = 0; p < n; p++) {
      const lv = leaveByLower.get(lower(names[p]));
      if (!lv || lv.type === 'random') continue;
      weeks.forEach((wk, w) => {
        // Day count: a fixed 1/2, or 'random' = 1 or 2, varying week to week (seeded).
        const need = lv.count === 'random' ? (lpick(p, w, 99) < 0.5 ? 1 : 2) : lv.count === 2 ? 2 : 1;
        // weekday = Pazartesi–Cuma çalışma günleri; weekend = Cumartesi–Pazar.
        const pool = wk.filter((d) =>
          lv.type === 'weekend' ? days[d].weekday >= 5 : days[d].weekday <= 4 && !days[d].weekendLike
        );
        const open = pool
          .filter((d) => isOpen(p, d))
          .map((d, i) => ({ d, r: lpick(p, w, i) }))
          .sort((a, b) => a.r - b.r);
        for (let i = 0; i < Math.min(need, open.length); i++) placeRest(p, open[i].d);
      });
    }
  }

  // Hours owed: weekday hours minus excused days (izin, rapor, not) and weekly leave (Hİ).
  // Part-time people: their contracted target replaces owed hours (and no Hİ deduction).
  const partTimeOf = (p: number) => settings.partTime?.[p] ?? null;
  const required = (
    hooks.required ??
    names.map((_, p) => {
      const pt = partTimeOf(p);
      if (pt) return partTimeRequired(pt, D);
      return days.reduce((acc, day, d) => acc + (EXCUSED.includes(code(p, d)) ? 0 : day.requiredHours), 0);
    })
  ).map((base, p) =>
    partTimeOf(p) ? base : base - days.reduce((acc, day, d) => acc + (code(p, d) === 'Hİ' ? day.requiredHours : 0), 0)
  );

  // Weekend balance target: share of weekend slots by available weekend days.
  const limitAlt = alternateLimit(settings.maxAlternate);
  const wkAvail = names.map((_, p) =>
    days.reduce((acc, day, d) => acc + (day.weekendLike && !['Yİ', 'R', 'NOT', 'B', 'Hİ'].includes(code(p, d)) ? 1 : 0), 0)
  );
  const wkSlots = days.reduce((acc, day, d) => acc + (day.weekendLike ? shifts.reduce((a, s) => a + needOf(d, s), 0) : 0), 0);
  const sumAvail = wkAvail.reduce((a, b) => a + b, 0);
  const wkTarget = wkAvail.map((a, p) => (sumAvail > 0 ? (wkSlots * a) / sumAvail : 0) + (a > 0 ? hooks.weekendCarry?.[p] ?? 0 : 0));

  const prevDuty = names.map((name) => prevDayDuty(settings, name));
  /** Index -1 is the previous period's last day. */
  const isDutyAt = (p: number, d: number) => (d === -1 ? prevDuty[p] : d >= 0 && d < D && isDutyShift(byId.get(cells[p][d].code)));
  /** Hard rule: a nöbet on the previous period's last day forbids a nöbet on day index 1. */
  const boundaryBan = (p: number, d: number, c: QuickCode) => d === 1 && prevDuty[p] && isDutyShift(byId.get(c));
  /** Length of the every-other-day nöbet run if p took a nöbet on day d. */
  const alternateRun = (p: number, d: number): number => {
    let n = 1;
    for (let k = d - 2; isDutyAt(p, k); k -= 2) n++;
    for (let k = d + 2; isDutyAt(p, k); k += 2) n++;
    return n;
  };

  /** Can person p start shift c on day d, including what its next-day rule needs? */
  const canTake = (p: number, d: number, c: QuickCode, depth = 0): boolean => {
    const cur = cells[p][d];
    if (cur.code !== '' || cur.manual) return false;
    if (!allowedAt(p, d, c)) return false;
    if (boundaryBan(p, d, c)) return false;
    if (Number.isFinite(limitAlt) && isDutyShift(byId.get(c)) && alternateRun(p, d) > limitAlt) return false;
    const rule = byId.get(c)?.nextDay ?? 'auto';
    const t = d + 1;
    if (rule === 'auto' || t >= D) return true;
    const next = cells[p][t];
    if (rule === 'off') return next.manual ? !isWork(next.code) : next.code === '';
    if (next.manual) return next.code === rule;
    if (depth >= MAX_CHAIN) return next.code === '';
    return canTake(p, t, rule, depth + 1);
  };
  const place = (p: number, d: number, c: QuickCode) => {
    cells[p][d] = { code: c };
    addWork(p, d, c);
    applyRule(p, d, c);
  };
  const unplace = (p: number, d: number) => {
    const c = code(p, d);
    clearRule(p, d, c);
    addWork(p, d, c, -1);
    cells[p][d] = { code: '' };
  };
  /** Hours a shift brings including the shifts its rule chains in. */
  const chainHours = (c: QuickCode, depth = 0): number => {
    const rule = byId.get(c)?.nextDay ?? 'auto';
    return hoursOf(c) + (rule !== 'auto' && rule !== 'off' && depth < MAX_CHAIN ? chainHours(rule, depth + 1) : 0);
  };

  const progressOf = (d: number) => (d + 1) / D;
  const limitOff = alternateLimit(settings.maxDaysOff);
  const weightOf = (c: QuickCode) => {
    const sh = byId.get(c);
    return sh?.kind === 'night' ? 25 : sh?.kind === 'mid' ? 20 : 3;
  };
  const isDutyCode = (c: QuickCode) => isDutyShift(byId.get(c));
  const dutyCount = names.map(() => 0);
  const mesaiCount = names.map(() => 0);
  const recount = () => {
    for (let p = 0; p < n; p++) {
      dutyCount[p] = 0;
      mesaiCount[p] = 0;
      for (let d = 0; d < D; d++) {
        const c = cells[p][d].code;
        if (!isWork(c)) continue;
        if (isDutyCode(c)) dutyCount[p]++;
        else mesaiCount[p]++;
      }
    }
  };
  recount();
  /** Free days (boş or Nİ) right before day d. */
  const offBefore = (p: number, d: number) => {
    let k = 0;
    for (let x = d - 1; x >= 0 && (cells[p][x].code === '' || cells[p][x].code === 'Nİ'); x--) k++;
    return k;
  };
  const seed = hooks.seed ? Math.floor(hooks.seed) >>> 0 : 0;
  const codeHash = (c: string) => [...c].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
  /** Stable pseudo-random 0..1 per (seed, person, day, shift); 0 without a seed. */
  const jitter = (p: number, d: number, c: string) => {
    if (!seed) return 0;
    let h = (seed ^ Math.imul(p + 1, 73856093) ^ Math.imul(d + 1, 19349663) ^ codeHash(c)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const score = (p: number, d: number, c: QuickCode) => {
    const day = days[d];
    let s = jitter(p, d, c) * 40;
    if (day.weekendLike) {
      s += (wkDuties[p] - wkTarget[p]) * 100;
      if (wkDuties[p] === 0 && wkAvail[p] > 0) s -= 400;
    }
    // Stay close to owed hours along the way.
    s += (worked[p] - required[p] * progressOf(d)) * 2;
    s += counts[p][c] * weightOf(c);
    if (isDutyCode(c)) {
      s += dutyCount[p] * 15;
      // Keep nöbets apart: günaşırı (2 days) costs most, 3 days a little.
      if (isDutyAt(p, d - 2) || isDutyAt(p, d + 2)) s += 350;
      if (isDutyAt(p, d - 3) || isDutyAt(p, d + 3)) s += 40;
    } else {
      s += mesaiCount[p] * 4;
    }
    // Someone at the free-day limit should work today.
    if (Number.isFinite(limitOff) && offBefore(p, d) >= limitOff) s -= 3000;
    if (hooks.extraScore) s += hooks.extraScore(p, d, c, code);
    return s + ((p + d) % n) * 0.01;
  };

  // 1) Daily coverage: shifts with a next-day rule first (they constrain most), nights before days.
  const fillOrder = [...shifts].sort(
    (a, b) =>
      Number(a.nextDay === 'auto') - Number(b.nextDay === 'auto') ||
      Number(a.kind !== 'night') - Number(b.kind !== 'night') ||
      shifts.indexOf(a) - shifts.indexOf(b)
  );
  for (let d = 0; d < D; d++) {
    for (const sh of fillOrder) {
      const need = needOf(d, sh);
      let have = cells.reduce((acc, row) => acc + (row[d].code === sh.id ? 1 : 0), 0);
      while (have < need) {
        const pool = names.map((_, p) => p).filter((p) => canTake(p, d, sh.id));
        if (pool.length === 0) {
          const banned = d === 1 && isDutyShift(sh) ? names.filter((_, p) => prevDuty[p] && cells[p][d].code === '').length : 0;
          warnings.push(
            `${fmt(dates[d])}: ${sh.label} için yeterli kişi yok (${have}/${need})${
              banned ? `; önceki dönemin son günü nöbet tutan ${banned} kişi bu gün nöbete yazılamaz (günaşırı)` : ''
            }.`
          );
          break;
        }
        pool.sort((a, b) => score(a, d, sh.id) - score(b, d, sh.id));
        place(pool[0], d, sh.id);
        recount();
        have += 1;
      }
    }
  }

  const movable = (p: number, d: number) => isWork(code(p, d)) && !isManual(p, d) && !isForced(p, d);

  // 2) Weekend balance: move weekend shifts from over-target to under-target people.
  const wkMaxDev = () => Math.max(0, ...names.map((_, p) => (wkAvail[p] > 0 ? Math.abs(wkDuties[p] - wkTarget[p]) : 0)));
  const rel = (p: number) => wkDuties[p] - wkTarget[p];
  for (let iter = 0; iter < 400; iter++) {
    if (wkMaxDev() <= 1 + 1e-9) break;
    const order = names.map((_, p) => p).filter((p) => wkAvail[p] > 0);
    const donors = [...order].sort((a, b) => rel(b) - rel(a));
    const receivers = [...order].sort((a, b) => rel(a) - rel(b));
    let moved = false;
    outer: for (const dn of donors) {
      for (const rc of receivers) {
        if (dn === rc || rel(dn) - rel(rc) <= 1 + 1e-9) continue;
        for (let d = 0; d < D; d++) {
          if (!days[d].weekendLike || !movable(dn, d)) continue;
          const c = code(dn, d);
          if (!canTake(rc, d, c)) continue;
          const before = rel(dn) - rel(rc);
          unplace(dn, d);
          if (!canTake(rc, d, c)) {
            place(dn, d, c);
            continue;
          }
          place(rc, d, c);
          if (rel(dn) - rel(rc) >= before) {
            // chained weekend days moved too and made it worse: undo
            unplace(rc, d);
            place(dn, d, c);
            continue;
          }
          moved = true;
          break outer;
        }
      }
    }
    if (!moved) break;
  }

  // 3) Local search over one objective: nöbet / mesai / günaşırı counts within one of each
  //    other, nöbets spread apart, weekend balance kept, overtime evened out, free-day limit.
  const availDays = names.map((_, p) => days.reduce((a, _d, d) => a + (UNAVAILABLE.includes(code(p, d)) ? 0 : 1), 0));
  const sumAvailDays = availDays.reduce((a, b) => a + b, 0);
  const active = names.map((_, p) => p).filter((p) => availDays[p] > 0);
  const st = names.map(() => ({ duty: 0, mesai: 0, alt: 0, close: 0, off: 0 }));
  const personStats = (p: number) => {
    let duty = 0;
    let mesai = 0;
    let alt = 0;
    let close = 0;
    let off = 0;
    let lastDuty = prevDuty[p] ? -1 : -100;
    let run = 0;
    const row = cells[p];
    for (let d = 0; d < D; d++) {
      const c = row[d].code;
      if (c === '' || c === 'Nİ') {
        run++;
        if (run > limitOff) off++;
      } else run = 0;
      if (!isWork(c)) continue;
      if (isDutyCode(c)) {
        duty++;
        const gap = d - lastDuty;
        if (gap === 2) alt++;
        else if (gap === 3) close += 2;
        else if (gap === 4) close += 1;
        lastDuty = d;
      } else mesai++;
    }
    st[p] = { duty, mesai, alt, close, off };
  };
  for (let p = 0; p < n; p++) personStats(p);
  const totalDuty = () => st.reduce((a, x) => a + x.duty, 0);
  const totalMesai = () => st.reduce((a, x) => a + x.mesai, 0);
  // Work shares from owed hours (see hourShares); total hours stay fixed by the swaps.
  const shares = hourShares(required, worked.reduce((a, b) => a + b, 0), active);
  const gapGoal = overtimeGapTarget(settings, hours);
  const otTol = gapGoal.target;
  const ladderLimit = gapGoal.set ? gapGoal.target : Infinity;
  const objective = () => {
    if (active.length === 0) return 0;
    const tD = totalDuty();
    const tM = totalMesai();
    let dMin = Infinity, dMax = -Infinity, mMin = Infinity, mMax = -Infinity, aMin = Infinity, aMax = -Infinity;
    let rMin = Infinity, rMax = -Infinity, wkDev = 0, sumAlt = 0, sumClose = 0, sumOff = 0, otSum = 0;
    let sqD = 0, sqM = 0, under = 0;
    for (const p of active) {
      const x = st[p];
      const dd = x.duty - tD * shares[p];
      const md = x.mesai - tM * shares[p];
      sqD += dd * dd;
      sqM += md * md;
      dMin = Math.min(dMin, dd); dMax = Math.max(dMax, dd);
      mMin = Math.min(mMin, md); mMax = Math.max(mMax, md);
      aMin = Math.min(aMin, x.alt); aMax = Math.max(aMax, x.alt);
      const w = x.duty + x.mesai;
      if (w > 0) { const r = x.duty / w; rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); }
      if (wkAvail[p] > 0) wkDev = Math.max(wkDev, Math.abs(wkDuties[p] - wkTarget[p]));
      sumAlt += x.alt; sumClose += x.close; sumOff += x.off;
      otSum += worked[p] - required[p];
    }
    const altMean = sumAlt / active.length;
    let sqA = 0;
    for (const p of active) sqA += (st[p].alt - altMean) ** 2;
    // Overtime (worked − owed) is the goal: owed hours already drop with izin / rapor,
    // so equal overtime means the person on leave is not left behind or overloaded.
    const otMean = otSum / active.length;
    let otDev = 0;
    let otMin = Infinity;
    let otMax = -Infinity;
    for (const p of active) {
      const o = worked[p] - required[p];
      // within half a rung of the mean is already even: leave room for nöbet / mesai ±1
      otDev += Math.max(0, Math.abs(o - otMean) - LADDER_STEP / 2);
      otMin = Math.min(otMin, o);
      otMax = Math.max(otMax, o);
      if (o < 0) under -= o;
    }
    // 8 h ladder: each rung up costs about one nöbet / mesai step.
    const otSpread = otMax - otMin;
    // Same ladder whatever the limit, so a higher limit never ends on a higher rung;
    // getting back under the limit is the repair pass's job (step 6).
    const rung = ladderIndex(otSpread, Infinity);
    const ex = (v: number) => Math.max(0, v - 1 - 1e-9);
    return (
      4000 * ex(wkDev) +
      900 * ex(dMax - dMin) + 300 * (dMax - dMin) +
      900 * ex(aMax - aMin) + 150 * (aMax - aMin) +
      900 * ex(mMax - mMin) + 100 * (mMax - mMin) +
      (rMax > rMin ? 200 * (rMax - rMin) : 0) +
      200 * sqD + 120 * sqM + 120 * sqA +
      60 * sumAlt + 8 * sumClose +
      (Number.isFinite(limitOff) ? 1500 * sumOff : 0) +
      40 * otDev +
      800 * rung +
      // hard floor: nobody below their owed hours
      1500 * under
    );
  };

  const started = Date.now();
  const budgetMs = 1500;
  let best = objective();
  const tryMove = (apply: () => boolean, revert: () => void, who: number[]): boolean => {
    const saved = who.map((p) => st[p]);
    if (!apply()) return false;
    who.forEach(personStats);
    const val = objective();
    if (val < best - 1e-6) {
      best = val;
      return true;
    }
    revert();
    who.forEach((p, i) => (st[p] = saved[i]));
    return false;
  };
  for (let sweep = 0; sweep < 60 && Date.now() - started < budgetMs; sweep++) {
    let improved = false;
    for (let d = 0; d < D && Date.now() - started < budgetMs; d++) {
      for (let p = 0; p < n; p++) {
        if (!movable(p, d)) continue;
        const c = code(p, d);
        for (let q = 0; q < n; q++) {
          if (q === p || !movable(p, d) || code(p, d) !== c) continue;
          const cq = code(q, d);
          if (cq === '') {
            // Hand the shift to someone free that day.
            if (!canTake(q, d, c)) continue;
            const ok = tryMove(
              () => {
                unplace(p, d);
                if (!canTake(q, d, c)) {
                  place(p, d, c);
                  return false;
                }
                place(q, d, c);
                return true;
              },
              () => {
                unplace(q, d);
                place(p, d, c);
              },
              [p, q]
            );
            if (ok) improved = true;
          } else if (isWork(cq) && cq !== c && movable(q, d) && isDutyCode(cq) !== isDutyCode(c)) {
            // Swap a nöbet and a mesai between two people on the same day.
            const ok = tryMove(
              () => {
                unplace(p, d);
                unplace(q, d);
                if (canTake(p, d, cq) && canTake(q, d, c)) {
                  place(p, d, cq);
                  if (canTake(q, d, c)) {
                    place(q, d, c);
                    return true;
                  }
                  unplace(p, d);
                }
                place(p, d, c);
                place(q, d, cq);
                return false;
              },
              () => {
                unplace(p, d);
                unplace(q, d);
                place(p, d, c);
                place(q, d, cq);
              },
              [p, q]
            );
            if (ok) improved = true;
          }
        }
      }
    }
    if (!improved) break;
  }

  // Segment swap: exchange p's and q's cells on days d..e. Daily coverage stays exact;
  // the swap is kept only if both rows still follow every next-day rule, the
  // günaşırı limit and the day's allowed list. Works even when rows are full.
  const ruleOk = (p: number, from: number, to: number): boolean => {
    for (let t = Math.max(0, from - 1); t <= Math.min(D - 1, to); t++) {
      const c = cells[p][t].code;
      const rule = isWork(c) ? byId.get(c)?.nextDay ?? 'auto' : 'auto';
      if (t + 1 >= D) continue;
      const next = cells[p][t + 1];
      if (rule === 'off') {
        if (isWork(next.code)) return false;
      } else if (rule !== 'auto') {
        if (next.code !== rule) return false;
      } else if (next.forced) {
        return false;
      }
      if (next.forced && rule === 'off' && next.code !== 'Nİ' && next.code !== '') return false;
    }
    for (let t = from; t <= to; t++) {
      const c = cells[p][t].code;
      if (isWork(c) && !allowedAt(p, t, c)) return false;
      if (boundaryBan(p, t, c)) return false;
    }
    if (Number.isFinite(limitAlt)) {
      let run = prevDuty[p] ? 1 : 0;
      let last = prevDuty[p] ? -1 : -100;
      for (let t = 0; t < D; t++) {
        if (!isDutyAt(p, t)) continue;
        run = t - last === 2 ? run + 1 : 1;
        last = t;
        if (run > limitAlt) return false;
      }
    }
    return true;
  };
  const swapCells = (p: number, q: number, d: number, e: number) => {
    for (let t = d; t <= e; t++) {
      const a = cells[p][t];
      const b = cells[q][t];
      addWork(p, t, a.code, -1);
      addWork(q, t, b.code, -1);
      cells[p][t] = b;
      cells[q][t] = a;
      addWork(p, t, b.code);
      addWork(q, t, a.code);
    }
  };
  const segmentSwap = (p: number, q: number, d: number, e: number) => ({
    apply: (): boolean => {
      for (let t = d; t <= e; t++) {
        if (isManual(p, t) || isManual(q, t)) return false;
      }
      if (isForced(p, d) || isForced(q, d)) return false;
      let differs = false;
      for (let t = d; t <= e; t++) if (cells[p][t].code !== cells[q][t].code) differs = true;
      if (!differs) return false;
      swapCells(p, q, d, e);
      if (ruleOk(p, d, e) && ruleOk(q, d, e)) return true;
      swapCells(p, q, d, e);
      return false;
    },
    revert: () => swapCells(p, q, d, e),
  });
  const segBudget = Date.now() + 1500;
  for (let sweep = 0; sweep < 30 && Date.now() < segBudget; sweep++) {
    let improved = false;
    for (let d = 0; d < D && Date.now() < segBudget; d++) {
      for (const p of active) {
        for (const q of active) {
          if (q <= p) continue;
          for (let len = 0; len < 3 && d + len < D; len++) {
            const mv = segmentSwap(p, q, d, d + len);
            if (tryMove(mv.apply, mv.revert, [p, q])) improved = true;
          }
        }
      }
    }
    if (!improved) break;
  }

  // 4) Cross-day nöbet swaps: p's nöbet on d1 ↔ q's nöbet on d2. Daily coverage and
  //    counts stay; spacing changes, which is what breaks günaşırı runs apart.
  const dutyDays = (p: number) => {
    const out: number[] = [];
    for (let d = 0; d < D; d++) if (movable(p, d) && isDutyCode(code(p, d))) out.push(d);
    return out;
  };
  const crossSwap = (p: number, d1: number, q: number, d2: number) => {
    const c1 = code(p, d1);
    const c2 = code(q, d2);
    return {
      apply: (): boolean => {
        unplace(p, d1);
        unplace(q, d2);
        if (canTake(q, d1, c1)) {
          place(q, d1, c1);
          if (canTake(p, d2, c2)) {
            place(p, d2, c2);
            return true;
          }
          unplace(q, d1);
        }
        place(p, d1, c1);
        place(q, d2, c2);
        return false;
      },
      revert: () => {
        unplace(q, d1);
        unplace(p, d2);
        place(p, d1, c1);
        place(q, d2, c2);
      },
    };
  };
  const nearDuty = (p: number, d: number) => isDutyAt(p, d - 2) || isDutyAt(p, d + 2) || isDutyAt(p, d - 3) || isDutyAt(p, d + 3);
  const crossBudget = Date.now() + 1200;
  for (let sweep = 0; sweep < 20 && Date.now() < crossBudget; sweep++) {
    let improved = false;
    for (const p of active) {
      if (st[p].alt === 0 && st[p].close === 0) continue;
      for (const d1 of dutyDays(p)) {
        if (!nearDuty(p, d1) || !movable(p, d1) || !isDutyCode(code(p, d1))) continue;
        for (const q of active) {
          if (q === p) continue;
          for (const d2 of dutyDays(q)) {
            if (d2 === d1 || Date.now() > crossBudget) continue;
            if (!movable(p, d1) || !isDutyCode(code(p, d1)) || !movable(q, d2) || !isDutyCode(code(q, d2))) continue;
            const mv = crossSwap(p, d1, q, d2);
            if (tryMove(mv.apply, mv.revert, [p, q])) improved = true;
          }
        }
      }
    }
    if (!improved) break;
  }

  // 5) Günaşırı repair: while the günaşırı counts differ by more than one, take any swap
  //    that lowers the gap without breaking weekend, nöbet / mesai or free-day limits.
  const metrics = () => {
    const tD = totalDuty();
    const tM = totalMesai();
    let aMin = Infinity, aMax = -Infinity, dMin = Infinity, dMax = -Infinity, mMin = Infinity, mMax = -Infinity, off = 0, wk = 0;
    for (const p of active) {
      const x = st[p];
      aMin = Math.min(aMin, x.alt); aMax = Math.max(aMax, x.alt);
      const dd = x.duty - tD * shares[p];
      const md = x.mesai - tM * shares[p];
      dMin = Math.min(dMin, dd); dMax = Math.max(dMax, dd);
      mMin = Math.min(mMin, md); mMax = Math.max(mMax, md);
      off += x.off;
      if (wkAvail[p] > 0) wk = Math.max(wk, Math.abs(wkDuties[p] - wkTarget[p]));
    }
    const altSpread = active.length ? aMax - aMin : 0;
    const atMax = active.filter((p) => st[p].alt === aMax).length;
    const under = active.reduce((a, p) => a + Math.max(0, required[p] - worked[p]), 0);
    return { altSpread, atMax, dSpread: dMax - dMin, mSpread: mMax - mMin, off, wk, under, sumAlt: active.reduce((a, p) => a + st[p].alt, 0) };
  };
  const repairMove = (apply: () => boolean, revert: () => void, who: number[]): boolean => {
    const before = metrics();
    const saved = who.map((p) => st[p]);
    if (!apply()) return false;
    who.forEach(personStats);
    const after = metrics();
    const lower =
      after.altSpread < before.altSpread ||
      (after.altSpread === before.altSpread && (after.atMax < before.atMax || (after.atMax === before.atMax && after.sumAlt < before.sumAlt)));
    const keeps =
      after.wk <= Math.max(before.wk, 1) + 1e-9 &&
      after.dSpread <= Math.max(before.dSpread, 1) + 1e-9 &&
      after.mSpread <= Math.max(before.mSpread, 1) + 1e-9 &&
      after.off <= before.off &&
      after.under <= before.under + 1e-9;
    if (lower && keeps) {
      best = objective();
      return true;
    }
    revert();
    who.forEach((p, i) => (st[p] = saved[i]));
    return false;
  };
  const repairEnd = Date.now() + 1500;
  for (let round = 0; round < 200 && metrics().altSpread > 1 && Date.now() < repairEnd; round++) {
    const m0 = metrics();
    const maxAlt = Math.max(...active.map((p) => st[p].alt));
    const his = active.filter((p) => st[p].alt === maxAlt);
    const others = [...active].sort((a, b) => st[a].alt - st[b].alt);
    let moved = false;
    outerR: for (const p of his) {
      for (const d1 of dutyDays(p)) {
        if (!isDutyAt(p, d1 - 2) && !isDutyAt(p, d1 + 2)) continue;
        const c1 = code(p, d1);
        for (const q of others) {
          if (q === p || Date.now() > repairEnd) continue;
          // hand the nöbet to someone free that day
          if (code(q, d1) === '' && canTake(q, d1, c1)) {
            const ok = repairMove(
              () => {
                unplace(p, d1);
                if (!canTake(q, d1, c1)) {
                  place(p, d1, c1);
                  return false;
                }
                place(q, d1, c1);
                return true;
              },
              () => {
                unplace(q, d1);
                place(p, d1, c1);
              },
              [p, q]
            );
            if (ok) {
              moved = true;
              break outerR;
            }
          }
          // swap with q's mesai that day
          const cq = code(q, d1);
          if (isWork(cq) && !isDutyCode(cq) && movable(q, d1)) {
            const ok = repairMove(
              () => {
                unplace(p, d1);
                unplace(q, d1);
                if (canTake(p, d1, cq)) {
                  place(p, d1, cq);
                  if (canTake(q, d1, c1)) {
                    place(q, d1, c1);
                    return true;
                  }
                  unplace(p, d1);
                }
                place(p, d1, c1);
                place(q, d1, cq);
                return false;
              },
              () => {
                unplace(p, d1);
                unplace(q, d1);
                place(p, d1, c1);
                place(q, d1, cq);
              },
              [p, q]
            );
            if (ok) {
              moved = true;
              break outerR;
            }
          }
          // swap a short stretch of days with q (keeps every day's coverage)
          for (let from = Math.max(0, d1 - 2); from <= d1; from++) {
            for (let to = d1; to <= Math.min(D - 1, d1 + 2); to++) {
              const mv = segmentSwap(p, q, from, to);
              if (repairMove(mv.apply, mv.revert, [p, q])) {
                moved = true;
                break outerR;
              }
            }
          }
          // swap days with one of q's nöbets
          for (const d2 of dutyDays(q)) {
            if (d2 === d1) continue;
            const mv = crossSwap(p, d1, q, d2);
            if (repairMove(mv.apply, mv.revert, [p, q])) {
              moved = true;
              break outerR;
            }
          }
        }
      }
    }
    if (!moved || metrics().altSpread > m0.altSpread) break;
  }

  // 6) Overtime repair: while worked − owed differs by more than the target, move or swap
  //    work from the person with the most overtime to the one with the least. Every move
  //    goes through canTake / ruleOk (izin, rapor, next-day rules, day-2 ban, limits) and
  //    must keep weekend, günaşırı, nöbet / mesai balance and free-day limits.
  const otOf = (p: number) => worked[p] - required[p];
  const otStats = () => {
    let lo = Infinity, hi = -Infinity, dev = 0;
    for (const p of active) { const o = otOf(p); lo = Math.min(lo, o); hi = Math.max(hi, o); }
    const mean = active.reduce((a, p) => a + otOf(p), 0) / Math.max(1, active.length);
    for (const p of active) dev += Math.abs(otOf(p) - mean);
    const spread = active.length ? hi - lo : 0;
    return { spread, dev, rung: ladderIndex(spread, ladderLimit), under: active.reduce((a, p) => a + Math.max(0, -otOf(p)), 0) };
  };
  const otMove = (apply: () => boolean, revert: () => void, who: number[]): boolean => {
    const before = metrics();
    const ob = otStats();
    const saved = who.map((p) => st[p]);
    if (!apply()) return false;
    who.forEach(personStats);
    const after = metrics();
    const oa = otStats();
    // Floor first, then the ladder rung, then how evenly people sit inside it.
    const lower =
      oa.under < ob.under - 1e-9 ||
      (Math.abs(oa.under - ob.under) < 1e-9 &&
        (oa.rung < ob.rung || (oa.rung === ob.rung && (oa.spread < ob.spread - 1e-9 || (Math.abs(oa.spread - ob.spread) < 1e-9 && oa.dev < ob.dev - 1e-9)))));
    // Past the limit nöbet / mesai may move by 2 to get back under it; inside it they stay within 1.
    // Past the limit nöbet / mesai may move by 2 to get back under it; inside it they stay within 1.
    const slack = ob.spread > ladderLimit + 1e-9 ? 2 : 1;
    const keeps =
      oa.under <= ob.under + 1e-9 &&
      oa.rung <= ob.rung &&
      after.wk <= Math.max(before.wk, 1) + 1e-9 &&
      after.altSpread <= Math.max(before.altSpread, 1) &&
      after.dSpread <= Math.max(before.dSpread, slack) + 1e-9 &&
      after.mSpread <= Math.max(before.mSpread, slack) + 1e-9 &&
      after.off <= before.off;
    if (lower && keeps) {
      best = objective();
      return true;
    }
    revert();
    who.forEach((p, i) => (st[p] = saved[i]));
    return false;
  };
  const handoff = (p: number, q: number, d: number) => {
    const c = code(p, d);
    return {
      apply: () => {
        unplace(p, d);
        if (!canTake(q, d, c)) {
          place(p, d, c);
          return false;
        }
        place(q, d, c);
        return true;
      },
      revert: () => {
        unplace(q, d);
        place(p, d, c);
      },
    };
  };
  const otEnd = Date.now() + 1500;
  // Climb down the ladder (0, 8, 16, … limit) as far as the rules allow; also lift anyone below the floor.
  for (let round = 0; round < 400 && (otStats().spread > 1e-9 || otStats().under > 1e-9) && Date.now() < otEnd; round++) {
    const byOt = [...active].sort((a, b) => otOf(b) - otOf(a));
    const his = byOt.filter((p) => otOf(p) >= otOf(byOt[0]) - 1e-9);
    const los = [...byOt].reverse();
    let moved = false;
    outerO: for (const p of his) {
      for (const q of los) {
        if (q === p || otOf(q) >= otOf(p) - 1e-9 || Date.now() > otEnd) continue;
        for (let d = 0; d < D; d++) {
          if (!movable(p, d)) continue;
          // hand p's shift to q, who is free that day
          if (code(q, d) === '' && !isManual(q, d)) {
            const mv = handoff(p, q, d);
            if (otMove(mv.apply, mv.revert, [p, q])) { moved = true; break outerO; }
          }
          // swap days so that q gets the longer shift (keeps the day's coverage)
          for (let to = d; to <= Math.min(D - 1, d + 2); to++) {
            const mv = segmentSwap(p, q, d, to);
            if (otMove(mv.apply, mv.revert, [p, q])) { moved = true; break outerO; }
          }
          // trade across days: p's longer shift on d for q's shorter one on another day
          // (e.g. a nöbet for a gündüz: 8 h move, nöbet and mesai counts move toward each other)
          if (code(q, d) === '' && !isManual(q, d)) {
            for (let d2 = 0; d2 < D; d2++) {
              if (d2 === d || !movable(q, d2) || code(p, d2) !== '' || isManual(p, d2)) continue;
              if (hoursOf(code(q, d2)) >= hoursOf(code(p, d))) continue;
              const mv = crossSwap(p, d, q, d2);
              if (otMove(mv.apply, mv.revert, [p, q])) { moved = true; break outerO; }
            }
          }
        }
      }
    }
    if (!moved) break;
  }

  // Why a person cannot get more work, for the one-line warnings.
  const whyStuck = (lo: number): string => {
    const free: number[] = [];
    for (let d = 0; d < D; d++) if (code(lo, d) === '' && !isManual(lo, d)) free.push(d);
    const leave = cells[lo].filter((c) => UNAVAILABLE.includes(c.code)).length;
    if (free.length === 0) {
      return `izin/rapor farkı, ${names[lo]} için boş gün kalmadı (${leave} gün izin/rapor/boş, ${cells[lo].filter((c) => c.code === 'Nİ').length} gün nöbet çıkışı)`;
    }
    const tally: Record<string, number> = {};
    const add = (k: string) => (tally[k] = (tally[k] ?? 0) + 1);
    for (const d of free) {
      let any = false;
      let why = '';
      for (const sh of shifts) {
        if (needOf(d, sh) <= 0) continue;
        const c = sh.id;
        if (!allowedAt(lo, d, c)) why ||= 'gün listesi / nöbet muafiyeti';
        else if (boundaryBan(lo, d, c)) why ||= '2. gün nöbet yasağı';
        else if (Number.isFinite(limitAlt) && isDutyShift(sh) && alternateRun(lo, d) > limitAlt) why ||= 'günaşırı sınırı';
        else if (!canTake(lo, d, c)) why ||= 'sonraki gün kuralları';
        else any = true;
      }
      add(any ? 'denge' : why || 'günlük kişi sayıları');
    }
    const parts = Object.entries(tally).sort((x, y) => y[1] - x[1]);
    const text = (k: string, n: number) =>
      k === 'denge' ? `${n} gün nöbet/mesai/günaşırı ±1 dengesi ya da hafta sonu dengesi bozulmadan takas yok` : `${n} gün ${k}`;
    return `${names[lo]} kişisinin ${free.length} boş gününden ${parts.map(([k, n]) => text(k, n)).join(', ')}${leave > 0 ? `; ayrıca ${leave} gün izin/rapor farkı` : ''}`;
  };
  const lowest = () => active.reduce((x, p) => (otOf(p) < otOf(x) ? p : x), active[0]);
  const otReason = otStats().spread > otTol + 1e-9 && active.length > 1 ? whyStuck(lowest()) : undefined;
  const floorReason = active.length && otStats().under > 1e-9 ? whyStuck(lowest()) : undefined;

  // Report.
  const maxDev = wkMaxDev();
  const weekendWithinOne = wkSlots === 0 || maxDev <= 1 + 1e-9;
  if (!weekendWithinOne) {
    warnings.push(
      `Hafta sonu nöbetleri müsait günlere göre en fazla 1 gün farkla dağıtılamadı (en büyük sapma ${maxDev.toFixed(1)}); izin, rapor ve elle girilen hücreler nedeniyle. Liste yine oluşturuldu.`
    );
  }
  names.forEach((name, p) => {
    if (wkAvail[p] > 0 && wkDuties[p] === 0 && wkSlots > 0) {
      warnings.push(`${name}: müsait hafta sonu günleri olduğu hâlde hafta sonu nöbeti yazılamadı (sonraki gün kuralları ve elle girilen hücreler nedeniyle).`);
    }
  });

  warnings.push(...boundaryWarnings(settings, cells, dates));
  warnings.push(...alternateWarnings(settings, cells, dates));
  const report = balanceReport(settings, cells, dates, true, { required, hours, reason: otReason, floorReason });
  warnings.push(...report.warnings);

  const result: QuickListResult = {
    settings: { ...settings },
    dates,
    days,
    cells,
    hours,
    summary: [],
    weekendWithinOne,
    balance: report.balance,
    warnings: Array.from(new Set(warnings)).slice(0, 30),
    createdAt: new Date().toISOString(),
    ...(hooks.seed ? { seed: hooks.seed } : {}),
  };
  result.summary = buildSummary(result, required, wkAvail, wkTarget);
  return result;
}

/** Owed hours per person: the days' owed hours minus izin, rapor, not and weekly leave (Hİ) days.
 *  Part-time people use their contracted target instead. */
function requiredOf(r: QuickListResult, cells: QuickCell[][]): number[] {
  return cells.map((row, p) => {
    const pt = r.settings.partTime?.[p];
    if (pt) return partTimeRequired(pt, r.days.length);
    return r.days.reduce((a, day, d) => a + (EXCUSED.includes(row[d].code) || row[d].code === 'Hİ' ? 0 : day.requiredHours), 0);
  });
}

function buildSummary(r: QuickListResult, required?: number[], wkAvail?: number[], wkTarget?: number[]): QuickSummaryRow[] {
  const ids = r.settings.shifts.map((s) => s.id);
  const reqArr = required ?? requiredOf(r, r.cells);
  const report = balanceReport(r.settings, r.cells, r.dates, true, { required: reqArr, hours: r.hours });
  return r.settings.names.map((name, p) => {
    const row = r.cells[p];
    const counts = Object.fromEntries(ids.map((id) => [id, row.filter((c) => c.code === id).length])) as Record<string, number>;
    const worked = row.reduce((a, c) => a + (r.hours[c.code] ?? 0), 0);
    const req = reqArr[p];
    const prev = r.summary[p];
    return {
      name,
      counts,
      leaveDays: row.filter((c) => c.code === 'Yİ' || c.code === 'NOT').length,
      reportDays: row.filter((c) => c.code === 'R').length,
      weekendDuties: row.filter((c, d) => r.days[d].weekendLike && ids.includes(c.code)).length,
      weekendAvailable: wkAvail ? wkAvail[p] : prev?.weekendAvailable ?? 0,
      weekendTarget: wkTarget ? Math.round(wkTarget[p] * 10) / 10 : prev?.weekendTarget ?? 0,
      workedHours: Math.round(worked * 10) / 10,
      requiredHours: Math.round(req * 10) / 10,
      overtime: Math.round((worked - req) * 10) / 10,
      duty: report.mix.duty[p],
      mesai: report.mix.mesai[p],
      alternate: report.mix.alternate[p],
      workableDays: report.mix.avail[p],
      balanceNote: report.notes[p],
    };
  });
}

/** Warnings for cells that break a shift's next-day rule (after hand edits). */
function ruleViolations(r: QuickListResult, cells: QuickCell[][]): string[] {
  const shifts = r.settings.shifts;
  const byId = new Map(shifts.map((s) => [s.id, s]));
  const out: string[] = [];
  const check = (name: string, c: QuickCode, next: QuickCell | undefined, date: string) => {
    const rule = byId.get(c)?.nextDay ?? 'auto';
    if (!next || rule === 'auto') return;
    if (rule === 'off' && byId.has(next.code)) {
      out.push(`${name}: ${fmt(date)} "${byId.get(c)!.label}" sonrası boş gün olmalı, ancak "${byId.get(next.code)!.label}" yazılmış.`);
    } else if (rule !== 'off' && byId.has(next.code) && next.code !== rule) {
      out.push(`${name}: ${fmt(date)} "${byId.get(c)!.label}" sonrası "${byId.get(rule)?.label}" olmalı, ancak "${byId.get(next.code)!.label}" yazılmış.`);
    }
  };
  const prev = new Map(Object.entries(r.settings.prevLast ?? {}).map(([k, v]) => [lower(k), v]));
  cells.forEach((row, p) => {
    const name = r.settings.names[p];
    const carried = prev.get(lower(name));
    if (carried) check(name, carried, row[0], r.dates[0]);
    row.forEach((c, d) => check(name, c.code, row[d + 1], r.dates[d + 1]));
  });
  return out;
}

const RULE_WARNING = /sonrası (boş gün|".+") (olmalı|gerekiyor)/;
const ALT_WARNING = /(arka arkaya \d+ günaşırı nöbet var|günü nöbete yazılmamalı \(günaşırı\))/;
const BALANCE_WARNING = /(en fazla 1 farkla dağıtılamadı|Fazla mesai farkı|Zorunlu saat tabanı|Günaşırı nöbet adedi farkı|nöbet \+ \d+ mesai|gün üst üste boş)/;

/**
 * Applies hand edits made after generation and recomputes the summary
 * (weekend targets stay from the last generation). Nothing else is reshuffled.
 */
export function refreshQuickResult(r: QuickListResult, manual: QuickManualMap): QuickListResult {
  const names = r.settings.names;
  const cells = r.cells.map((row, p) =>
    row.map((c, d) => {
      const m = manual[names[p]]?.[r.dates[d]];
      if (m) return m;
      return c.manual ? { code: '' } : c; // manual entry removed → empty until regenerated
    })
  );
  const next: QuickListResult = { ...r, cells };
  next.summary = buildSummary(next);
  const report = balanceReport(r.settings, cells, r.dates, false, { required: requiredOf(r, cells), hours: r.hours });
  next.balance = report.balance;
  const warnings = [
    ...ruleViolations(r, cells),
    ...boundaryWarnings(r.settings, cells, r.dates),
    ...alternateWarnings(r.settings, cells, r.dates),
    ...report.warnings,
    ...r.warnings.filter((w) => !RULE_WARNING.test(w) && !ALT_WARNING.test(w) && !BALANCE_WARNING.test(w)),
  ];
  return { ...next, warnings: Array.from(new Set(warnings)) };
}

/* ------------------------------------------------------------------ */
/* Formatting & exports                                                */
/* ------------------------------------------------------------------ */

function fmt(dateStr: string): string {
  return dateStr.split('-').reverse().join('.');
}

export function formatQuickDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}.${m}`;
}

export function weekdayShort(dateStr: string): string {
  return WEEKDAY_SHORT_TR[getWeekdayIndexFromDateStr(dateStr)];
}

export function formatSigned(v: number): string {
  return v > 0 ? `+${v}` : String(v);
}

/** Summary columns of every Hızlı Liste output: the shared Zorunlu · Çalışılan · Fazla Mesai list. */
export function summaryHead(_r: QuickListResult): string[] {
  return HOURS_COLUMNS.map((c) => c.label);
}

export function summaryValues(_r: QuickListResult, s: QuickSummaryRow): string[] {
  return HOURS_COLUMNS.map((c) => c.text({ required: s.requiredHours, worked: s.workedHours, overtime: s.overtime }));
}

/** Tab-separated text: pastes straight into Excel, Google Sheets or a message. */
export function quickListToTsv(r: QuickListResult, short?: QuickShortNames): string {
  const header = ['Ad Soyad', ...r.dates.map((d) => `${formatQuickDate(d)} ${weekdayShort(d)}`), ...summaryHead(r)];
  const rows = r.settings.names.map((name, p) => [name, ...r.cells[p].map((c) => cellText(c, short)), ...summaryValues(r, r.summary[p])]);
  return [header, ...rows].map((row) => row.join('\t')).join('\n');
}

function csvCell(v: string): string {
  return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Semicolon CSV with BOM so Turkish Excel opens it with correct characters and columns. */
export function quickListToCsvBlob(r: QuickListResult, short?: QuickShortNames): Blob {
  const lines = quickListToTsv(r, short)
    .split('\n')
    .map((line) => line.split('\t').map(csvCell).join(';'));
  return new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

function esc(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function shiftLegendFor(shifts: QuickShift[], short?: QuickShortNames): string {
  const tag = (code: string) => {
    const t = shortNameOf(code, short);
    return t === '' ? '(boş hücre)' : t;
  };
  const parts = shifts.map((s) => {
    const rule = s.nextDay === 'auto' ? '' : `, ertesi gün ${s.nextDay === 'off' ? 'boş' : byLabel(shifts, s.nextDay)}`;
    const wk = typeof s.weekendCount === 'number' && s.weekendCount !== s.count ? `, hafta sonu ${s.weekendCount} kişi` : '';
    return `${tag(s.id)} = ${s.label} ${shiftTimeText(s)} (${shiftHoursOf(s)} sa, ${s.count} kişi${wk}${rule})`;
  });
  parts.push(`${tag('Nİ')} = Vardiya sonrası boş gün (nöbet izni)`);
  parts.push(`${tag('B')} = Boş (çalışmasın)`);
  parts.push(`${tag('Hİ')} = Haftalık izin`);
  return parts.join(' · ');
}
const byLabel = (shifts: QuickShift[], id: string) => shifts.find((s) => s.id === id)?.label ?? id;

export function shiftLegend(r: QuickListResult, short?: QuickShortNames): string {
  return shiftLegendFor(r.settings.shifts, short);
}

/** Standalone printable page (landscape A4); the browser's print dialog can save it as PDF. */
export function quickListToPrintableHtml(r: QuickListResult, title: string, short?: QuickShortNames): string {
  const shifts = r.settings.shifts;
  const head = r.dates
    .map((d, i) => `<th class="${r.days[i].weekendLike ? 'wk' : ''}">${esc(formatQuickDate(d))}<br><span>${esc(weekdayShort(d))}</span></th>`)
    .join('');
  const sumHead = summaryHead(r).map((h) => `<th class="sum">${esc(h)}</th>`).join('');
  const body = r.settings.names
    .map((name, p) => {
      const cells = r.cells[p]
        .map((c) => {
          const col = codeColor(shifts, c.code);
          return `<td style="background:${col.bg};color:${col.fg}" title="${esc(codeLabel(shifts, c.code))}">${esc(cellText(c, short))}</td>`;
        })
        .join('');
      const sums = summaryValues(r, r.summary[p]).map((v) => `<td class="sum">${esc(v)}</td>`).join('');
      return `<tr><th class="name">${esc(name)}</th>${cells}${sums}</tr>`;
    })
    .join('');
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page{size:A4 landscape;margin:8mm}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0f172a;margin:12px}
h1{font-size:15px;margin:0 0 4px}p{font-size:10px;color:#475569;margin:0 0 8px}
table{border-collapse:collapse;font-size:8px;width:100%}
th,td{border:1px solid #cbd5e1;padding:2px;text-align:center}
thead th{background:#f8fafc;font-weight:600}thead th span{font-weight:400;color:#64748b}thead th.wk{background:#ffe4e6}
th.name{text-align:left;white-space:nowrap;background:#fff}.sum{font-weight:600;background:#f8fafc}
.legend{margin-top:6px;font-size:9px;color:#334155}
</style></head><body>
<h1>${esc(title)}</h1><p>${esc(fmt(r.dates[0]))} – ${esc(fmt(r.dates[r.dates.length - 1]))} · ${r.settings.names.length} kişi · Zorunlu saat: hafta içi günler × ${Math.round(dailyFullHours(r.settings.weeklyHours) * 10) / 10} saat, arife ${Math.round(halfDayHoursFor(dailyFullHours(r.settings.weeklyHours)) * 10) / 10} saat (resmî tatil düşülür; izin ve rapor hafta içinde zorunlu saatten düşer, hafta sonu ve tatilde 0 saat)</p>
<table><thead><tr><th class="name">Ad Soyad</th>${head}${sumHead}</tr></thead><tbody>${body}</tbody></table>
<div class="legend">${esc(shiftLegend(r, short))}</div>
<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},150)})</script>
</body></html>`;
}

/* ------------------------------------------------------------------ */
/* Optional import into a team (only after the manager confirms)       */
/* ------------------------------------------------------------------ */

export interface QuickImportPlan {
  memberIdByName: Record<string, string>;
  newMembers: TeamMember[];
  /** quick code -> team cell code */
  codeMap: Record<string, string>;
  /** Quick list shifts the team does not have yet: added to the team's rules on import */
  newShifts: ShiftDefinition[];
  typeNotes: string[];
  monthKeys: string[];
}

export function planQuickListImport(r: QuickListResult, team: Team): QuickImportPlan {
  const byName = new Map(team.members.map((m) => [lower(m.name.trim()), m]));
  const memberIdByName: Record<string, string> = {};
  const newMembers: TeamMember[] = [];
  const stamp = Date.now();
  r.settings.names.forEach((name, i) => {
    const existing = byName.get(lower(name));
    if (existing) {
      memberIdByName[name] = existing.id;
    } else {
      const m: TeamMember = { id: `mb-${stamp}-${i}`, name, active: true, exemptFromNight: false, joinedViaCode: false, approvalStatus: 'approved' };
      newMembers.push(m);
      memberIdByName[name] = m.id;
    }
  });

  const teamShifts = team.rules.shifts;
  const typeNotes: string[] = [];
  const day = teamShifts.find((s) => !s.isNight && (s.category === 'day' || lower(s.name).includes('gündüz'))) ?? teamShifts.find((s) => !s.isNight);
  const night = teamShifts.find((s) => s.isNight);
  const sameTime = (q: QuickShift) => teamShifts.find((s) => s.startTime === q.start && s.endTime === q.end);
  const sameName = (q: QuickShift) => teamShifts.find((s) => lower(s.name.trim()) === lower(q.label.trim()));

  // Every label of the quick list reaches the team: a shift the team lacks (no same name,
  // no same hours) is added to its rules with the list's name, hours and head counts.
  const usedCodes = new Set(teamShifts.map((s) => s.code));
  const newShifts: ShiftDefinition[] = [];
  const codeMap: Record<string, string> = { '': '', 'Nİ': 'Nİ', 'Yİ': 'Yİ', R: 'R', B: 'B', NOT: 'Yİ', 'Hİ': 'Hİ' };
  for (const q of r.settings.shifts) {
    let target: ShiftDefinition | undefined;
    if (q.kind === 'day') target = sameName(q) ?? day;
    else if (q.kind === 'night') target = sameName(q) ?? night;
    else target = sameName(q) ?? sameTime(q);
    if (!target) {
      let code = q.id;
      for (let n = 2; usedCodes.has(code); n++) code = `${q.id}${n}`;
      usedCodes.add(code);
      target = {
        id: `sh-ql-${stamp}-${q.id}`,
        code,
        name: q.label.trim() || code,
        category: q.kind === 'day' ? 'day' : q.kind === 'night' ? 'night' : 'intermediate',
        startTime: q.start,
        endTime: q.end,
        hours: calcHoursBetween(q.start, q.end),
        weekdayCount: q.count,
        holidayCount: q.weekendCount ?? q.count,
        isNight: q.kind === 'night',
        nextDay: q.nextDay === 'off' ? 'off' : 'auto',
      };
      newShifts.push(target);
      typeNotes.push(
        `Ekibe yeni vardiya eklenecek: "${target.name}" (${q.start}–${q.end}, hafta içi ${target.weekdayCount}, hafta sonu ${target.holidayCount} kişi).`
      );
    }
    codeMap[q.id] = target.id;
  }
  if (r.cells.some((row) => row.some((c) => c.code === 'NOT'))) typeNotes.push('Not yazılan günler ekipte yıllık izin (Yİ) olarak işaretlenecek.');
  const monthKeys = Array.from(new Set(r.dates.map((d) => d.slice(0, 7))));
  return { memberIdByName, newMembers, codeMap, newShifts, typeNotes, monthKeys };
}

/** Writes the quick list into the team's monthly schedules (overwrites only those people/days). */
/**
 * How many filled team cells the import would replace (people already in the team who
 * already have something written on those days). 0 means the import only adds.
 */
export function countQuickImportOverwrites(r: QuickListResult, team: Team, plan: QuickImportPlan): number {
  const existing = new Set(team.members.map((m) => m.id));
  let n = 0;
  r.dates.forEach((dateStr) => {
    const cells = team.schedules[dateStr.slice(0, 7)]?.cells;
    if (!cells) return;
    const dayNum = Number(dateStr.slice(8, 10));
    for (const name of r.settings.names) {
      const id = plan.memberIdByName[name];
      if (id && existing.has(id) && cells[id]?.[dayNum]?.code) n++;
    }
  });
  return n;
}

export function applyQuickListImport(r: QuickListResult, team: Team, plan: QuickImportPlan): Team {
  const schedules: Record<string, MonthSchedule> = { ...team.schedules };
  r.dates.forEach((dateStr, di) => {
    const mk = dateStr.slice(0, 7);
    const dayNum = Number(dateStr.slice(8, 10));
    const base = schedules[mk] ?? { cells: {}, overrides: {} };
    const cells = { ...base.cells };
    r.settings.names.forEach((name, pi) => {
      const mid = plan.memberIdByName[name];
      const qc = r.cells[pi][di];
      const code = plan.codeMap[qc.code] ?? '';
      const locked = Boolean(qc.manual) || ['Yİ', 'R', 'B'].includes(code);
      cells[mid] = { ...(cells[mid] ?? {}), [dayNum]: { code, locked, source: 'manual' } };
    });
    schedules[mk] = { ...base, cells };
  });
  const known = new Set(team.rules.shifts.map((x) => x.id));
  const added = (plan.newShifts ?? []).filter((x) => !known.has(x.id));
  const rules = added.length ? { ...team.rules, shifts: [...team.rules.shifts, ...added] } : team.rules;
  return { ...team, rules, members: [...team.members, ...plan.newMembers], schedules };
}

/* ------------------------------------------------------------------ */
/* Sample data ("Örnek Veri ile Doldur")                               */
/* ------------------------------------------------------------------ */

export const SAMPLE_NAMES = [
  'Ayşe Yılmaz',
  'Mehmet Kaya',
  'Selin Arslan',
  'Caner Koç',
  'Merve Çelik',
  'Emre Yıldız',
  'Burcu Aksoy',
  'Gökhan Kurt',
  'Elif Şahin',
  'Murat Demir',
];

/** Sample shifts: day, night (next day free), and an evening shift followed by a night-only shift. */
export function sampleShifts(): QuickShift[] {
  return [
    { id: 'G', kind: 'day', label: 'Gündüz', start: '08:00', end: '16:00', count: 2, nextDay: 'auto' },
    { id: 'N', kind: 'night', label: 'Gece', start: '16:00', end: '08:00', count: 1, nextDay: 'off' },
    { id: 'A', kind: 'mid', label: 'Ara', start: '16:00', end: '00:00', count: 1, nextDay: 'A2' },
    { id: 'A2', kind: 'mid', label: 'Ara 2', start: '00:00', end: '08:00', count: 1, nextDay: 'off' },
  ];
}

/** A few hand entries (izin, rapor, not) inside the given dates. */
export function sampleManual(names: string[], dates: string[]): QuickManualMap {
  const pick = (i: number) => dates[Math.min(dates.length - 1, i)];
  const m: QuickManualMap = {};
  const put = (name: string, d: string, cell: QuickCell) => {
    if (!d) return;
    m[name] = { ...(m[name] ?? {}), [d]: { ...cell, manual: true } };
  };
  if (names[0]) [2, 3, 4].forEach((i) => put(names[0], pick(i), { code: 'Yİ' }));
  if (names[1]) put(names[1], pick(6), { code: 'R' });
  if (names[2]) put(names[2], pick(9), { code: 'NOT', note: 'Eğitim' });
  return m;
}

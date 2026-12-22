/**
 * "Hızlı Liste Oluştur": account-free, team-free schedule generator.
 * Runs entirely in the browser; nothing is written to the database unless the
 * manager explicitly presses "Bu listeyi ekibe aktar".
 *
 * Flow: settings (names, period, shifts with hours, daily headcount and a
 * per-shift "next day" rule) → blank matrix → manual cells (izin, rapor, notes,
 * fixed shifts) → "Çizelgeyi Oluştur" fills the rest.
 */
import type { MonthSchedule, ShiftDefinition, Team, TeamMember } from '../types';
import {
  addDaysToDateStr,
  getCalendarBounds,
  getWeekdayIndexFromDateStr,
  listSpecialDays,
  WEEKDAY_SHORT_TR,
} from './calendar';
import { isWeekly, type SchedulePeriod } from './periods';
import { calcHoursBetween } from './shifts';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Nİ vardiya sonrası boş gün · Yİ izin · R rapor · B çalışmasın · NOT serbest not */
export type QuickSpecial = '' | 'Nİ' | 'Yİ' | 'R' | 'B' | 'NOT';
/** A special code or a shift id (G, N, A, A2, …) */
export type QuickCode = string;

/** "Sonraki gün için özel durum": nothing, a free day, or a fixed shift */
export type QuickNextDay = 'auto' | 'off' | string;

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
  warnings: string[];
  createdAt: string;
}

export const QUICK_LIST_MAX_DAYS = 93;
export const QUICK_LIST_MAX_PEOPLE = 60;
export const QUICK_LIST_MAX_MID = 6;
export const QUICK_LIST_PENDING_KEY = 'ov_quick_list_pending_v3';
export const QUICK_LIST_DRAFT_KEY = 'ov_quick_list_draft_v2';
export const QUICK_DAILY_HOURS = 8;
/** Last-day shifts of lists made on this device, for the next period's day-1 rule. */
export const QUICK_LIST_HISTORY_KEY = 'ov_quick_list_history_v2';
/** Set by the home page's "Örnek Veri ile Doldur" button */
export const QUICK_LIST_SAMPLE_FLAG = 'ov_quick_list_fill_sample';

const SPECIAL_LABEL: Record<Exclude<QuickSpecial, ''>, string> = {
  'Nİ': 'Boş gün (vardiya sonrası)',
  'Yİ': 'İzin',
  R: 'Rapor',
  B: 'Boş (çalışmasın)',
  NOT: 'Not',
};
const SPECIAL_SHORT: Record<Exclude<QuickSpecial, ''>, string> = {
  'Nİ': 'Nİ',
  'Yİ': 'İzin',
  R: 'Rapor',
  B: 'Boş',
  NOT: 'Not',
};
const SPECIAL_COLOR: Record<QuickSpecial, { bg: string; fg: string }> = {
  '': { bg: '#ffffff', fg: '#94a3b8' },
  'Nİ': { bg: '#f1f5f9', fg: '#64748b' },
  'Yİ': { bg: '#fef3c7', fg: '#78350f' },
  R: { bg: '#ffedd5', fg: '#9a3412' },
  B: { bg: '#ffe4e6', fg: '#9f1239' },
  NOT: { bg: '#fae8ff', fg: '#701a75' },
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

/** Warnings for people whose every-other-day nöbet run is longer than the limit. */
export function alternateWarnings(settings: QuickSettings, cells: QuickCell[][], dates: string[]): string[] {
  const limit = alternateLimit(settings.maxAlternate);
  if (!Number.isFinite(limit)) return [];
  const byId = new Map(settings.shifts.map((s) => [s.id, s]));
  const out: string[] = [];
  settings.names.forEach((name, p) => {
    let run = 0;
    let last = -10;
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
    const raw = localStorage.getItem(QUICK_LIST_HISTORY_KEY);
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
  try {
    localStorage.setItem(QUICK_LIST_HISTORY_KEY, JSON.stringify(list.slice(-24)));
  } catch {
    // storage full or disabled
  }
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

export function dayInfo(dateStr: string): QuickDayInfo {
  const weekday = getWeekdayIndexFromDateStr(dateStr);
  const hol = holidaysOf(Number(dateStr.slice(0, 4))).get(dateStr);
  const isWeekend = weekday >= 5;
  const fullHoliday = Boolean(hol && !hol.halfDay);
  const weekendLike = isWeekend || fullHoliday;
  const requiredHours = weekendLike ? 0 : hol?.halfDay ? QUICK_DAILY_HOURS / 2 : QUICK_DAILY_HOURS;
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

export function generateQuickList(settings: QuickSettings, manual: QuickManualMap): QuickListResult {
  const names = settings.names;
  const n = names.length;
  const shifts = settings.shifts;
  const byId = new Map(shifts.map((s) => [s.id, s]));
  const dates = listDates(settings.startDate, settings.endDate);
  const days = dates.map(dayInfo);
  const D = dates.length;
  const hours: Record<string, number> = Object.fromEntries(shifts.map((s) => [s.id, shiftHoursOf(s)]));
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

  // Hours owed: weekday hours minus excused days (izin, rapor, not).
  const required = names.map((_, p) =>
    days.reduce((acc, day, d) => acc + (EXCUSED.includes(code(p, d)) ? 0 : day.requiredHours), 0)
  );

  // Weekend balance target: share of weekend slots by available weekend days.
  const limitAlt = alternateLimit(settings.maxAlternate);
  const wkAvail = names.map((_, p) =>
    days.reduce((acc, day, d) => acc + (day.weekendLike && !['Yİ', 'R', 'NOT', 'B'].includes(code(p, d)) ? 1 : 0), 0)
  );
  const wkSlots = days.reduce((acc, day) => acc + (day.weekendLike ? shifts.reduce((a, s) => a + shiftNeed(s, true), 0) : 0), 0);
  const sumAvail = wkAvail.reduce((a, b) => a + b, 0);
  const wkTarget = wkAvail.map((a) => (sumAvail > 0 ? (wkSlots * a) / sumAvail : 0));

  const isDutyAt = (p: number, d: number) => d >= 0 && d < D && isDutyShift(byId.get(cells[p][d].code));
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
  const weightOf = (c: QuickCode) => {
    const s = byId.get(c);
    return s?.kind === 'night' ? 25 : s?.kind === 'mid' ? 20 : 3;
  };
  const score = (p: number, d: number, c: QuickCode) => {
    const day = days[d];
    let s = 0;
    if (day.weekendLike) {
      s += (wkDuties[p] - wkTarget[p]) * 100;
      if (wkDuties[p] === 0 && wkAvail[p] > 0) s -= 400;
    }
    // Stay close to owed hours along the way.
    s += (worked[p] - required[p] * progressOf(d)) * 2;
    s += counts[p][c] * weightOf(c);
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
      const need = shiftNeed(sh, days[d].weekendLike);
      let have = cells.reduce((acc, row) => acc + (row[d].code === sh.id ? 1 : 0), 0);
      while (have < need) {
        const pool = names.map((_, p) => p).filter((p) => canTake(p, d, sh.id));
        if (pool.length === 0) {
          warnings.push(`${fmt(dates[d])}: ${sh.label} için yeterli kişi yok (${have}/${need}).`);
          break;
        }
        pool.sort((a, b) => score(a, d, sh.id) - score(b, d, sh.id));
        place(pool[0], d, sh.id);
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

  // 3) Even out overtime: move weekday shifts from the most to the least overworked person.
  const minHours = Math.min(...shifts.map((s) => hoursOf(s.id)).filter((h) => h > 0), QUICK_DAILY_HOURS);
  const ot = (p: number) => worked[p] - required[p];
  for (let iter = 0; iter < 800; iter++) {
    const order = names.map((_, p) => p).sort((a, b) => ot(b) - ot(a));
    let moved = false;
    outer2: for (const hi of order) {
      for (const lo of [...order].reverse()) {
        if (hi === lo) continue;
        const gap = ot(hi) - ot(lo);
        if (gap <= minHours + 1e-9) break;
        for (const sh of shifts) {
          const h = chainHours(sh.id);
          // Only moves that shrink the gap.
          if (h <= 0 || h >= gap) continue;
          for (let d = 0; d < D; d++) {
            if (days[d].weekendLike || code(hi, d) !== sh.id || !movable(hi, d)) continue;
            unplace(hi, d);
            if (canTake(lo, d, sh.id)) {
              place(lo, d, sh.id);
              moved = true;
              break outer2;
            }
            place(hi, d, sh.id);
          }
        }
      }
    }
    if (!moved) break;
  }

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

  warnings.push(...alternateWarnings(settings, cells, dates));

  const result: QuickListResult = {
    settings: { ...settings },
    dates,
    days,
    cells,
    hours,
    summary: [],
    weekendWithinOne,
    warnings: Array.from(new Set(warnings)).slice(0, 25),
    createdAt: new Date().toISOString(),
  };
  result.summary = buildSummary(result, required, wkAvail, wkTarget);
  return result;
}

function buildSummary(r: QuickListResult, required?: number[], wkAvail?: number[], wkTarget?: number[]): QuickSummaryRow[] {
  const ids = r.settings.shifts.map((s) => s.id);
  return r.settings.names.map((name, p) => {
    const row = r.cells[p];
    const counts = Object.fromEntries(ids.map((id) => [id, row.filter((c) => c.code === id).length])) as Record<string, number>;
    const worked = row.reduce((a, c) => a + (r.hours[c.code] ?? 0), 0);
    const req = required ? required[p] : r.days.reduce((a, day, d) => a + (EXCUSED.includes(row[d].code) ? 0 : day.requiredHours), 0);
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
const ALT_WARNING = /arka arkaya \d+ günaşırı nöbet var/;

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
  const warnings = [
    ...ruleViolations(r, cells),
    ...alternateWarnings(r.settings, cells, r.dates),
    ...r.warnings.filter((w) => !RULE_WARNING.test(w) && !ALT_WARNING.test(w)),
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

export function summaryHead(r: QuickListResult): string[] {
  return [...r.settings.shifts.map((s) => s.label), 'İzin', 'Rapor', 'H.sonu', 'Çalışılan saat', 'Zorunlu saat', 'Fazla çalışma'];
}

export function summaryValues(r: QuickListResult, s: QuickSummaryRow): string[] {
  return [
    ...r.settings.shifts.map((sh) => String(s.counts[sh.id] ?? 0)),
    String(s.leaveDays),
    String(s.reportDays),
    String(s.weekendDuties),
    String(s.workedHours),
    String(s.requiredHours),
    formatSigned(s.overtime),
  ];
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
<h1>${esc(title)}</h1><p>${esc(fmt(r.dates[0]))} – ${esc(fmt(r.dates[r.dates.length - 1]))} · ${r.settings.names.length} kişi · Zorunlu saat: hafta içi günler × ${QUICK_DAILY_HOURS} saat (resmî tatil düşülür, izin ve rapor günleri sayılmaz)</p>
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
  const midFallback =
    teamShifts.find((s) => !s.isNight && s.id !== day?.id && /ara/.test(lower(s.name))) ?? teamShifts.find((s) => !s.isNight && s.id !== day?.id);

  const codeMap: Record<string, string> = { '': '', 'Nİ': 'Nİ', 'Yİ': 'Yİ', R: 'R', B: 'B', NOT: 'Yİ' };
  for (const q of r.settings.shifts) {
    let target: ShiftDefinition | undefined;
    if (q.kind === 'day') target = day;
    else if (q.kind === 'night') target = night;
    else target = sameTime(q) ?? midFallback ?? day;
    codeMap[q.id] = target?.id ?? '';
    if (!target) typeNotes.push(`Ekipte "${q.label}" karşılığı vardiya yok; bu günler boş bırakılacak.`);
    else if (q.kind === 'mid' && target.id === day?.id) typeNotes.push(`Ekipte "${q.label}" karşılığı yok; bu günler "${day?.name ?? 'gündüz'}" olarak yazılacak.`);
  }
  if (r.cells.some((row) => row.some((c) => c.code === 'NOT'))) typeNotes.push('Not yazılan günler ekipte yıllık izin (Yİ) olarak işaretlenecek.');
  const monthKeys = Array.from(new Set(r.dates.map((d) => d.slice(0, 7))));
  return { memberIdByName, newMembers, codeMap, typeNotes, monthKeys };
}

/** Writes the quick list into the team's monthly schedules (overwrites only those people/days). */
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
  return { ...team, members: [...team.members, ...plan.newMembers], schedules };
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

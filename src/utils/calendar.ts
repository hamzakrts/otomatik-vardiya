import { CalendarDay, DayOverride, TeamRules } from '../types';

export const MONTH_NAMES_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export const WEEKDAY_SHORT_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const WEEKDAY_FULL_TR = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

interface HolidayEntry {
  name: string;
  halfDay?: boolean;
}

const FIXED_HOLIDAYS: Record<string, HolidayEntry> = {
  '01-01': { name: 'Yılbaşı' },
  '04-23': { name: 'Ulusal Egemenlik ve Çocuk Bayramı' },
  '05-01': { name: 'Emek ve Dayanışma Günü' },
  '05-19': { name: "Atatürk'ü Anma, Gençlik ve Spor Bayramı" },
  '07-15': { name: 'Demokrasi ve Milli Birlik Günü' },
  '08-30': { name: 'Zafer Bayramı' },
  '10-28': { name: 'Cumhuriyet Bayramı Arifesi', halfDay: true },
  '10-29': { name: 'Cumhuriyet Bayramı' },
};

const MOVABLE_HOLIDAYS: Record<string, HolidayEntry> = {
  // 2025
  '2025-03-29': { name: 'Ramazan Bayramı Arifesi', halfDay: true },
  '2025-03-30': { name: 'Ramazan Bayramı 1. Gün' },
  '2025-03-31': { name: 'Ramazan Bayramı 2. Gün' },
  '2025-04-01': { name: 'Ramazan Bayramı 3. Gün' },
  '2025-06-05': { name: 'Kurban Bayramı Arifesi', halfDay: true },
  '2025-06-06': { name: 'Kurban Bayramı 1. Gün' },
  '2025-06-07': { name: 'Kurban Bayramı 2. Gün' },
  '2025-06-08': { name: 'Kurban Bayramı 3. Gün' },
  '2025-06-09': { name: 'Kurban Bayramı 4. Gün' },
  // 2026
  '2026-03-19': { name: 'Ramazan Bayramı Arifesi', halfDay: true },
  '2026-03-20': { name: 'Ramazan Bayramı 1. Gün' },
  '2026-03-21': { name: 'Ramazan Bayramı 2. Gün' },
  '2026-03-22': { name: 'Ramazan Bayramı 3. Gün' },
  '2026-05-26': { name: 'Kurban Bayramı Arifesi', halfDay: true },
  '2026-05-27': { name: 'Kurban Bayramı 1. Gün' },
  '2026-05-28': { name: 'Kurban Bayramı 2. Gün' },
  '2026-05-29': { name: 'Kurban Bayramı 3. Gün' },
  '2026-05-30': { name: 'Kurban Bayramı 4. Gün' },
  // 2027
  '2027-03-08': { name: 'Ramazan Bayramı Arifesi', halfDay: true },
  '2027-03-09': { name: 'Ramazan Bayramı 1. Gün' },
  '2027-03-10': { name: 'Ramazan Bayramı 2. Gün' },
  '2027-03-11': { name: 'Ramazan Bayramı 3. Gün' },
  '2027-05-15': { name: 'Kurban Bayramı Arifesi', halfDay: true },
  '2027-05-16': { name: 'Kurban Bayramı 1. Gün' },
  '2027-05-17': { name: 'Kurban Bayramı 2. Gün' },
  '2027-05-18': { name: 'Kurban Bayramı 3. Gün' },
  '2027-05-19': { name: 'Kurban Bayramı 4. Gün' },
  // 2028
  '2028-02-26': { name: 'Ramazan Bayramı Arifesi', halfDay: true },
  '2028-02-27': { name: 'Ramazan Bayramı 1. Gün' },
  '2028-02-28': { name: 'Ramazan Bayramı 2. Gün' },
  '2028-02-29': { name: 'Ramazan Bayramı 3. Gün' },
  '2028-05-04': { name: 'Kurban Bayramı Arifesi', halfDay: true },
  '2028-05-05': { name: 'Kurban Bayramı 1. Gün' },
  '2028-05-06': { name: 'Kurban Bayramı 2. Gün' },
  '2028-05-07': { name: 'Kurban Bayramı 3. Gün' },
  '2028-05-08': { name: 'Kurban Bayramı 4. Gün' },
  // 2029
  '2029-02-14': { name: 'Ramazan Bayramı Arifesi', halfDay: true },
  '2029-02-15': { name: 'Ramazan Bayramı 1. Gün' },
  '2029-02-16': { name: 'Ramazan Bayramı 2. Gün' },
  '2029-02-17': { name: 'Ramazan Bayramı 3. Gün' },
  '2029-04-23': { name: 'Kurban Bayramı Arifesi', halfDay: true },
  '2029-04-24': { name: 'Kurban Bayramı 1. Gün' },
  '2029-04-25': { name: 'Kurban Bayramı 2. Gün' },
  '2029-04-26': { name: 'Kurban Bayramı 3. Gün' },
  '2029-04-27': { name: 'Kurban Bayramı 4. Gün' },
};

/* ------------------------------------------------------------------ */
/* Rolling calendar range                                              */
/* ------------------------------------------------------------------ */

/** Earliest year the app offers (first schedules were made in 2024). */
export const CALENDAR_MIN_YEAR = 2024;

/**
 * Selectable range always ends on 31 December of next year, so it rolls forward
 * by itself every new year (e.g. in 2026 the last selectable day is 2027-12-31).
 */
export function getCalendarBounds(today: Date = new Date()): {
  minYear: number;
  maxYear: number;
  minDate: string;
  maxDate: string;
  minMonthKey: string;
  maxMonthKey: string;
} {
  const maxYear = today.getFullYear() + 1;
  const minYear = Math.min(CALENDAR_MIN_YEAR, today.getFullYear());
  return {
    minYear,
    maxYear,
    minDate: `${minYear}-01-01`,
    maxDate: `${maxYear}-12-31`,
    minMonthKey: `${minYear}-01`,
    maxMonthKey: `${maxYear}-12`,
  };
}

/** Years shown in year pickers (min…max, inclusive). */
export function getCalendarYears(today: Date = new Date()): number[] {
  const { minYear, maxYear } = getCalendarBounds(today);
  return Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
}

/** Keeps a month key inside the rolling range. */
export function clampMonthKey(monthKey: string, today: Date = new Date()): string {
  const { minMonthKey, maxMonthKey } = getCalendarBounds(today);
  if (monthKey < minMonthKey) return minMonthKey;
  if (monthKey > maxMonthKey) return maxMonthKey;
  return monthKey;
}

/* ------------------------------------------------------------------ */
/* Religious holidays beyond the official table                        */
/* ------------------------------------------------------------------ */

const movableCache = new Map<number, Record<string, HolidayEntry>>();

function isoFromUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Ramazan / Kurban Bayramı for years not in MOVABLE_HOLIDAYS, derived from the
 * Umm al-Qura Hijri calendar built into the browser. Diyanet's official dates can
 * differ by a day; the manager can correct a day in the day editor.
 */
function computeMovableHolidays(year: number): Record<string, HolidayEntry> {
  const cached = movableCache.get(year);
  if (cached) return cached;
  const out: Record<string, HolidayEntry> = {};
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
    const add = (first: Date, label: string, days: number) => {
      const arife = new Date(first.getTime() - 86400000);
      out[isoFromUtc(arife)] = { name: `${label} Arifesi`, halfDay: true };
      for (let i = 0; i < days; i++) {
        out[isoFromUtc(new Date(first.getTime() + i * 86400000))] = { name: `${label} ${i + 1}. Gün` };
      }
    };
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 86400000)) {
      const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
      if (parts.month === '10' && parts.day === '1') add(d, 'Ramazan Bayramı', 3);
      if (parts.month === '12' && parts.day === '10') add(d, 'Kurban Bayramı', 4);
    }
  } catch {
    // Browser without the Hijri calendar: only fixed holidays are marked.
  }
  movableCache.set(year, out);
  return out;
}

function hasTableYear(year: number): boolean {
  return Object.keys(MOVABLE_HOLIDAYS).some((k) => k.startsWith(`${year}-`));
}

/** Official religious holidays of a year: the Diyanet table when available, else computed. */
function movableHolidaysOf(year: number): Record<string, HolidayEntry> {
  if (hasTableYear(year)) {
    return Object.fromEntries(Object.entries(MOVABLE_HOLIDAYS).filter(([k]) => k.startsWith(`${year}-`)));
  }
  return computeMovableHolidays(year);
}

function movableHolidayOn(dateStr: string): HolidayEntry | undefined {
  return movableHolidaysOf(Number(dateStr.slice(0, 4)))[dateStr];
}

export interface SpecialDay {
  dateStr: string;
  name: string;
  kind: 'holiday' | 'special';
  halfDay?: boolean;
}

/** Non-holiday days tracked in the tally (e.g. 14 Şubat) */
const TRACKED_SPECIAL_DAYS: Record<string, string> = {
  '02-14': 'Sevgililer Günü (14 Şubat)',
};

/** All official holidays of a year plus tracked special days, sorted by date. */
export function listSpecialDays(year: number): SpecialDay[] {
  const out = new Map<string, SpecialDay>();
  for (const [md, h] of Object.entries(FIXED_HOLIDAYS)) {
    const dateStr = `${year}-${md}`;
    out.set(dateStr, { dateStr, name: h.name, kind: 'holiday', halfDay: h.halfDay });
  }
  for (const [dateStr, h] of Object.entries(movableHolidaysOf(year))) {
    out.set(dateStr, { dateStr, name: h.name, kind: 'holiday', halfDay: h.halfDay });
  }
  for (const [md, name] of Object.entries(TRACKED_SPECIAL_DAYS)) {
    const dateStr = `${year}-${md}`;
    if (!out.has(dateStr)) out.set(dateStr, { dateStr, name, kind: 'special' });
  }
  return [...out.values()].sort((a, b) => a.dateStr.localeCompare(b.dateStr));
}

/** True for official holidays and tracked special days such as 14 Şubat. */
export function isTrackedSpecialDate(dateStr: string): boolean {
  const md = dateStr.slice(5);
  return Boolean(FIXED_HOLIDAYS[md] || movableHolidayOn(dateStr) || TRACKED_SPECIAL_DAYS[md]);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } {
  const [y, m] = monthKey.split('-').map(Number);
  return { year: y, monthIndex: m - 1 };
}

export function getDateString(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function formatDateTR(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${pad2(d)}.${pad2(m)}.${y}`;
}

export function formatShortDatesSummary(dates: string[]): string {
  if (dates.length === 0) return '-';
  const sorted = [...dates].sort();
  if (sorted.length === 1) return formatDateTR(sorted[0]);
  // Check if contiguous
  let contiguous = true;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + 'T00:00:00');
    const curr = new Date(sorted[i] + 'T00:00:00');
    const diff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diff !== 1) {
      contiguous = false;
      break;
    }
  }
  if (contiguous) {
    return `${formatDateTR(sorted[0])} – ${formatDateTR(sorted[sorted.length - 1])}`;
  }
  if (sorted.length <= 3) {
    return sorted.map((s) => formatDateTR(s).slice(0, 5)).join(', ');
  }
  return `${sorted.slice(0, 2).map((s) => formatDateTR(s).slice(0, 5)).join(', ')} +${sorted.length - 2} gün`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function addDaysToDateStr(dateStr: string, delta: number): string {
  const dt = new Date(dateStr + 'T00:00:00');
  dt.setDate(dt.getDate() + delta);
  return getDateString(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function getWeekdayIndexFromDateStr(dateStr: string): number {
  const dt = new Date(dateStr + 'T00:00:00');
  return (dt.getDay() + 6) % 7; // 0 = Mon ... 6 = Sun
}

/** Computes monthly mandatory work hours and equivalent workdays (deducting official holidays and per-day administrative leave hours) */
/** Owed hours of a full weekday and of an arife (half day) at the 40 h/week default. */
export const FULL_DAY_OWED_HOURS = 8;
export const HALF_DAY_OWED_HOURS = 5;
/** Default "Haftalık zorunlu çalışma süresi" and the weekday slots it is spread over. */
export const DEFAULT_WEEKLY_HOURS = 40;
export const WEEKDAYS_PER_WEEK = 5;

/** Owed hours of a full weekday for a given weekly mandatory total (40 h → 8 h/day). */
export function dailyFullHours(weeklyHours?: number | null): number {
  const w = weeklyHours && weeklyHours > 0 ? weeklyHours : DEFAULT_WEEKLY_HOURS;
  return w / WEEKDAYS_PER_WEEK;
}
/** Owed hours of an arife (half day), scaled from the full-day hours by the same 5/8 ratio. */
export function halfDayHoursFor(fullDayHours: number): number {
  return (fullDayHours * HALF_DAY_OWED_HOURS) / FULL_DAY_OWED_HOURS;
}

/**
 * Owed hours of one day: weekdays `fullDayHours` (8 h at the 40 h/week default), half days
 * the scaled arife value, weekends and holidays 0, idari izin hours taken off.
 *
 * It is also what a day of yıllık izin or rapor is worth: leave on a weekday takes its
 * owed hours off the plan, leave on a Saturday, Sunday or resmî tatil is 0 h (an empty
 * day), never an extra full day, so it is neither added to the hours nor taken off twice.
 */
export function dayOwedHours(d: CalendarDay, fullDayHours: number = FULL_DAY_OWED_HOURS): number {
  if (d.isWeekend) return 0;
  const baseHours = d.isHalfDay ? halfDayHoursFor(fullDayHours) : fullDayHours;
  if (d.isAdminLeave) return Math.max(0, baseHours - Math.max(0, d.adminLeaveHours ?? fullDayHours));
  return d.isHoliday ? 0 : baseHours;
}

export function computeMonthlyWorkHours(
  calendarDays: CalendarDay[],
  fullDayHours: number = FULL_DAY_OWED_HOURS
): {
  workDays: number;
  mandatoryHours: number;
} {
  let mandatoryHours = 0;
  for (const d of calendarDays) {
    mandatoryHours += dayOwedHours(d, fullDayHours);
  }
  const roundedHours = Math.round(mandatoryHours * 10) / 10;
  return {
    workDays: Math.round((roundedHours / fullDayHours) * 10) / 10,
    mandatoryHours: roundedHours,
  };
}

export function expandDateRange(startStr: string, endStr: string): string[] {
  const s = new Date(startStr + 'T00:00:00');
  const e = new Date(endStr + 'T00:00:00');
  if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return [];
  const dates: string[] = [];
  const cur = new Date(s);
  let guard = 0;
  while (cur <= e && guard < 120) {
    dates.push(getDateString(cur.getFullYear(), cur.getMonth(), cur.getDate()));
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return dates;
}

export function buildMonthCalendar(
  year: number,
  monthIndex: number,
  rules: TeamRules,
  overrides: Record<number, DayOverride> = {}
): CalendarDay[] {
  const totalDays = getDaysInMonth(year, monthIndex);
  const now = new Date();
  const todayStr = getDateString(now.getFullYear(), now.getMonth(), now.getDate());

  const days: CalendarDay[] = [];
  for (let day = 1; day <= totalDays; day++) {
    const dt = new Date(year, monthIndex, day);
    const weekdayIndex = (dt.getDay() + 6) % 7;
    const isWeekend = weekdayIndex >= 5;
    const isFriday = weekdayIndex === 4;
    const dateStr = getDateString(year, monthIndex, day);
    const mmdd = `${pad2(monthIndex + 1)}-${pad2(day)}`;

    const builtInHoliday = movableHolidayOn(dateStr) ?? FIXED_HOLIDAYS[mmdd];
    const override = overrides[day];

    const isAdminLeave = Boolean(override?.isAdminLeave);
    const adminLeaveHours = isAdminLeave
      ? Math.max(0.5, Math.min(8, Number(override?.adminLeaveHours ?? 8)))
      : undefined;

    const isHoliday =
      isAdminLeave ||
      (override?.isHoliday !== undefined
        ? override.isHoliday
        : Boolean(builtInHoliday && !builtInHoliday.halfDay));

    const isHalfDay =
      isAdminLeave || override?.isHoliday !== undefined
        ? Boolean(builtInHoliday?.halfDay) && isAdminLeave
        : Boolean(builtInHoliday?.halfDay);

    const holidayName =
      override?.holidayName !== undefined
        ? override.holidayName
        : isAdminLeave
        ? 'İdari İzin'
        : builtInHoliday?.name;

    const isNonWorkingDay = isWeekend || isHoliday;

    const requiredCounts: Record<string, number> = {};
    for (const shift of rules.shifts) {
      const overrideVal = override?.shiftCounts?.[shift.id];
      requiredCounts[shift.id] =
        overrideVal !== undefined
          ? overrideVal
          : isNonWorkingDay
          ? shift.holidayCount
          : shift.weekdayCount;
    }

    const hasOverride =
      override !== undefined &&
      (override.isHoliday !== undefined ||
        override.isAdminLeave !== undefined ||
        (override.shiftCounts !== undefined && Object.keys(override.shiftCounts).length > 0));

    days.push({
      day,
      dateStr,
      weekdayIndex,
      weekdayShort: WEEKDAY_SHORT_TR[weekdayIndex],
      weekdayFull: WEEKDAY_FULL_TR[weekdayIndex],
      isWeekend,
      isFriday,
      isHoliday,
      isHalfDay,
      isAdminLeave,
      adminLeaveHours,
      holidayName,
      isToday: dateStr === todayStr,
      requiredCounts,
      hasOverride,
    });
  }

  return days;
}

export function getPrevMonthKey(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  if (monthIndex === 0) return getMonthKey(year - 1, 11);
  return getMonthKey(year, monthIndex - 1);
}

export function getNextMonthKey(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  if (monthIndex === 11) return getMonthKey(year + 1, 0);
  return getMonthKey(year, monthIndex + 1);
}

export function formatMonthLabel(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return `${MONTH_NAMES_TR[monthIndex]} ${year}`;
}

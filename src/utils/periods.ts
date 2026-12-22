/**
 * Schedule period length ("Vardiya programınız kaç günlük olacak?"), shared by
 * the quick list and the team module.
 *
 * - 1 Hafta / 2 Hafta: lists always run Monday → Sunday.
 * - 1 Ay / 3 Ay: lists start on the 1st and end on the last day of the month.
 * In every case a person who works the night before the first day is kept free
 * (nöbet izni) on the first day of the new list.
 */
import { addDaysToDateStr, getDaysInMonth, getWeekdayIndexFromDateStr, pad2 } from './calendar';

export type SchedulePeriod = 'week' | 'twoWeeks' | 'month' | 'threeMonths';

export const PERIOD_QUESTION = 'Vardiya programınız kaç günlük olacak?';

export const PERIOD_OPTIONS: { id: SchedulePeriod; label: string; hint: string }[] = [
  { id: 'week', label: '1 Hafta', hint: 'Pazartesi–Pazar' },
  { id: 'twoWeeks', label: '2 Hafta', hint: 'Pazartesi–Pazar, 14 gün' },
  { id: 'month', label: '1 Ay', hint: 'Ayın 1’i – son günü' },
  { id: 'threeMonths', label: '3 Ay', hint: '3 ay art arda' },
];

export const PERIOD_LABEL: Record<SchedulePeriod, string> = {
  week: '1 Hafta',
  twoWeeks: '2 Hafta',
  month: '1 Ay',
  threeMonths: '3 Ay',
};

export function isSchedulePeriod(v: unknown): v is SchedulePeriod {
  return v === 'week' || v === 'twoWeeks' || v === 'month' || v === 'threeMonths';
}

export const isWeekly = (p: SchedulePeriod) => p === 'week' || p === 'twoWeeks';

/** Monday on or before the given date. */
export function mondayOnOrBefore(dateStr: string): string {
  return addDaysToDateStr(dateStr, -getWeekdayIndexFromDateStr(dateStr));
}

/** Fixed Monday that two-week cycles count from, so cycles line up across months. */
const TWO_WEEK_EPOCH = '2024-01-01'; // a Monday

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

function lastDayOfMonthStr(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(getDaysInMonth(year, monthIndex))}`;
}

/** Start and end (inclusive) of the period that contains `dateStr`. */
export function periodRange(period: SchedulePeriod, dateStr: string): { start: string; end: string } {
  if (period === 'week') {
    const start = mondayOnOrBefore(dateStr);
    return { start, end: addDaysToDateStr(start, 6) };
  }
  if (period === 'twoWeeks') {
    const monday = mondayOnOrBefore(dateStr);
    const offset = ((daysBetween(TWO_WEEK_EPOCH, monday) % 14) + 14) % 14;
    const start = addDaysToDateStr(monday, -offset);
    return { start, end: addDaysToDateStr(start, 13) };
  }
  const y = Number(dateStr.slice(0, 4));
  const m = Number(dateStr.slice(5, 7)) - 1;
  const start = `${y}-${pad2(m + 1)}-01`;
  if (period === 'month') return { start, end: lastDayOfMonthStr(y, m) };
  const endMonth = new Date(y, m + 2, 1);
  return { start, end: lastDayOfMonthStr(endMonth.getFullYear(), endMonth.getMonth()) };
}

/**
 * Period that starts at a user-picked date. Weekly periods snap to the Monday of that
 * week (a two-week list may start on any Monday the user picks); monthly ones to the 1st.
 */
export function periodFromStart(period: SchedulePeriod, pickedStart: string): { start: string; end: string } {
  if (period === 'week' || period === 'twoWeeks') {
    const start = mondayOnOrBefore(pickedStart);
    return { start, end: addDaysToDateStr(start, period === 'week' ? 6 : 13) };
  }
  return periodRange(period, pickedStart);
}

/** First day of the period right after the one ending on `end`. */
export function nextPeriodStart(end: string): string {
  return addDaysToDateStr(end, 1);
}

/** Team calendar: weekly periods that overlap the given month (YYYY-MM). */
export function weeklyPeriodsInMonth(period: SchedulePeriod, monthKey: string): { start: string; end: string }[] {
  if (!isWeekly(period)) return [];
  const [y, m] = monthKey.split('-').map(Number);
  const first = `${monthKey}-01`;
  const last = lastDayOfMonthStr(y, m - 1);
  const out: { start: string; end: string }[] = [];
  let cur = periodRange(period, first);
  while (cur.start <= last) {
    out.push(cur);
    cur = periodRange(period, addDaysToDateStr(cur.end, 1));
  }
  return out;
}

export function formatPeriodRange(r: { start: string; end: string }): string {
  const f = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
  return `${f(r.start)} – ${f(r.end)}`;
}

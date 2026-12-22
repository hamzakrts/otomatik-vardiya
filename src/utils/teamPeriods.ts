/**
 * Team schedules are stored per month, but a team may plan in 1-week, 2-week,
 * 1-month or 3-month periods. This runs the monthly generator over any date
 * range (renumbered 1..N), carries the previous period's last-night workers
 * into a day-1 nöbet izni, and writes the cells back into their months.
 */
import type { BalanceHistory, CalendarDay, MonthSchedule, ScheduleCell, Team } from '../types';
import { addDaysToDateStr, buildMonthCalendar, expandDateRange, getNextMonthKey } from './calendar';
import { AutoGenerateResult, generateFairSchedule, isShiftNight, teamNextDay } from './scheduler';
import { periodRange, SchedulePeriod } from './periods';

const monthKeyOf = (dateStr: string) => dateStr.slice(0, 7);
const dayNum = (dateStr: string) => Number(dateStr.slice(8, 10));
const emptyMonth = (): MonthSchedule => ({ cells: {}, overrides: {} });

export function teamPeriod(team: Team): SchedulePeriod {
  return team.rules.periodLength ?? 'month';
}

/** Members on a night shift on `dateStr` (manager's working copy). */
export function nightWorkersOn(team: Team, dateStr: string): string[] {
  const sched = team.schedules[monthKeyOf(dateStr)];
  if (!sched) return [];
  const d = dayNum(dateStr);
  return team.members
    .filter((m) => isShiftNight(sched.cells[m.id]?.[d]?.code ?? '', team.rules.shifts))
    .map((m) => m.id);
}

export interface RangeGenerateResult extends AutoGenerateResult {
  team: Team;
  start: string;
  end: string;
  /** Names that got a day-1 nöbet izni from the previous period */
  carriedNames: string[];
}

/** Each member's shift on `dateStr` (manager's working copy), for next-day rules across periods. */
export function lastDayCodes(team: Team, dateStr: string): Record<string, string> {
  const sched = team.schedules[monthKeyOf(dateStr)];
  const out: Record<string, string> = {};
  if (!sched) return out;
  const d = dayNum(dateStr);
  const ids = new Set(team.rules.shifts.map((s) => s.id));
  for (const m of team.members) {
    const c = sched.cells[m.id]?.[d]?.code ?? '';
    if (ids.has(c)) out[m.id] = c;
  }
  return out;
}

/** Generates `start..end` (inclusive) for the team; other days keep their cells. */
export function generateTeamRange(
  team: Team,
  start: string,
  end: string,
  historyFor: (monthKey: string) => BalanceHistory | undefined,
  opts: { seed?: number } = {}
): RangeGenerateResult {
  const dates = expandDateRange(start, end);
  const months = Array.from(new Set(dates.map(monthKeyOf)));

  // Real calendar days of each month, with that month's overrides.
  const monthDays = new Map<string, Map<string, CalendarDay>>();
  for (const mk of months) {
    const [y, m] = mk.split('-').map(Number);
    const cal = buildMonthCalendar(y, m - 1, team.rules, team.schedules[mk]?.overrides ?? {});
    monthDays.set(mk, new Map(cal.map((d) => [d.dateStr, d])));
  }

  // Virtual calendar 1..N over the range.
  const calendarDays: CalendarDay[] = dates.map((ds, i) => ({ ...monthDays.get(monthKeyOf(ds))!.get(ds)!, day: i + 1 }));
  const virtual: MonthSchedule = { cells: {}, overrides: {}, dayAssignments: {} };
  for (const mem of team.members) virtual.cells[mem.id] = {};
  dates.forEach((ds, i) => {
    const src = team.schedules[monthKeyOf(ds)] ?? emptyMonth();
    const d = dayNum(ds);
    for (const mem of team.members) {
      const c = src.cells[mem.id]?.[d];
      if (c) virtual.cells[mem.id][i + 1] = { ...c };
    }
    if (src.overrides[d]) virtual.overrides[i + 1] = src.overrides[d];
    const list = src.dayAssignments?.[d];
    if (list && list.length > 0) virtual.dayAssignments![i + 1] = list;
  });

  const prevDay = addDaysToDateStr(start, -1);
  const carryNightIds = nightWorkersOn(team, prevDay);
  const prevLast = lastDayCodes(team, prevDay);
  const res = generateFairSchedule(
    team.members,
    calendarDays,
    team.requests,
    team.rules,
    virtual,
    historyFor(monthKeyOf(start)),
    { carryNightIds, prevLast, seed: opts.seed }
  );

  // Write back into the months.
  const now = new Date().toISOString();
  const schedules = { ...team.schedules };
  for (const mk of months) {
    const prev = schedules[mk] ?? emptyMonth();
    const cells: Record<string, Record<number, ScheduleCell>> = {};
    for (const mem of team.members) cells[mem.id] = { ...(prev.cells[mem.id] ?? {}) };
    dates.forEach((ds, i) => {
      if (monthKeyOf(ds) !== mk) return;
      for (const mem of team.members) {
        const c = res.cells[mem.id]?.[i + 1];
        if (c) cells[mem.id][dayNum(ds)] = { ...c };
      }
    });
    schedules[mk] = { ...prev, cells, generatedAt: now, balanceReport: res.balanceReport };
  }

  const ruleIds = new Set(team.rules.shifts.filter((s) => teamNextDay(s, team.rules.shifts) !== 'auto').map((s) => s.id));
  const carriedNames = team.members.filter((m) => m.active && ruleIds.has(prevLast[m.id] ?? '')).map((m) => m.name);
  return { ...res, team: { ...team, schedules }, start, end, carriedNames };
}

/**
 * The range a "generate" press covers for the month on screen:
 * - week / twoWeeks: the chosen Monday–Sunday period
 * - month: that month
 * - threeMonths: that month and the next two (generated one after another so each
 *   month's first day sees the previous month's last night)
 */
export function generationRanges(
  period: SchedulePeriod,
  monthKey: string,
  weeklyStart?: string
): { start: string; end: string }[] {
  if (period === 'week' || period === 'twoWeeks') {
    return [periodRange(period, weeklyStart ?? `${monthKey}-01`)];
  }
  const count = period === 'threeMonths' ? 3 : 1;
  const out: { start: string; end: string }[] = [];
  let mk = monthKey;
  for (let i = 0; i < count; i++) {
    out.push(periodRange('month', `${mk}-01`));
    mk = getNextMonthKey(mk);
  }
  return out;
}

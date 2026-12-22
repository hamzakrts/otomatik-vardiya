import { BalanceHistory, CalendarDay, ScheduleCell, Team, UserAccount } from '../types';
import {
  buildMonthCalendar,
  formatMonthLabel,
  getMonthKey,
  getPrevMonthKey,
  listSpecialDays,
  parseMonthKey,
  SpecialDay,
} from './calendar';
import { applyApprovedRequestsToCells, isShiftNight, isSpecialOffCode } from './scheduler';
import { getCellDisplayInfo } from './shifts';

/**
 * Manager-only tally ("Çetele"). Every entry point checks the viewer first, so the
 * figures cannot be produced for an employee session even if the UI were bypassed.
 */
export class CeteleAccessError extends Error {}

export function canViewCetele(team: Team | null | undefined, viewer: UserAccount | null | undefined): boolean {
  return Boolean(team && viewer && viewer.role === 'manager' && team.managerId === viewer.id);
}

function assertManager(team: Team, viewer: UserAccount | null | undefined): void {
  if (!canViewCetele(team, viewer)) {
    throw new CeteleAccessError('Çetele yalnızca ekibin yöneticisine açıktır.');
  }
}

interface MonthData {
  monthKey: string;
  days: CalendarDay[];
  codeOf: (memberId: string, day: number) => string;
}

function activeMembers(team: Team) {
  return team.members.filter((m) => m.active && m.approvalStatus !== 'pending');
}

/** Official version of a month: the published snapshot if any, else the working copy, with approved requests applied. */
function loadMonth(team: Team, monthKey: string): MonthData | null {
  const schedule = team.schedules[monthKey];
  if (!schedule) return null;
  const { year, monthIndex } = parseMonthKey(monthKey);
  const days = buildMonthCalendar(year, monthIndex, team.rules, schedule.overrides ?? {});
  const base: Record<string, Record<number, ScheduleCell>> =
    schedule.published && schedule.publishedCells ? schedule.publishedCells : schedule.cells ?? {};
  const merged = applyApprovedRequestsToCells(team.members, days, team.requests, team.rules, base);
  return {
    monthKey,
    days,
    codeOf: (memberId, day) => merged[memberId]?.[day]?.code ?? '',
  };
}

function makeDutyTest(team: Team) {
  const hasNight = team.rules.shifts.some((s) => s.isNight);
  const ids = new Set(team.rules.shifts.map((s) => s.id));
  const isWorking = (code: string) => Boolean(code) && !isSpecialOffCode(code) && ids.has(code);
  const isDuty = (code: string) => isWorking(code) && (hasNight ? isShiftNight(code, team.rules.shifts) : true);
  return { hasNight, isWorking, isDuty };
}

export interface TallyRow {
  memberId: string;
  name: string;
  /** Weekend/holiday days on annual leave or sick report */
  leaveWeekends: number;
  /** Weekend/holiday days the member was available (not on leave, report or blank day) */
  availableWeekends: number;
  /** Weekend/holiday duty shifts worked */
  weekendDuties: number;
  /** Availability-fair share of the weekend duties actually worked by the team */
  expectedWeekendDuties: number;
  /** weekendDuties - expected (negative = owes weekend duties) */
  diff: number;
  /** weekendDuties / availableWeekends */
  ratio: number | null;
  /** Working shifts per weekday, index 0 = Pazartesi */
  weekdayCounts: number[];
  specialDaysWorked: number;
}

function tallyMonths(team: Team, monthKeys: string[], cutoffDateStr?: string): { rows: TallyRow[]; monthsUsed: number } {
  const members = activeMembers(team);
  const { hasNight, isWorking, isDuty } = makeDutyTest(team);
  const rows = new Map<string, TallyRow>(
    members.map((m) => [
      m.id,
      {
        memberId: m.id,
        name: m.name,
        leaveWeekends: 0,
        availableWeekends: 0,
        weekendDuties: 0,
        expectedWeekendDuties: 0,
        diff: 0,
        ratio: null,
        weekdayCounts: [0, 0, 0, 0, 0, 0, 0],
        specialDaysWorked: 0,
      },
    ])
  );
  const special = new Set<string>();
  let monthsUsed = 0;

  for (const mk of monthKeys) {
    const data = loadMonth(team, mk);
    if (!data) continue;
    monthsUsed += 1;
    const { year } = parseMonthKey(mk);
    for (const sd of listSpecialDays(year)) special.add(sd.dateStr);

    const monthAvail: Record<string, number> = {};
    let monthDuties = 0;
    for (const day of data.days) {
      if (cutoffDateStr && day.dateStr > cutoffDateStr) continue;
      const isWk = day.isWeekend || day.isHoliday;
      const isSpecial = day.isHoliday || special.has(day.dateStr);
      for (const m of members) {
        const row = rows.get(m.id)!;
        const code = data.codeOf(m.id, day.day);
        if (isWorking(code)) {
          row.weekdayCounts[day.weekdayIndex] += 1;
          if (isSpecial) row.specialDaysWorked += 1;
        }
        if (!isWk) continue;
        if (code === 'Yİ' || code === 'R') {
          row.leaveWeekends += 1;
        } else if (code !== 'B') {
          row.availableWeekends += 1;
          monthAvail[m.id] = (monthAvail[m.id] ?? 0) + 1;
        }
        if (isDuty(code)) {
          row.weekendDuties += 1;
          monthDuties += 1;
        }
      }
    }

    // Distribute this month's weekend duties by availability (night-exempt staff have no share)
    const eligible = members.filter((m) => (hasNight ? !m.exemptFromNight : true) && (monthAvail[m.id] ?? 0) > 0);
    const sumAvail = eligible.reduce((acc, m) => acc + (monthAvail[m.id] ?? 0), 0);
    if (sumAvail > 0) {
      for (const m of eligible) {
        rows.get(m.id)!.expectedWeekendDuties += (monthDuties * (monthAvail[m.id] ?? 0)) / sumAvail;
      }
    }
  }

  const out = [...rows.values()].map((r) => ({
    ...r,
    expectedWeekendDuties: Math.round(r.expectedWeekendDuties * 10) / 10,
    diff: Math.round((r.weekendDuties - r.expectedWeekendDuties) * 10) / 10,
    ratio: r.availableWeekends > 0 ? Math.round((r.weekendDuties / r.availableWeekends) * 100) / 100 : null,
  }));
  return { rows: out, monthsUsed };
}

function monthKeysOfYearUpTo(year: number, lastMonthIndex: number): string[] {
  const keys: string[] = [];
  for (let i = 0; i <= lastMonthIndex; i++) keys.push(getMonthKey(year, i));
  return keys;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface SpecialDayReport extends SpecialDay {
  hasSchedule: boolean;
  workers: { memberId: string; name: string; shortLabel: string }[];
}

export interface CeteleReport {
  lastMonth: { monthKey: string; label: string; rows: TallyRow[]; hasData: boolean };
  thisYear: { year: number; label: string; rows: TallyRow[]; monthsUsed: number; cutoff: string };
  specialDays: SpecialDayReport[];
}

/** Builds the full tally for the month being viewed. Throws CeteleAccessError for non-managers. */
export function buildCeteleReport(team: Team, viewer: UserAccount | null | undefined, monthKey: string): CeteleReport {
  assertManager(team, viewer);
  const { year, monthIndex } = parseMonthKey(monthKey);
  const prevKey = getPrevMonthKey(monthKey);
  const last = tallyMonths(team, [prevKey]);

  const cutoff = todayStr();
  const yearKeys = monthKeysOfYearUpTo(year, monthIndex);
  const thisYear = tallyMonths(team, yearKeys, cutoff);

  const members = activeMembers(team);
  const { isWorking } = makeDutyTest(team);
  const monthCache = new Map<string, MonthData | null>();
  const specialDays: SpecialDayReport[] = listSpecialDays(year).map((sd) => {
    const mk = sd.dateStr.slice(0, 7);
    if (!monthCache.has(mk)) monthCache.set(mk, loadMonth(team, mk));
    const data = monthCache.get(mk) ?? null;
    const dayNum = Number(sd.dateStr.slice(8, 10));
    const workers = data
      ? members
          .map((m) => ({ m, code: data.codeOf(m.id, dayNum) }))
          .filter(({ code }) => isWorking(code))
          .map(({ m, code }) => ({
            memberId: m.id,
            name: m.name,
            shortLabel: getCellDisplayInfo(code, team.rules.shifts, team.rules.shortNames).short,
          }))
      : [];
    return { ...sd, hasSchedule: Boolean(data), workers };
  });

  // Manager-marked extra holidays (day editor) are special days too
  for (const mk of yearKeys) {
    const schedule = team.schedules[mk];
    if (!schedule?.overrides) continue;
    for (const [dayStr, ov] of Object.entries(schedule.overrides)) {
      if (!ov?.isHoliday) continue;
      const dateStr = `${mk}-${String(Number(dayStr)).padStart(2, '0')}`;
      if (specialDays.some((s) => s.dateStr === dateStr)) continue;
      if (!monthCache.has(mk)) monthCache.set(mk, loadMonth(team, mk));
      const data = monthCache.get(mk) ?? null;
      specialDays.push({
        dateStr,
        name: ov.holidayName || 'Özel gün (yönetici)',
        kind: 'holiday',
        hasSchedule: Boolean(data),
        workers: data
          ? members
              .filter((m) => isWorking(data.codeOf(m.id, Number(dayStr))))
              .map((m) => ({
                memberId: m.id,
                name: m.name,
                shortLabel: getCellDisplayInfo(data.codeOf(m.id, Number(dayStr)), team.rules.shifts, team.rules.shortNames).short,
              }))
          : [],
      });
    }
  }
  specialDays.sort((a, b) => a.dateStr.localeCompare(b.dateStr));

  return {
    lastMonth: { monthKey: prevKey, label: formatMonthLabel(prevKey), rows: last.rows, hasData: last.monthsUsed > 0 },
    thisYear: { year, label: `${year} (bugüne kadar)`, rows: thisYear.rows, monthsUsed: thisYear.monthsUsed, cutoff },
    specialDays,
  };
}

/**
 * Balancing input for the generator: the previous 12 months before `targetMonthKey`.
 * Throws CeteleAccessError for non-managers.
 */
export function buildBalanceHistory(team: Team, viewer: UserAccount | null | undefined, targetMonthKey: string): BalanceHistory {
  assertManager(team, viewer);
  const keys: string[] = [];
  let k = getPrevMonthKey(targetMonthKey);
  for (let i = 0; i < 12; i++) {
    keys.push(k);
    k = getPrevMonthKey(k);
  }
  const { rows, monthsUsed } = tallyMonths(team, keys);
  const weekendCarry: Record<string, number> = {};
  const specialCounts: Record<string, number> = {};
  for (const r of rows) {
    weekendCarry[r.memberId] = Math.round((r.expectedWeekendDuties - r.weekendDuties) * 10) / 10;
    specialCounts[r.memberId] = r.specialDaysWorked;
  }
  return { weekendCarry, specialCounts, monthsUsed };
}

import {
  BalanceHistory,
  CalendarDay,
  DayCoverage,
  FairnessSummary,
  MemberStats,
  MonthSchedule,
  ScheduleCell,
  ShiftDefinition,
  ShiftRequest,
  TeamMember,
  TeamRules,
  WeekendBalanceReport,
  WeekendBalanceRow,
} from '../types';
import {
  addDaysToDateStr,
  computeMonthlyWorkHours,
  dailyFullHours,
  dayOwedHours,
  getWeekdayIndexFromDateStr,
  isTrackedSpecialDate,
} from './calendar';
import {
  generateQuickList,
  isDutyShift,
  partTimeRequired,
  QUICK_DAILY_HOURS,
  QuickCell,
  QuickDayInfo,
  QuickEngineHooks,
  QuickLeave,
  QuickManualMap,
  QuickSettings,
  QuickShift,
} from './quickList';
import { hourGapLimit } from './shifts';

export function getPrimaryNightShift(shifts: ShiftDefinition[]): ShiftDefinition | undefined {
  return shifts.find((s) => s.isNight) ?? shifts.find((s) => s.category === 'night');
}

export function getPrimaryDayShift(shifts: ShiftDefinition[]): ShiftDefinition | undefined {
  return shifts.find((s) => s.category === 'day') ?? shifts[0];
}

/** Next-day rule of a team shift: 'auto', 'off' (nöbet izni) or another shift id. */
export function teamNextDay(s: ShiftDefinition, shifts: ShiftDefinition[]): string {
  const v = s.nextDay;
  if (v === 'auto' || v === 'off') return v;
  if (v && v !== s.id && shifts.some((x) => x.id === v)) return v;
  return s.isNight ? 'off' : 'auto';
}

/** A team's shifts in the shared engine's form (same rules as Hızlı Liste). */
export function teamQuickShifts(shifts: ShiftDefinition[]): QuickShift[] {
  return shifts.map((s) => ({
    id: s.id,
    kind: s.isNight || s.category === 'night' ? 'night' : s.category === 'day' ? 'day' : 'mid',
    label: s.name,
    start: s.startTime,
    end: s.endTime,
    count: s.weekdayCount,
    weekendCount: s.holidayCount,
    nextDay: teamNextDay(s, shifts),
  }));
}

/** Nöbet: a night shift, or one followed by a free day (same as Hızlı Liste). */
export function isShiftNight(code: string, shifts: ShiftDefinition[]): boolean {
  const s = shifts.find((sh) => sh.id === code);
  return Boolean(s && (s.isNight || teamNextDay(s, shifts) === 'off'));
}

export function isSpecialOffCode(code: string): boolean {
  return code === 'Nİ' || code === 'Yİ' || code === 'R' || code === 'B' || code === 'Hİ';
}

/** A member's weekly leave for the engine, reading the new fields or the deprecated single field. */
export function memberWeeklyLeave(m: TeamMember): QuickLeave {
  if (m.weeklyLeaveType) {
    const count: QuickLeave['count'] =
      m.weeklyLeaveCount === 2 ? 2 : m.weeklyLeaveCount === 'random' ? 'random' : 1;
    return { count, type: m.weeklyLeaveType };
  }
  // Back-compat for the earlier single-field model.
  switch (m.weeklyLeaveMode) {
    case '1':
      return { count: 1, type: 'weekday' };
    case '2':
      return { count: 2, type: 'weekday' };
    case 'weekend':
      return { count: 2, type: 'weekend' };
    default:
      return { count: 1, type: 'random' };
  }
}

export function getShiftHoursById(code: string, shifts: ShiftDefinition[]): number {
  const s = shifts.find((sh) => sh.id === code);
  return s ? s.hours : 0;
}

/** Groups sorted YYYY-MM-DD strings into contiguous [start, end, length] blocks */
function groupContiguousDates(dates: string[]): { start: string; end: string; length: number }[] {
  if (dates.length === 0) return [];
  const uniqueSorted = Array.from(new Set(dates)).sort();
  const blocks: { start: string; end: string; length: number }[] = [];

  let start = uniqueSorted[0];
  let prev = uniqueSorted[0];
  let length = 1;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const curr = uniqueSorted[i];
    if (addDaysToDateStr(prev, 1) === curr) {
      prev = curr;
      length += 1;
    } else {
      blocks.push({ start, end: prev, length });
      start = curr;
      prev = curr;
      length = 1;
    }
  }
  blocks.push({ start, end: prev, length });
  return blocks;
}

export interface ApprovedDayEntry {
  code: string;
  source: 'request' | 'leave_buffer' | 'leave_weekend';
}

/**
 * Resolves all approved requests + annual leave buffer days + 5-day leave weekend protections
 * for a single team member across their full approved request history.
 */
export function resolveMemberApprovedMap(
  memberId: string,
  requests: ShiftRequest[],
  rules: TeamRules
): Map<string, ApprovedDayEntry> {
  const map = new Map<string, ApprovedDayEntry>();
  const approved = requests.filter((r) => r.memberId === memberId && r.status === 'onaylandi');

  const annualLeaveDates: string[] = [];
  const primaryDay = getPrimaryDayShift(rules.shifts);
  const primaryNight = getPrimaryNightShift(rules.shifts);

  // First pass: collect explicit approved requests
  for (const req of approved) {
    for (const dateStr of req.dates) {
      if (req.type === 'yillik_izin') {
        annualLeaveDates.push(dateStr);
        map.set(dateStr, { code: 'Yİ', source: 'request' });
      } else if (req.type === 'rapor') {
        // Sick leave overrides any other request on that date
        map.set(dateStr, { code: 'R', source: 'request' });
      } else if (req.type === 'bosluk') {
        if (!map.has(dateStr)) {
          map.set(dateStr, { code: 'B', source: 'request' });
        }
      } else if (req.type === 'nobet' && primaryNight) {
        if (!map.has(dateStr)) {
          map.set(dateStr, { code: primaryNight.id, source: 'request' });
        }
      } else if (req.type === 'gunduz' && primaryDay) {
        if (!map.has(dateStr)) {
          map.set(dateStr, { code: primaryDay.id, source: 'request' });
        }
      }
    }
  }

  // Second pass: add buffer days & 5-day weekend off rules around contiguous annual leave blocks
  const blocks = groupContiguousDates(annualLeaveDates);
  for (const block of blocks) {
    // Buffer BEFORE annual leave
    for (let i = 1; i <= rules.annualLeaveBufferBefore; i++) {
      const d = addDaysToDateStr(block.start, -i);
      if (!map.has(d)) {
        map.set(d, { code: 'B', source: 'leave_buffer' });
      }
    }

    // Buffer AFTER annual leave
    for (let i = 1; i <= rules.annualLeaveBufferAfter; i++) {
      const d = addDaysToDateStr(block.end, i);
      if (!map.has(d)) {
        map.set(d, { code: 'B', source: 'leave_buffer' });
      }
    }

    // 5-day (or longer) annual leave weekend rules
    if (block.length >= 5) {
      if (rules.fiveDayLeavePrevWeekendOff) {
        // Find the immediately preceding weekend (Sat & Sun) strictly before block.start
        let cursor = addDaysToDateStr(block.start, -1);
        for (let step = 0; step < 7; step++) {
          const wd = getWeekdayIndexFromDateStr(cursor);
          if (wd === 6) {
            // Sunday & Saturday right before it
            if (!map.has(cursor)) map.set(cursor, { code: 'B', source: 'leave_weekend' });
            const sat = addDaysToDateStr(cursor, -1);
            if (!map.has(sat)) map.set(sat, { code: 'B', source: 'leave_weekend' });
            break;
          }
          if (wd === 5) {
            if (!map.has(cursor)) map.set(cursor, { code: 'B', source: 'leave_weekend' });
            const sun = addDaysToDateStr(cursor, 1);
            if (!map.has(sun) && sun < block.start) {
              map.set(sun, { code: 'B', source: 'leave_weekend' });
            }
            break;
          }
          cursor = addDaysToDateStr(cursor, -1);
        }
      }

      if (rules.fiveDayLeaveNextWeekendOff) {
        // Find the immediately following weekend (Sat & Sun) strictly after block.end
        let cursor = addDaysToDateStr(block.end, 1);
        for (let step = 0; step < 7; step++) {
          const wd = getWeekdayIndexFromDateStr(cursor);
          if (wd === 5) {
            // Saturday & Sunday right after it
            if (!map.has(cursor)) map.set(cursor, { code: 'B', source: 'leave_weekend' });
            const sun = addDaysToDateStr(cursor, 1);
            if (!map.has(sun)) map.set(sun, { code: 'B', source: 'leave_weekend' });
            break;
          }
          if (wd === 6) {
            if (!map.has(cursor)) map.set(cursor, { code: 'B', source: 'leave_weekend' });
            break;
          }
          cursor = addDaysToDateStr(cursor, 1);
        }
      }
    }
  }

  return map;
}

/** Merges approved requests (and leave buffer/weekend rules) cleanly into the monthly schedule grid */
export function applyApprovedRequestsToCells(
  members: TeamMember[],
  calendarDays: CalendarDay[],
  requests: ShiftRequest[],
  rules: TeamRules,
  existingCells: Record<string, Record<number, ScheduleCell>> = {}
): Record<string, Record<number, ScheduleCell>> {
  const next: Record<string, Record<number, ScheduleCell>> = {};
  const validShiftIds = new Set(rules.shifts.map((s) => s.id));

  for (const member of members) {
    next[member.id] = {};
    const approvedMap = resolveMemberApprovedMap(member.id, requests, rules);

    for (const day of calendarDays) {
      const approvedEntry = approvedMap.get(day.dateStr);
      const prev = existingCells[member.id]?.[day.day];

      if (approvedEntry) {
        // If user manually overrode a non-annual-leave buffer, keep manual only if it's explicit manual
        if (
          prev?.source === 'manual' &&
          approvedEntry.source !== 'request'
        ) {
          next[member.id][day.day] = { ...prev };
        } else {
          next[member.id][day.day] = {
            code: approvedEntry.code,
            locked: true,
            source: approvedEntry.source,
          };
        }
      } else if (
        prev &&
        (prev.source === 'request' || prev.source === 'leave_buffer' || prev.source === 'leave_weekend')
      ) {
        // Request was unapproved or deleted; release cell
        next[member.id][day.day] = { code: '', locked: false };
      } else if (prev && (prev.code === '' || isSpecialOffCode(prev.code) || validShiftIds.has(prev.code))) {
        next[member.id][day.day] = { ...prev };
      } else {
        next[member.id][day.day] = { code: '', locked: false };
      }
    }
  }
  return next;
}

/** Computes detailed member statistics, per-shift daily coverage, and fairness summary */
export function computeScheduleStats(
  members: TeamMember[],
  calendarDays: CalendarDay[],
  schedule: MonthSchedule,
  rules: TeamRules
): {
  memberStats: MemberStats[];
  coverage: DayCoverage[];
  summary: FairnessSummary;
} {
  const activeMembers = members.filter((m) => m.active && m.approvalStatus !== 'pending');
  const dailyFull = dailyFullHours(rules.weeklyHours);
  const shiftMap = new Map(rules.shifts.map((s) => [s.id, s]));
  const workAreas = rules.workAreas ?? [];
  const hasMultipleAreas = workAreas.length > 1;
  const validAreaIds = new Set(workAreas.map((a) => a.id));

  const memberStats: MemberStats[] = activeMembers.map((member) => {
    const row = schedule.cells[member.id] ?? {};
    const countsByShift: Record<string, number> = {};
    for (const s of rules.shifts) countsByShift[s.id] = 0;
    const areaCounts: Record<string, number> = {};
    if (hasMultipleAreas) {
      for (const a of workAreas) areaCounts[a.id] = 0;
    }

    let totalNightShifts = 0;
    let weekendHolidayNightShifts = 0;
    let fridayNightShifts = 0;
    let restDays = 0;
    let annualLeaveDays = 0;
    let blankOffDays = 0;
    let workedHours = 0;
    let annualLeaveHours = 0;
    let reportDays = 0;
    let reportHours = 0;
    let requiredHours = 0;

    for (const day of calendarDays) {
      const code = row[day.day]?.code ?? '';
      // Hızlı Liste rule: izin, rapor and haftalık izin days owe nothing; worked = shift hours only.
      if (code !== 'Yİ' && code !== 'R' && code !== 'Hİ') requiredHours += dayOwedHours(day, dailyFull);
      if (code === 'R') {
        reportDays += 1;
        // Weekday rapor is worth that day's owed hours; on a weekend or holiday it is 0.
        reportHours += dayOwedHours(day, dailyFull);
      } else if (code === 'Nİ') {
        restDays += 1;
      } else if (code === 'Hİ') {
        // Haftalık izin: weekly rest day, 0 h worked and no owed hours.
        blankOffDays += 1;
      } else if (code === 'Yİ') {
        annualLeaveDays += 1;
        // Weekday izin is worth that day's owed hours; izin falling on a
        // Saturday, Sunday or resmî tatil is an empty day: 0 h, never an extra full day.
        annualLeaveHours += dayOwedHours(day, dailyFull);
      } else if (code === 'B') {
        blankOffDays += 1;
        // User requirement: requested blank/off day counts as 0 hours worked
      } else if (code && shiftMap.has(code)) {
        const shift = shiftMap.get(code)!;
        countsByShift[shift.id] = (countsByShift[shift.id] ?? 0) + 1;
        workedHours += shift.hours;
        if (shift.isNight) {
          totalNightShifts += 1;
          if (day.isWeekend || day.isHoliday) weekendHolidayNightShifts += 1;
          if (day.isFriday) fridayNightShifts += 1;
        }
        const assignedAreaId = row[day.day]?.areaId;
        if (hasMultipleAreas && assignedAreaId && validAreaIds.has(assignedAreaId)) {
          areaCounts[assignedAreaId] = (areaCounts[assignedAreaId] ?? 0) + 1;
        }
      }
    }

    // Part-time: owed/target is the contracted hours, not the owed-per-day sum.
    if (member.partTime) requiredHours = partTimeRequired(member.partTime, calendarDays.length);

    const totalHours = workedHours + annualLeaveHours + reportHours;

    return {
      memberId: member.id,
      name: member.name,
      exemptFromNight: member.exemptFromNight,
      countsByShift,
      totalNightShifts,
      weekendHolidayNightShifts,
      fridayNightShifts,
      restDays,
      annualLeaveDays,
      blankOffDays,
      workedHours,
      annualLeaveHours,
      reportDays,
      reportHours,
      totalHours,
      diffFromAverage: 0,
      requiredHours: Math.round(requiredHours * 10) / 10,
      overtimeHours: 0,
      areaCounts: hasMultipleAreas ? areaCounts : undefined,
    };
  });

  // Comparison pool for the 16h cap: active staff with no requested blank-off days
  // (so someone taking 6 unpaid/blank off days doesn't falsely distort the full-month gap)
  const fullPool = memberStats.filter(
    (s) => s.blankOffDays === 0
  );
  const comparisonPool = fullPool.length >= 2 ? fullPool : memberStats;
  const hasBlankOffMembers = memberStats.some((s) => s.blankOffDays > 0);

  const { workDays, mandatoryHours: mandatoryMonthlyHours } =
    computeMonthlyWorkHours(calendarDays, dailyFull);

  const hoursArr = comparisonPool.map((s) => s.totalHours);
  const minHours = hoursArr.length ? Math.min(...hoursArr) : 0;
  const maxHours = hoursArr.length ? Math.max(...hoursArr) : 0;
  // The gap is measured on overtime (worked − owed after izin / rapor, as in Hızlı
  // Liste), not on total hours, so someone on leave or rapor is not marked as "low".
  const otArr = comparisonPool.map((s) => s.workedHours - s.requiredHours);
  const spreadHours = otArr.length ? Math.round((Math.max(...otArr) - Math.min(...otArr)) * 10) / 10 : 0;
  const averageHours = hoursArr.length
    ? Math.round((hoursArr.reduce((acc, v) => acc + v, 0) / hoursArr.length) * 10) / 10
    : 0;

  for (const s of memberStats) {
    s.diffFromAverage = Math.round((s.totalHours - averageHours) * 10) / 10;
    s.overtimeHours = Math.round((s.workedHours - s.requiredHours) * 10) / 10;
  }

  const nightPool = comparisonPool.filter((s) => !s.exemptFromNight);
  const wkArr = (nightPool.length ? nightPool : comparisonPool).map(
    (s) => s.weekendHolidayNightShifts
  );
  const minWeekendShifts = wkArr.length ? Math.min(...wkArr) : 0;
  const maxWeekendShifts = wkArr.length ? Math.max(...wkArr) : 0;

  let totalRequiredSlots = 0;
  let totalFilledSlots = 0;
  const underfilledDays: number[] = [];

  const coverage: DayCoverage[] = calendarDays.map((day) => {
    const actualByShift: Record<string, number> = {};
    const targetByShift: Record<string, number> = {};
    let isAllOk = true;

    for (const shift of rules.shifts) {
      let actual = 0;
      for (const m of activeMembers) {
        if ((schedule.cells[m.id]?.[day.day]?.code ?? '') === shift.id) {
          actual += 1;
        }
      }
      const target = day.requiredCounts[shift.id] ?? 0;
      actualByShift[shift.id] = actual;
      targetByShift[shift.id] = target;
      totalRequiredSlots += target;
      totalFilledSlots += Math.min(actual, target);
      if (actual < target) isAllOk = false;
    }

    if (!isAllOk) underfilledDays.push(day.day);

    return {
      day: day.day,
      actualByShift,
      targetByShift,
      isAllOk,
    };
  });

  return {
    memberStats,
    coverage,
    summary: {
      activeCount: activeMembers.length,
      minHours,
      maxHours,
      spreadHours,
      averageHours,
      isGapCompliant: spreadHours <= hourGapLimit(rules),
      minWeekendShifts,
      maxWeekendShifts,
      totalRequiredSlots,
      totalFilledSlots,
      underfilledDays,
      comparisonMemberIds: comparisonPool.map((s) => s.memberId),
      hasBlankOffMembers,
      workDays,
      mandatoryMonthlyHours,
    },
  };
}

export interface GenerateOptions {
  /**
   * Members who worked a night shift on the day before the first calendar day
   * (end of the previous week/month). They get nöbet izni (Nİ) on day 1.
   */
  carryNightIds?: string[];
  /** Each member's code on the day before the first day (next-day rules carry over) */
  prevLast?: Record<string, string>;
  /** "Çizelgeyi Yenile": another order of near-ties (see QuickEngineHooks.seed) */
  seed?: number;
}

/** Day of month for messages (calendar may be a renumbered week range). */
const dayOfMonth = (day: CalendarDay) => Number(day.dateStr.slice(8, 10));

export interface AutoGenerateResult {
  cells: Record<string, Record<number, ScheduleCell>>;
  warnings: string[];
  spreadHours: number;
  balanceReport?: WeekendBalanceReport;
}

/**
 * Generates a fair monthly multi-shift schedule enforcing:
 * - Dynamic shifts (1: Gündüz, 2: Gündüz+Gece, 3: Gündüz+Gece+Aracı, 4+: custom)
 * - Approved employee requests (Nöbet, Boşluk, Yıllık İzin=8s, Gündüz Çalışma)
 * - Annual leave before/after buffer days and 5-day weekend off protections
 * - Post-call mandatory rest (no working the day after ANY night shift)
 * - Max consecutive alternating-day (günaşırı) night shifts: maxConsecutiveAlternateNights
 * - Local-search swap optimizer to keep hour spread <= maxHourGap (16h)
 */
export function generateFairSchedule(
  members: TeamMember[],
  calendarDays: CalendarDay[],
  requests: ShiftRequest[],
  rules: TeamRules,
  existingSchedule: MonthSchedule,
  history?: BalanceHistory,
  options: GenerateOptions = {}
): AutoGenerateResult {
  const activeMembers = members.filter((m) => m.active && m.approvalStatus !== 'pending');
  const warnings: string[] = [];
  const totalDays = calendarDays.length;

  if (activeMembers.length === 0) {
    return {
      cells: applyApprovedRequestsToCells(members, calendarDays, requests, rules, {}),
      warnings: ['Ekipte aktif çalışan bulunamadığı için çizelge oluşturulamadı.'],
      spreadHours: 0,
    };
  }

  // Phase 1: Merge approved requests, leave buffers, 5-day weekends & user-locked cells
  const baseMerged = applyApprovedRequestsToCells(
    members,
    calendarDays,
    requests,
    rules,
    existingSchedule.cells
  );

  const cells: Record<string, Record<number, ScheduleCell>> = {};
  for (const m of members) {
    cells[m.id] = {};
    for (const day of calendarDays) {
      const prev = baseMerged[m.id]?.[day.day];
      if (prev?.locked && prev.code !== '') {
        cells[m.id][day.day] = { ...prev };
      } else {
        cells[m.id][day.day] = { code: '', locked: false };
      }
    }
  }

  const getCode = (mid: string, d: number): string =>
    d >= 1 && d <= totalDays ? cells[mid]?.[d]?.code ?? '' : '';

  const isLocked = (mid: string, d: number): boolean =>
    Boolean(cells[mid]?.[d]?.locked);

  // Enforce mandatory Nİ immediately after any pre-locked night shift
  for (const m of activeMembers) {
    for (const day of calendarDays) {
      if (isShiftNight(getCode(m.id, day.day), rules.shifts) && day.day + 1 <= totalDays) {
        if (getCode(m.id, day.day + 1) === '' && !isLocked(m.id, day.day + 1)) {
          cells[m.id][day.day + 1] = { code: 'Nİ', locked: false, source: 'post_call' };
        }
      }
    }
  }

  // Nöbet izni on day 1 for whoever worked the last night of the previous period
  const firstDay = calendarDays[0];
  if (firstDay) {
    for (const mid of options.carryNightIds ?? []) {
      const m = activeMembers.find((x) => x.id === mid);
      if (!m) continue;
      const cur = cells[m.id][firstDay.day];
      if (!cur.locked || cur.code === '') {
        cells[m.id][firstDay.day] = { code: 'Nİ', locked: false, source: 'post_call' };
      } else if (!isSpecialOffCode(cur.code)) {
        warnings.push(
          `${m.name}: önceki dönemin son günü gece çalıştığı için ${dayOfMonth(firstDay)} ${firstDay.weekdayShort} boş kalmalı, ancak onaylı talep ya da kilitli hücre nedeniyle vardiya yazılı.`
        );
      }
    }
  }

  // ---- Same engine as Hızlı Liste: the team's calendar, requests and lists become hooks ----
  const dayAssignments = existingSchedule.dayAssignments ?? {};
  const activeIdSet = new Set(activeMembers.map((m) => m.id));
  const assignedListFor = (d: number): string[] | null => {
    const list = (dayAssignments[d] ?? []).filter((id) => activeIdSet.has(id));
    return list.length > 0 ? list : null;
  };
  /** On days with a manager-chosen list, only listed members may get a shift */
  const allowedOn = (mid: string, d: number): boolean => {
    const list = assignedListFor(d);
    return !list || list.includes(mid);
  };
  const isLeaveCode = (c: string): boolean => c === 'Yİ' || c === 'R' || c === 'B';
  const nameOf = (mid: string) => members.find((m) => m.id === mid)?.name ?? mid;

  // Unique display names (the engine keys people by name).
  const seenNames = new Map<string, number>();
  const engineNames = activeMembers.map((m) => {
    const base = (m.name || 'Adsız').trim() || 'Adsız';
    const k = base.toLocaleLowerCase('tr-TR');
    const c = (seenNames.get(k) ?? 0) + 1;
    seenNames.set(k, c);
    return c === 1 ? base : `${base} (${c})`;
  });
  const quickShifts = teamQuickShifts(rules.shifts);
  const quickById = new Map(quickShifts.map((q) => [q.id, q]));
  const isDuty = (code: string) => isDutyShift(quickById.get(code));
  const dates = calendarDays.map((d) => d.dateStr);

  // Locked cells (manual edits, approved requests, leave buffers) are the engine's hand-entered cells.
  const manual: QuickManualMap = {};
  activeMembers.forEach((m, p) => {
    const row: Record<string, QuickCell> = {};
    for (const day of calendarDays) {
      const c = cells[m.id][day.day];
      if (!c.locked || !c.code) continue;
      const code = quickById.has(c.code) || ['Nİ', 'Yİ', 'R', 'B'].includes(c.code) ? c.code : '';
      if (code) row[day.dateStr] = { code, manual: true };
    }
    manual[engineNames[p]] = row;
  });

  // The previous period's last day: next-day rules carry over (Gece → Nİ, Ara → Ara 2 …).
  const prevLast: Record<string, string> = {};
  const nightId = getPrimaryNightShift(rules.shifts)?.id;
  activeMembers.forEach((m, p) => {
    const code = options.prevLast?.[m.id] ?? (options.carryNightIds?.includes(m.id) ? nightId : undefined);
    if (code && quickById.has(code)) prevLast[engineNames[p]] = code;
  });

  // Owed hours exactly as the team's tally counts them (computeMonthlyWorkHours; Yİ and R
  // count as worked hours), so the engine evens out the same "Mesai" the grid shows.
  const dailyFull = dailyFullHours(rules.weeklyHours);
  const dayOwed = (d: CalendarDay) => dayOwedHours(d, dailyFull);
  const engineDays: QuickDayInfo[] = calendarDays.map((day) => ({
    dateStr: day.dateStr,
    weekday: day.weekdayIndex,
    weekendLike: day.isWeekend || day.isHoliday,
    holidayName: day.holidayName,
    requiredHours: dayOwed(day),
  }));
  const owedTotal = calendarDays.reduce((a, d) => a + dayOwed(d), 0);
  // Same as the tally (computeScheduleStats) and Hızlı Liste: an izin / rapor day takes
  // off that day's owed hours.
  const engineRequired = activeMembers.map((m) => {
    // Part-time: contracted target replaces owed hours (and ignores izin/rapor deductions).
    if (m.partTime) return partTimeRequired(m.partTime, calendarDays.length);
    let leave = 0;
    for (const day of calendarDays) {
      const c = cells[m.id][day.day];
      if (c.locked && (c.code === 'Yİ' || c.code === 'R')) leave += dayOwed(day);
    }
    return owedTotal - leave;
  });

  const specialDayIdx = new Set(
    calendarDays.map((d, i) => (d.isHoliday || isTrackedSpecialDate(d.dateStr) ? i : -1)).filter((i) => i >= 0)
  );
  const specialHist = history?.specialCounts ?? {};
  const carryIn = history?.weekendCarry ?? {};
  const clampCarry = (v: number) => Math.max(-2, Math.min(2, v));

  const settings: QuickSettings = {
    names: engineNames,
    startDate: dates[0],
    endDate: dates[dates.length - 1],
    shifts: quickShifts,
    weeklyHours: rules.weeklyHours,
    prevLast,
    maxAlternate: rules.maxConsecutiveAlternateNights >= 1 ? Math.floor(rules.maxConsecutiveAlternateNights) : null,
    maxDaysOff: rules.maxConsecutiveDaysOff >= 1 ? Math.floor(rules.maxConsecutiveDaysOff) : null,
    // 0 = automatic (one longest shift)
    maxOvertimeGap: rules.maxHourGap > 0 ? rules.maxHourGap : null,
    leaveModes: Object.fromEntries(
      activeMembers.map((m, p) => [engineNames[p], memberWeeklyLeave(m)])
    ),
    // "Özel Durum": only this shift (ignored if the shift no longer exists), and part-time target.
    restrictShift: activeMembers.map((m) =>
      m.shiftRestriction && quickById.has(m.shiftRestriction) ? m.shiftRestriction : null
    ),
    partTime: activeMembers.map((m) => m.partTime ?? null),
  };
  const hooks: QuickEngineHooks = {
    seed: options.seed,
    days: engineDays,
    required: engineRequired,
    hours: Object.fromEntries(rules.shifts.map((sh) => [sh.id, sh.hours])),
    need: (d, id) => calendarDays[d].requiredCounts[id] ?? 0,
    allowed: (p, d, id) => {
      const m = activeMembers[p];
      if (!allowedOn(m.id, calendarDays[d].day)) return false;
      if (m.exemptFromNight && isDuty(id)) return false;
      return true;
    },
    weekendCarry: rules.balanceWeekends ? activeMembers.map((m) => clampCarry(carryIn[m.id] ?? 0)) : undefined,
    extraScore: (p, d, id, codeAt) => {
      let extra = 0;
      const day = calendarDays[d];
      if (rules.balanceFridays && day.isFriday && isDuty(id)) {
        let fri = 0;
        calendarDays.forEach((cd, i) => {
          if (cd.isFriday && isDuty(codeAt(p, i))) fri++;
        });
        extra += fri * 60;
      }
      if (specialDayIdx.has(d)) {
        let sp = specialHist[activeMembers[p].id] ?? 0;
        specialDayIdx.forEach((i) => {
          if (quickById.has(codeAt(p, i))) sp++;
        });
        extra += sp * 40;
      }
      return extra;
    },
  };

  const result = generateQuickList(settings, manual, hooks);
  warnings.push(...result.warnings);

  // Write the engine's cells back; hand-entered cells keep their source and lock.
  activeMembers.forEach((m, p) => {
    calendarDays.forEach((day, d) => {
      const qc = result.cells[p][d];
      if (qc.manual) return;
      if (!qc.code) cells[m.id][day.day] = { code: '', locked: false };
      else if (qc.code === 'Nİ') cells[m.id][day.day] = { code: 'Nİ', locked: false, source: 'post_call' };
      else cells[m.id][day.day] = { code: qc.code, locked: false, source: 'auto' };
    });
  });

  // Assign work areas fairly across coworkers on each shift and across the month
  const workAreas = rules.workAreas ?? [];
  if (workAreas.length > 1) {
    const validAreaIds = new Set(workAreas.map((a) => a.id));
    const areaCounts: Record<string, Record<string, number>> = {};
    const lastArea: Record<string, string> = {};
    for (const m of activeMembers) {
      areaCounts[m.id] = {};
      for (const a of workAreas) areaCounts[m.id][a.id] = 0;
    }
    for (const day of calendarDays) {
      for (const m of activeMembers) {
        const cell = cells[m.id]?.[day.day];
        if (!cell || !cell.code || isSpecialOffCode(cell.code)) continue;
        if (cell.locked && cell.areaId && validAreaIds.has(cell.areaId)) {
          areaCounts[m.id][cell.areaId] = (areaCounts[m.id][cell.areaId] ?? 0) + 1;
        }
      }
    }
    for (const day of calendarDays) {
      for (const shift of rules.shifts) {
        const usedOnShift: Record<string, number> = {};
        for (const a of workAreas) usedOnShift[a.id] = 0;
        const unassigned: string[] = [];
        for (const m of activeMembers) {
          const cell = cells[m.id]?.[day.day];
          if (!cell || cell.code !== shift.id) continue;
          if (cell.locked && cell.areaId && validAreaIds.has(cell.areaId)) {
            usedOnShift[cell.areaId] = (usedOnShift[cell.areaId] ?? 0) + 1;
            lastArea[m.id] = cell.areaId;
          } else {
            unassigned.push(m.id);
          }
        }
        for (const mid of unassigned) {
          let bestArea = workAreas[0].id;
          let bestScore = Infinity;
          for (const area of workAreas) {
            const score =
              (usedOnShift[area.id] ?? 0) * 10000 + (areaCounts[mid][area.id] ?? 0) * 100 + (lastArea[mid] === area.id ? 10 : 0);
            if (score < bestScore) {
              bestScore = score;
              bestArea = area.id;
            }
          }
          cells[mid][day.day] = { ...cells[mid][day.day], areaId: bestArea };
          usedOnShift[bestArea] = (usedOnShift[bestArea] ?? 0) + 1;
          areaCounts[mid][bestArea] = (areaCounts[mid][bestArea] ?? 0) + 1;
          lastArea[mid] = bestArea;
        }
      }
    }
  }

  const finalStats = computeScheduleStats(members, calendarDays, { cells, overrides: existingSchedule.overrides }, rules);
  // The engine already reports an overtime gap above the limit, with its reason.
  if (finalStats.summary.spreadHours > hourGapLimit(rules) && !warnings.some((w) => w.startsWith('Fazla mesai farkı'))) {
    warnings.push(
      `Fazla mesai farkı ${finalStats.summary.spreadHours} sa (${rules.maxHourGap > 0 ? 'sınır' : 'otomatik hedef'} ${hourGapLimit(rules)} sa). Neden: kilitli hücreler ya da çalışma alanı ataması sonrası saat değişti.`
    );
  }

  // ---- Weekend balance report (from the engine), zero-weekend reasons, day-list conflicts ----
  const rows: WeekendBalanceRow[] = activeMembers.map((m, p) => {
    const sm = result.summary[p];
    return {
      memberId: m.id,
      name: m.name,
      available: sm.weekendAvailable,
      duties: sm.weekendDuties,
      expected: sm.weekendTarget,
      carryIn: Math.round((carryIn[m.id] ?? 0) * 10) / 10,
    };
  });
  const spread = Math.max(0, ...rows.filter((r) => r.available > 0).map((r) => Math.abs(r.duties - r.expected)));
  const wkSlots = calendarDays.reduce(
    (acc, day) => acc + (day.isWeekend || day.isHoliday ? rules.shifts.reduce((a, sh) => a + (day.requiredCounts[sh.id] ?? 0), 0) : 0),
    0
  );
  const withinOne = !rules.balanceWeekends || result.weekendWithinOne;

  const zeroNotes: string[] = [];
  if (wkSlots > 0) {
    activeMembers.forEach((m, p) => {
      if (rows[p].duties > 0) return;
      const wkDays = calendarDays.filter((d) => d.isWeekend || d.isHoliday);
      const free = wkDays.filter((d) => !isLeaveCode(cells[m.id]?.[d.day]?.code ?? ''));
      if (free.length === 0) {
        zeroNotes.push(`${m.name}: bu dönem tüm hafta sonu/tatil günlerinde izinli, raporlu veya boşlukta olduğu için hafta sonu nöbeti yazılmadı.`);
      } else if (free.every((d) => !allowedOn(m.id, d.day))) {
        zeroNotes.push(`${m.name}: müsait olduğu hafta sonu günlerinin hepsinde seçili gün listesinde yer almadığı için hafta sonu nöbeti yazılamadı.`);
      } else {
        zeroNotes.push(`${m.name}: müsait olduğu hafta sonlarında sonraki gün kuralları, günaşırı/boş gün sınırları ve kadro dağılımı nedeniyle hafta sonu nöbeti yazılamadı.`);
      }
    });
  }

  const assignmentNotes: string[] = [];
  for (const day of calendarDays) {
    const list = assignedListFor(day.day);
    if (!list) continue;
    const required = rules.shifts.reduce((acc, sh) => acc + (day.requiredCounts[sh.id] ?? 0), 0);
    const working = list.filter((mid) => {
      const c = cells[mid]?.[day.day]?.code ?? '';
      return Boolean(c) && !isSpecialOffCode(c);
    });
    const onLeave = list.filter((mid) => isLeaveCode(cells[mid]?.[day.day]?.code ?? ''));
    if (working.length < required) {
      const leaveTxt = onLeave.length ? ` (izinli/raporlu/boşluk: ${onLeave.map(nameOf).join(', ')})` : '';
      assignmentNotes.push(
        `${dayOfMonth(day)} ${day.weekdayShort}: seçili ${list.length} kişiden ${working.length} kişiye vardiya yazılabildi, ${required} kişi gerekiyordu${leaveTxt}.`
      );
    }
    const outsiders = activeMembers.filter((m) => {
      if (list.includes(m.id)) return false;
      const c = cells[m.id]?.[day.day]?.code ?? '';
      return Boolean(c) && !isSpecialOffCode(c);
    });
    if (outsiders.length) {
      assignmentNotes.push(
        `${dayOfMonth(day)} ${day.weekdayShort}: listede olmayan ${outsiders.map((m) => m.name).join(', ')} onaylı talep veya kilitli hücre nedeniyle çalışıyor.`
      );
    }
  }
  warnings.push(...assignmentNotes);

  return {
    cells,
    warnings: Array.from(new Set(warnings)),
    spreadHours: finalStats.summary.spreadHours,
    balanceReport: {
      generatedAt: new Date().toISOString(),
      withinOne,
      spread: Math.round(spread * 10) / 10,
      rows,
      zeroNotes,
      assignmentNotes,
      balance: result.balance,
      people: activeMembers.map((m, p) => ({
        memberId: m.id,
        name: m.name,
        duty: result.summary[p].duty,
        mesai: result.summary[p].mesai,
        alternate: result.summary[p].alternate,
        note: result.summary[p].balanceNote,
      })),
    },
  };
}

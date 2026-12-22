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
  getWeekdayIndexFromDateStr,
  isTrackedSpecialDate,
} from './calendar';

export function getPrimaryNightShift(shifts: ShiftDefinition[]): ShiftDefinition | undefined {
  return shifts.find((s) => s.isNight) ?? shifts.find((s) => s.category === 'night');
}

export function getPrimaryDayShift(shifts: ShiftDefinition[]): ShiftDefinition | undefined {
  return shifts.find((s) => s.category === 'day') ?? shifts[0];
}

export function isShiftNight(code: string, shifts: ShiftDefinition[]): boolean {
  const s = shifts.find((sh) => sh.id === code);
  return Boolean(s?.isNight);
}

export function isSpecialOffCode(code: string): boolean {
  return code === 'Nİ' || code === 'Yİ' || code === 'R' || code === 'B';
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

    for (const day of calendarDays) {
      const code = row[day.day]?.code ?? '';
      if (code === 'R') {
        reportDays += 1;
        reportHours += rules.annualLeaveHoursPerDay;
      } else if (code === 'Nİ') {
        restDays += 1;
      } else if (code === 'Yİ') {
        annualLeaveDays += 1;
        // User requirement: annual leave counts as 8 hours worked on that day
        annualLeaveHours += rules.annualLeaveHoursPerDay;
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

  const hoursArr = comparisonPool.map((s) => s.totalHours);
  const minHours = hoursArr.length ? Math.min(...hoursArr) : 0;
  const maxHours = hoursArr.length ? Math.max(...hoursArr) : 0;
  const spreadHours = Math.round((maxHours - minHours) * 10) / 10;
  const averageHours = hoursArr.length
    ? Math.round((hoursArr.reduce((acc, v) => acc + v, 0) / hoursArr.length) * 10) / 10
    : 0;

  const { workDays, mandatoryHours: mandatoryMonthlyHours } =
    computeMonthlyWorkHours(calendarDays);

  for (const s of memberStats) {
    s.diffFromAverage = Math.round((s.totalHours - averageHours) * 10) / 10;
    s.overtimeHours = Math.round((s.totalHours - mandatoryMonthlyHours) * 10) / 10;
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
      isGapCompliant: spreadHours <= rules.maxHourGap,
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

  // ---- Selected-day staff lists, availability-aware weekend balance, history carry ----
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

  const dutyIsNight = rules.shifts.some((s) => s.isNight);
  const shiftIdSet = new Set(rules.shifts.map((s) => s.id));
  /** "Nöbet" = night shift when the team has one, otherwise any working shift */
  const isDutyCode = (code: string): boolean =>
    Boolean(code) &&
    !isSpecialOffCode(code) &&
    (dutyIsNight ? isShiftNight(code, rules.shifts) : shiftIdSet.has(code));
  const isWkDay = (day: CalendarDay): boolean => day.isWeekend || day.isHoliday;
  const weekendDays = calendarDays.filter(isWkDay);
  const isLeaveCode = (c: string): boolean => c === 'Yİ' || c === 'R' || c === 'B';
  const dutyShiftIds = rules.shifts.filter((s) => (dutyIsNight ? s.isNight : true)).map((s) => s.id);

  const availWk: Record<string, number> = {};
  const availWkIgnoringLists: Record<string, number> = {};
  for (const m of activeMembers) {
    let a = 0;
    let b = 0;
    for (const day of weekendDays) {
      if (isLeaveCode(cells[m.id]?.[day.day]?.code ?? '')) continue;
      b += 1;
      if (allowedOn(m.id, day.day)) a += 1;
    }
    availWk[m.id] = a;
    availWkIgnoringLists[m.id] = b;
  }
  const dutyEligible = (m: TeamMember): boolean => (dutyIsNight ? !m.exemptFromNight : true);
  const wkSlots = weekendDays.reduce(
    (acc, day) => acc + dutyShiftIds.reduce((a, id) => a + (day.requiredCounts[id] ?? 0), 0),
    0
  );
  const carryIn = history?.weekendCarry ?? {};
  const clampCarry = (v: number) => Math.max(-2, Math.min(2, v));
  const wkEligible = activeMembers.filter((m) => dutyEligible(m) && availWk[m.id] > 0);
  const sumAvail = wkEligible.reduce((acc, m) => acc + availWk[m.id], 0);
  const wkTarget: Record<string, number> = {};
  for (const m of wkEligible) {
    wkTarget[m.id] = (sumAvail > 0 ? (wkSlots * availWk[m.id]) / sumAvail : 0) + clampCarry(carryIn[m.id] ?? 0);
  }
  const countWkDuties = (mid: string): number =>
    weekendDays.reduce((acc, day) => acc + (isDutyCode(cells[mid]?.[day.day]?.code ?? '') ? 1 : 0), 0);
  /** maxAbs = largest |duties - availability-fair share| (the "fark" kept within 1) */
  const wkDev = (): { maxAbs: number; zeros: number } => {
    if (wkEligible.length < 2) return { maxAbs: 0, zeros: 0 };
    const devs = wkEligible.map((m) => Math.abs(countWkDuties(m.id) - wkTarget[m.id]));
    const zeros = wkEligible.filter((m) => countWkDuties(m.id) === 0).length;
    return { maxAbs: Math.max(...devs), zeros };
  };
  /** Rebalancing moves must not push anyone beyond ±1 of their share nor create new zero-weekend members */
  const wkGuard = (before: { maxAbs: number; zeros: number }): boolean => {
    if (!rules.balanceWeekends || wkSlots === 0 || wkEligible.length < 2) return true;
    const after = wkDev();
    return after.zeros <= before.zeros && after.maxAbs <= Math.max(before.maxAbs, 1) + 1e-9;
  };
  const weekendScore = (mid: string, day: CalendarDay): number => {
    if (!rules.balanceWeekends || !isWkDay(day)) return 0;
    const cnt = countWkDuties(mid);
    const target = wkTarget[mid] ?? 0;
    // Strong priority: nobody available should end the month with zero weekend duties
    const zeroBonus = cnt === 0 && (availWk[mid] ?? 0) > 0 ? -400 : 0;
    return (cnt - target) * 85 + zeroBonus;
  };
  const specialDayNums = new Set(
    calendarDays.filter((d) => d.isHoliday || isTrackedSpecialDate(d.dateStr)).map((d) => d.day)
  );
  const specialHist = history?.specialCounts ?? {};
  const countSpecialThisMonth = (mid: string): number => {
    let c = 0;
    for (const d of specialDayNums) {
      const code = cells[mid]?.[d]?.code ?? '';
      if (code && !isSpecialOffCode(code)) c += 1;
    }
    return c;
  };
  /** Members who worked fewer special days (history + this month) are preferred on special days */
  const specialScore = (mid: string, day: CalendarDay): number =>
    specialDayNums.has(day.day) ? ((specialHist[mid] ?? 0) + countSpecialThisMonth(mid)) * 40 : 0;

  // Helper hours (exact: Yİ = annualLeaveHoursPerDay (8s), B = 0s)
  const getMemberHours = (mid: string): number => {
    let total = 0;
    for (const day of calendarDays) {
      const code = getCode(mid, day.day);
      if (code === 'Yİ' || code === 'R') total += rules.annualLeaveHoursPerDay;
      else if (code && !isSpecialOffCode(code)) {
        total += getShiftHoursById(code, rules.shifts);
      }
    }
    return total;
  };

  // Explicit requested blank off count for soft normalization during assignment
  const getRequestedBlankDays = (mid: string): number => {
    let count = 0;
    for (const day of calendarDays) {
      if (getCode(mid, day.day) === 'B' && cells[mid]?.[day.day]?.source === 'request') {
        count += 1;
      }
    }
    return count;
  };

  // For choosing WHO gets the next shift: keep people with blank-off requests from being penalized
  // with extra double shifts; use raw totalHours when no blank requests exist.
  const getNormalizedHours = (mid: string): number =>
    getMemberHours(mid) + getRequestedBlankDays(mid) * 8;

  // Count approved/locked annual leave days (Yİ) per member so overtime within maxHourGap lands on them
  const annualLeaveDaysMap: Record<string, number> = {};
  for (const m of activeMembers) {
    let cnt = 0;
    for (const day of calendarDays) {
      if (getCode(m.id, day.day) === 'Yİ') cnt += 1;
    }
    annualLeaveDaysMap[m.id] = cnt;
  }
  const maxAnnualLeaveDays = Math.max(
    0,
    ...activeMembers.map((m) => annualLeaveDaysMap[m.id] ?? 0)
  );
  const getLeaveOvertimeBias = (mid: string): number => {
    if (maxAnnualLeaveDays <= 0) return 0;
    const lv = annualLeaveDaysMap[mid] ?? 0;
    if (lv <= 0) return 0;
    return (lv / maxAnnualLeaveDays) * Math.min(rules.maxHourGap, 12);
  };

  const getMemberShiftCounts = (mid: string) => {
    let nights = 0;
    let wkNights = 0;
    let friNights = 0;
    let nonNights = 0;
    for (const day of calendarDays) {
      const code = getCode(mid, day.day);
      if (!code || isSpecialOffCode(code)) continue;
      if (isShiftNight(code, rules.shifts)) {
        nights += 1;
        if (day.isWeekend || day.isHoliday) wkNights += 1;
        if (day.isFriday) friNights += 1;
      } else {
        nonNights += 1;
      }
    }
    return { nights, wkNights, friNights, nonNights };
  };

  // 0, blank or invalid = no limit ("Sınırsız")
  const maxAlternateChain =
    Number.isFinite(rules.maxConsecutiveAlternateNights) && rules.maxConsecutiveAlternateNights >= 1
      ? Math.floor(rules.maxConsecutiveAlternateNights)
      : Infinity;

  /** Counts length of every-other-day (distance 2) night shift chain if a night shift is placed on day d */
  const getAlternateNightChainLength = (mid: string, d: number): number => {
    let count = 1;
    let cursor = d - 2;
    while (cursor >= 1 && isShiftNight(getCode(mid, cursor), rules.shifts)) {
      count += 1;
      cursor -= 2;
    }
    cursor = d + 2;
    while (cursor <= totalDays && isShiftNight(getCode(mid, cursor), rules.shifts)) {
      count += 1;
      cursor += 2;
    }
    return count;
  };

  const violatesNightSpacing = (mid: string, d: number): boolean => {
    return getAlternateNightChainLength(mid, d) > maxAlternateChain;
  };

  const canPlaceNight = (mid: string, d: number, ignoreMinGap = false): boolean => {
    const member = activeMembers.find((m) => m.id === mid);
    if (!member || member.exemptFromNight) return false;
    if (!allowedOn(mid, d)) return false;
    if (getCode(mid, d) !== '' || isLocked(mid, d)) return false;
    // Strict post-call rest: NEVER place night right after or right before another night, or before a locked shift
    if (isShiftNight(getCode(mid, d - 1), rules.shifts)) return false;
    if (isShiftNight(getCode(mid, d + 1), rules.shifts)) return false;
    const nextCode = getCode(mid, d + 1);
    if (nextCode !== '' && !isSpecialOffCode(nextCode) && isLocked(mid, d + 1)) return false;

    if (!ignoreMinGap && violatesNightSpacing(mid, d)) {
      return false;
    }
    return true;
  };

  const placeNight = (mid: string, d: number, shiftId: string) => {
    cells[mid][d] = { code: shiftId, locked: false, source: 'auto' };
    if (d + 1 <= totalDays && getCode(mid, d + 1) === '' && !isLocked(mid, d + 1)) {
      cells[mid][d + 1] = { code: 'Nİ', locked: false, source: 'post_call' };
    }
  };

  const removeNight = (mid: string, d: number) => {
    cells[mid][d] = { code: '', locked: false };
    if (d + 1 <= totalDays && cells[mid]?.[d + 1]?.source === 'post_call') {
      cells[mid][d + 1] = { code: '', locked: false };
    }
  };

  const canPlaceNonNight = (mid: string, d: number): boolean => {
    if (!allowedOn(mid, d)) return false;
    if (getCode(mid, d) !== '' || isLocked(mid, d)) return false;
    // Strict rule: nobody works the day after a night shift
    if (isShiftNight(getCode(mid, d - 1), rules.shifts)) return false;
    return true;
  };

  /** True if day counts as a schedulable off day (empty or post-call rest Nİ — NOT intentional Yİ/B leave) */
  const isCountedOffDay = (mid: string, d: number): boolean => {
    if (d < 1 || d > totalDays) return false;
    const c = getCode(mid, d);
    return c === '' || c === 'Nİ';
  };

  /** Returns length of consecutive off streak (including Nİ) passing through day d if day d remains off */
  const getOffStreakLength = (mid: string, d: number): number => {
    if (!isCountedOffDay(mid, d)) return 0;
    let count = 1;
    let cursor = d - 1;
    while (cursor >= 1 && isCountedOffDay(mid, cursor)) {
      count += 1;
      cursor -= 1;
    }
    cursor = d + 1;
    while (cursor <= totalDays && isCountedOffDay(mid, cursor)) {
      count += 1;
      cursor += 1;
    }
    return count;
  };

  const getMaxOffStreakForMember = (mid: string): number => {
    let best = 0;
    let cur = 0;
    for (let d = 1; d <= totalDays; d++) {
      if (isCountedOffDay(mid, d)) {
        cur += 1;
        if (cur > best) best = cur;
      } else {
        cur = 0;
      }
    }
    return best;
  };

  const maxOffLimit = rules.maxConsecutiveDaysOff > 0 ? rules.maxConsecutiveDaysOff : 0;

  const memberIdx: Record<string, number> = {};
  activeMembers.forEach((m, i) => {
    memberIdx[m.id] = i;
  });

  // Phase 2: Assign all night shifts first (weekends/holidays -> Fridays -> weekdays)
  const nightShifts = rules.shifts.filter((s) => s.isNight);
  const nonNightShifts = rules.shifts.filter((s) => !s.isNight);

  const orderedDays = [...calendarDays].sort((a, b) => {
    const ra = a.isWeekend || a.isHoliday ? 0 : a.isFriday ? 1 : 2;
    const rb = b.isWeekend || b.isHoliday ? 0 : b.isFriday ? 1 : 2;
    if (ra !== rb) return ra - rb;
    return a.day - b.day;
  });

  for (const shift of nightShifts) {
    for (const day of orderedDays) {
      const target = day.requiredCounts[shift.id] ?? 0;
      if (target <= 0) continue;

      let current = activeMembers.filter((m) => getCode(m.id, day.day) === shift.id).length;
      const isWk = day.isWeekend || day.isHoliday;

      while (current < target) {
        let candidates = activeMembers.filter((m) => canPlaceNight(m.id, day.day, false));
        if (candidates.length === 0) {
          warnings.push(
            `${dayOfMonth(day)} (${day.weekdayShort}) ${shift.name} nöbeti için ${target - current} kişi (günaşırı/dinlenme/izin kuralı nedeniyle) yerleştirilemedi.`
          );
          break;
        }

        candidates.sort((a, b) => {
          const sa = getMemberShiftCounts(a.id);
          const sb = getMemberShiftCounts(b.id);
          const ha = getNormalizedHours(a.id) - getLeaveOvertimeBias(a.id);
          const hb = getNormalizedHours(b.id) - getLeaveOvertimeBias(b.id);

          const friWeight = day.isFriday && !isWk && rules.balanceFridays ? 30 : 0;

          const scoreA =
            ha * 1.4 +
            weekendScore(a.id, day) +
            specialScore(a.id, day) +
            sa.friNights * friWeight +
            sa.nights * 10 +
            ((memberIdx[a.id] + day.day) % activeMembers.length) * 0.01;
          const scoreB =
            hb * 1.4 +
            weekendScore(b.id, day) +
            specialScore(b.id, day) +
            sb.friNights * friWeight +
            sb.nights * 10 +
            ((memberIdx[b.id] + day.day) % activeMembers.length) * 0.01;

          return scoreA - scoreB;
        });

        placeNight(candidates[0].id, day.day, shift.id);
        current += 1;
      }
    }
  }

  // Phase 3: Assign non-night shifts (Gündüz, Aracı, custom)
  for (const shift of nonNightShifts) {
    for (const day of calendarDays) {
      const target = day.requiredCounts[shift.id] ?? 0;
      if (target <= 0) continue;

      let current = activeMembers.filter((m) => getCode(m.id, day.day) === shift.id).length;
      while (current < target) {
        const candidates = activeMembers.filter((m) => canPlaceNonNight(m.id, day.day));
        if (candidates.length === 0) {
          warnings.push(
            `${dayOfMonth(day)} (${day.weekdayShort}) ${shift.name} vardiyası için ${target - current} kişi boş kaldı.`
          );
          break;
        }

        candidates.sort((a, b) => {
          const ha = getNormalizedHours(a.id) - getLeaveOvertimeBias(a.id);
          const hb = getNormalizedHours(b.id) - getLeaveOvertimeBias(b.id);
          const sa = getMemberShiftCounts(a.id);
          const sb = getMemberShiftCounts(b.id);

          const exemptBonusA = a.exemptFromNight ? -4 : 0;
          const exemptBonusB = b.exemptFromNight ? -4 : 0;

          // Strong bonus if assigning day shift breaks a consecutive-off streak exceeding maxConsecutiveDaysOff (including Nİ)
          const streakA = maxOffLimit > 0 ? getOffStreakLength(a.id, day.day) : 0;
          const streakB = maxOffLimit > 0 ? getOffStreakLength(b.id, day.day) : 0;
          const offPenaltyBreakA = maxOffLimit > 0 && streakA > maxOffLimit ? -(streakA - maxOffLimit) * 45 : 0;
          const offPenaltyBreakB = maxOffLimit > 0 && streakB > maxOffLimit ? -(streakB - maxOffLimit) * 45 : 0;

          const balA = dutyIsNight ? specialScore(a.id, day) : weekendScore(a.id, day) + specialScore(a.id, day);
          const balB = dutyIsNight ? specialScore(b.id, day) : weekendScore(b.id, day) + specialScore(b.id, day);

          const scoreA =
            ha * 2.0 +
            sa.nonNights * 2.5 +
            balA +
            exemptBonusA +
            offPenaltyBreakA +
            ((memberIdx[a.id] + day.day) % activeMembers.length) * 0.01;
          const scoreB =
            hb * 2.0 +
            sb.nonNights * 2.5 +
            balB +
            exemptBonusB +
            offPenaltyBreakB +
            ((memberIdx[b.id] + day.day) % activeMembers.length) * 0.01;

          return scoreA - scoreB;
        });

        cells[candidates[0].id][day.day] = { code: shift.id, locked: false, source: 'auto' };
        current += 1;
      }
    }
  }

  // Phase 4: Local-search rebalancing to strictly minimize hour spread (target <= maxHourGap)
  const getVariance = () => {
    const hours = activeMembers.map((m) => getNormalizedHours(m.id));
    const min = Math.min(...hours);
    const max = Math.max(...hours);
    const mean = hours.reduce((a, b) => a + b, 0) / hours.length;
    const sumSq = hours.reduce((a, h) => a + (h - mean) * (h - mean), 0);
    return { spread: max - min, sumSq };
  };

  for (let iter = 0; iter < 300; iter++) {
    const sorted = [...activeMembers].sort(
      (a, b) => getNormalizedHours(b.id) - getNormalizedHours(a.id)
    );
    const before = getVariance();
    const wkBefore = wkDev();
    // Stop early when already within the manager-configured maxHourGap
    const stopSpread =
      maxAnnualLeaveDays > 0 ? rules.maxHourGap : Math.min(4, rules.maxHourGap);
    if (before.spread <= stopSpread) break;

    let improved = false;

    const tryPair = (hiId: string, loId: string): boolean => {
      const diff = getNormalizedHours(hiId) - getNormalizedHours(loId);
      if (diff <= 0) return false;

      // 4A. Move an unlocked non-night shift from hi -> lo
      for (const day of calendarDays) {
        const c = getCode(hiId, day.day);
        if (!c || isSpecialOffCode(c) || isShiftNight(c, rules.shifts) || isLocked(hiId, day.day)) continue;
        if (!canPlaceNonNight(loId, day.day)) continue;

        const prevHiMaxOff = getMaxOffStreakForMember(hiId);
        cells[hiId][day.day] = { code: '', locked: false };
        cells[loId][day.day] = { code: c, locked: false, source: 'auto' };
        const after = getVariance();
        const violatesOff =
          maxOffLimit > 0 && getMaxOffStreakForMember(hiId) > Math.max(maxOffLimit, prevHiMaxOff);
        if (!violatesOff && after.sumSq < before.sumSq - 0.5 && after.spread <= before.spread && wkGuard(wkBefore)) {
          return true;
        }
        cells[hiId][day.day] = { code: c, locked: false, source: 'auto' };
        cells[loId][day.day] = { code: '', locked: false };
      }

      // 4B. Swap an unlocked night shift (higher hours) on hi with an unlocked non-night shift (lower hours) on lo
      for (const dayN of calendarDays) {
        const cn = getCode(hiId, dayN.day);
        if (!cn || !isShiftNight(cn, rules.shifts) || isLocked(hiId, dayN.day)) continue;
        const hNight = getShiftHoursById(cn, rules.shifts);

        removeNight(hiId, dayN.day);
        if (canPlaceNight(loId, dayN.day, false)) {
          for (const dayM of calendarDays) {
            if (dayM.day === dayN.day) continue;
            const cm = getCode(loId, dayM.day);
            if (!cm || isSpecialOffCode(cm) || isShiftNight(cm, rules.shifts) || isLocked(loId, dayM.day)) continue;
            if (getShiftHoursById(cm, rules.shifts) >= hNight) continue;
            if (!canPlaceNonNight(hiId, dayM.day)) continue;

            placeNight(loId, dayN.day, cn);
            cells[loId][dayM.day] = { code: '', locked: false };
            cells[hiId][dayM.day] = { code: cm, locked: false, source: 'auto' };

            const after = getVariance();
            if (after.sumSq < before.sumSq - 0.5 && after.spread <= before.spread && wkGuard(wkBefore)) {
              return true;
            }

            cells[hiId][dayM.day] = { code: '', locked: false };
            cells[loId][dayM.day] = { code: cm, locked: false, source: 'auto' };
            removeNight(loId, dayN.day);
          }
        }
        placeNight(hiId, dayN.day, cn);
      }

      // 4C. Move an unlocked night shift directly from hi -> lo
      for (const dayN of calendarDays) {
        const cn = getCode(hiId, dayN.day);
        if (!cn || !isShiftNight(cn, rules.shifts) || isLocked(hiId, dayN.day)) continue;
        removeNight(hiId, dayN.day);
        if (canPlaceNight(loId, dayN.day, false)) {
          placeNight(loId, dayN.day, cn);
          const after = getVariance();
          if (after.sumSq < before.sumSq - 0.5 && after.spread <= before.spread && wkGuard(wkBefore)) {
            return true;
          }
          removeNight(loId, dayN.day);
        }
        placeNight(hiId, dayN.day, cn);
      }

      return false;
    };

    const searchSpan = before.spread > rules.maxHourGap ? Math.min(6, sorted.length) : Math.min(3, sorted.length);
    for (let i = 0; i < searchSpan && !improved; i++) {
      for (let j = sorted.length - 1; j >= Math.max(0, sorted.length - searchSpan) && !improved; j--) {
        if (sorted[i].id === sorted[j].id) continue;
        if (tryPair(sorted[i].id, sorted[j].id)) improved = true;
      }
    }

    if (!improved) break;
  }

  // Phase 4.2: Annual leave overtime priority — within maxHourGap (default 16h),
  // ensure extra hours land primarily on the member(s) with the most annual leave days.
  if (maxAnnualLeaveDays > 0 && rules.maxHourGap > 0) {
    const getRawSpreadForPool = (extraIds: string[] = []): number => {
      const ids = new Set<string>();
      for (const m of activeMembers) {
        if (getRequestedBlankDays(m.id) === 0) ids.add(m.id);
      }
      for (const id of extraIds) ids.add(id);
      const pool = ids.size >= 2 ? Array.from(ids) : activeMembers.map((m) => m.id);
      const hrs = pool.map((id) => getMemberHours(id));
      return hrs.length ? Math.max(...hrs) - Math.min(...hrs) : 0;
    };

    const getComparisonSpreadOnly = (): number => {
      const full = activeMembers.filter((m) => {
        for (const d of calendarDays) {
          if (getCode(m.id, d.day) === 'B') return false;
        }
        return true;
      });
      const pool = full.length >= 2 ? full : activeMembers;
      const hrs = pool.map((m) => getMemberHours(m.id));
      return hrs.length ? Math.max(...hrs) - Math.min(...hrs) : 0;
    };

    const receivers = [...activeMembers]
      .filter((m) => (annualLeaveDaysMap[m.id] ?? 0) > 0 && getRequestedBlankDays(m.id) === 0)
      .sort((a, b) => (annualLeaveDaysMap[b.id] ?? 0) - (annualLeaveDaysMap[a.id] ?? 0));

    for (let iter = 0; iter < 80; iter++) {
      let moved = false;

      for (const receiver of receivers) {
        const recLeave = annualLeaveDaysMap[receiver.id] ?? 0;
        const recHours = getMemberHours(receiver.id);

        // Donors: members with strictly fewer annual leave days, ordered highest hours first
        const donors = [...activeMembers]
          .filter(
            (d) =>
              d.id !== receiver.id &&
              (annualLeaveDaysMap[d.id] ?? 0) < recLeave &&
              getRequestedBlankDays(d.id) === 0
          )
          .sort((a, b) => getMemberHours(b.id) - getMemberHours(a.id));

        // Only move more hours onto receiver if someone with fewer leave days has >= receiver's hours
        // OR if receiver still has room to sit at the top of the allowed maxHourGap band.
        for (const donor of donors) {
          const donHours = getMemberHours(donor.id);
          // Skip if donor is already strictly lower than receiver AND receiver is already the highest
          const maxOtherHours = Math.max(
            ...donors.map((d) => getMemberHours(d.id)),
            recHours
          );
          if (donHours < recHours && recHours >= maxOtherHours) continue;

          const wkBefore42 = wkDev();
          const beforePoolSpread = getRawSpreadForPool([receiver.id, donor.id]);
          const beforeCompSpread = getComparisonSpreadOnly();
          const maxAllowedPoolSpread = Math.max(rules.maxHourGap, beforePoolSpread);
          const maxAllowedCompSpread = Math.max(rules.maxHourGap, beforeCompSpread);

          // Try 1: Move unlocked non-night shift donor -> receiver
          for (const day of calendarDays) {
            const c = getCode(donor.id, day.day);
            if (!c || isSpecialOffCode(c) || isShiftNight(c, rules.shifts) || isLocked(donor.id, day.day)) {
              continue;
            }
            if (!canPlaceNonNight(receiver.id, day.day)) continue;
            const prevDonMaxOff = getMaxOffStreakForMember(donor.id);

            cells[donor.id][day.day] = { code: '', locked: false };
            cells[receiver.id][day.day] = { code: c, locked: false, source: 'auto' };

            const afterPoolSpread = getRawSpreadForPool([receiver.id, donor.id]);
            const afterCompSpread = getComparisonSpreadOnly();
            const violatesOff =
              maxOffLimit > 0 &&
              getMaxOffStreakForMember(donor.id) > Math.max(maxOffLimit, prevDonMaxOff);

            if (
              !violatesOff &&
              afterPoolSpread <= maxAllowedPoolSpread &&
              afterCompSpread <= maxAllowedCompSpread &&
              getMemberHours(receiver.id) > recHours &&
              wkGuard(wkBefore42)
            ) {
              moved = true;
              break;
            }

            cells[donor.id][day.day] = { code: c, locked: false, source: 'auto' };
            cells[receiver.id][day.day] = { code: '', locked: false };
          }
          if (moved) break;

          // Try 2: Swap a night shift (higher hours) on donor with a shorter non-night shift on receiver
          for (const dayN of calendarDays) {
            const cn = getCode(donor.id, dayN.day);
            if (!cn || !isShiftNight(cn, rules.shifts) || isLocked(donor.id, dayN.day)) continue;
            const hNight = getShiftHoursById(cn, rules.shifts);

            removeNight(donor.id, dayN.day);
            if (canPlaceNight(receiver.id, dayN.day, false)) {
              for (const dayM of calendarDays) {
                if (dayM.day === dayN.day) continue;
                const cm = getCode(receiver.id, dayM.day);
                if (!cm || isSpecialOffCode(cm) || isShiftNight(cm, rules.shifts) || isLocked(receiver.id, dayM.day)) {
                  continue;
                }
                if (getShiftHoursById(cm, rules.shifts) >= hNight) continue;
                if (!canPlaceNonNight(donor.id, dayM.day)) continue;

                placeNight(receiver.id, dayN.day, cn);
                cells[receiver.id][dayM.day] = { code: '', locked: false };
                cells[donor.id][dayM.day] = { code: cm, locked: false, source: 'auto' };

                const afterPoolSpread = getRawSpreadForPool([receiver.id, donor.id]);
                const afterCompSpread = getComparisonSpreadOnly();

                if (
                  afterPoolSpread <= maxAllowedPoolSpread &&
                  afterCompSpread <= maxAllowedCompSpread &&
                  getMemberHours(receiver.id) > recHours &&
                  wkGuard(wkBefore42)
                ) {
                  moved = true;
                  break;
                }

                cells[donor.id][dayM.day] = { code: '', locked: false };
                cells[receiver.id][dayM.day] = { code: cm, locked: false, source: 'auto' };
                removeNight(receiver.id, dayN.day);
              }
            }
            if (moved) break;
            placeNight(donor.id, dayN.day, cn);
          }
          if (moved) break;
        }
        if (moved) break;
      }

      if (!moved) break;
    }
  }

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

    // Seed counts with any manually locked area assignments
    for (const day of calendarDays) {
      for (const m of activeMembers) {
        const cell = cells[m.id]?.[day.day];
        if (!cell || !cell.code || isSpecialOffCode(cell.code)) continue;
        if (cell.locked && cell.areaId && validAreaIds.has(cell.areaId)) {
          areaCounts[m.id][cell.areaId] = (areaCounts[m.id][cell.areaId] ?? 0) + 1;
        }
      }
    }

    // Distribute unassigned working cells day by day, shift by shift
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

        // Assign deterministically with slight fairness spread
        for (const mid of unassigned) {
          let bestArea = workAreas[0].id;
          let bestScore = Infinity;

          for (const area of workAreas) {
            const onShiftCount = usedOnShift[area.id] ?? 0;
            const monthCount = areaCounts[mid][area.id] ?? 0;
            const repeatPenalty = lastArea[mid] === area.id ? 10 : 0;
            const score = onShiftCount * 10000 + monthCount * 100 + repeatPenalty;
            if (score < bestScore) {
              bestScore = score;
              bestArea = area.id;
            }
          }

          cells[mid][day.day] = {
            ...cells[mid][day.day],
            areaId: bestArea,
          };
          usedOnShift[bestArea] = (usedOnShift[bestArea] ?? 0) + 1;
          areaCounts[mid][bestArea] = (areaCounts[mid][bestArea] ?? 0) + 1;
          lastArea[mid] = bestArea;
        }
      }
    }
  }

  const finalStats = computeScheduleStats(
    members,
    calendarDays,
    { cells, overrides: existingSchedule.overrides },
    rules
  );

  if (finalStats.summary.spreadHours > rules.maxHourGap) {
    warnings.push(
      `Saat farkı ${finalStats.summary.spreadHours}s oldu (hedef: en fazla ${rules.maxHourGap}s). İzin boşlukları, kilitli hücreler veya personel sayısını gözden geçirebilirsiniz.`
    );
  }

  if (maxOffLimit > 0) {
    const offViolators = activeMembers.filter(
      (m) => getMaxOffStreakForMember(m.id) > maxOffLimit
    );
    if (offViolators.length > 0) {
      warnings.push(
        `${offViolators.length} çalışan (nöbet çıkışı Nİ dahil) üst üste ${maxOffLimit} günden fazla boş kaldı (mevcut kadro/vardiya kapasitesi nedeniyle).`
      );
    }
  }

  // ---- Weekend balance report, zero-weekend reasons, selected-day list conflicts ----
  const nameOf = (mid: string) => activeMembers.find((m) => m.id === mid)?.name ?? members.find((m) => m.id === mid)?.name ?? mid;
  const finalDev = wkDev();
  const withinOne = !rules.balanceWeekends || wkSlots === 0 || wkEligible.length < 2 || finalDev.maxAbs <= 1 + 1e-9;
  const rows: WeekendBalanceRow[] = activeMembers
    .filter((m) => dutyEligible(m))
    .map((m) => ({
      memberId: m.id,
      name: m.name,
      available: availWk[m.id] ?? 0,
      duties: countWkDuties(m.id),
      expected: Math.round((wkTarget[m.id] ?? 0) * 10) / 10,
      carryIn: Math.round((carryIn[m.id] ?? 0) * 10) / 10,
    }));

  if (!withinOne) {
    warnings.push(
      `Hafta sonu nöbet dengesi müsaitliğe göre ±1 içinde tutulamadı (en büyük sapma ${finalDev.maxAbs.toFixed(1)}). Kalan açık sonraki ayların denge puanına devredildi.`
    );
  }

  const zeroNotes: string[] = [];
  if (wkSlots > 0) {
    for (const m of activeMembers.filter((x) => dutyEligible(x))) {
      if (countWkDuties(m.id) > 0) continue;
      if ((availWkIgnoringLists[m.id] ?? 0) === 0) {
        zeroNotes.push(`${m.name}: bu ay tüm hafta sonu/tatil günlerinde izinli, raporlu veya boşlukta olduğu için hafta sonu nöbeti yazılmadı.`);
      } else if ((availWk[m.id] ?? 0) === 0) {
        zeroNotes.push(`${m.name}: müsait olduğu hafta sonu günlerinin hepsinde seçili gün listesinde yer almadığı için hafta sonu nöbeti yazılamadı.`);
      } else {
        zeroNotes.push(`${m.name}: müsait olduğu hafta sonlarında dinlenme/günaşırı kuralları ve kadro dağılımı nedeniyle hafta sonu nöbeti yazılamadı.`);
      }
    }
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

  // Locked cells and approved requests may still exceed the günaşırı limit: report, don't block.
  if (Number.isFinite(maxAlternateChain)) {
    for (const m of activeMembers) {
      let run = 0;
      let lastNight = -10;
      let reported = false;
      for (let d = 1; d <= totalDays && !reported; d++) {
        if (!isShiftNight(getCode(m.id, d), rules.shifts)) continue;
        run = d - lastNight === 2 ? run + 1 : 1;
        lastNight = d;
        if (run > maxAlternateChain) {
          warnings.push(
            `${m.name}: ${dayOfMonth(calendarDays[d - 1])} ${calendarDays[d - 1].weekdayShort} itibarıyla arka arkaya ${run} günaşırı nöbet var (sınır ${maxAlternateChain}); onaylı talep ya da kilitli hücre nedeniyle tutturulamadı.`
          );
          reported = true;
        }
      }
    }
  }

  return {
    cells,
    warnings: Array.from(new Set(warnings)),
    spreadHours: finalStats.summary.spreadHours,
    balanceReport: {
      generatedAt: new Date().toISOString(),
      withinOne,
      spread: Math.round(finalDev.maxAbs * 10) / 10,
      rows,
      zeroNotes,
      assignmentNotes,
    },
  };
}

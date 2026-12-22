/**
 * "Hızlı Liste Oluştur": account-free, team-free schedule generator.
 * Runs entirely in the browser; nothing is written to the database unless the
 * manager explicitly presses "Bu listeyi ekibe aktar".
 *
 * Flow: settings (names, dates, shift hours) → blank matrix → manual cells
 * (izin, rapor, notes, fixed shifts) → "Çizelgeyi Oluştur" fills the rest.
 */
import type { MonthSchedule, Team, TeamMember } from '../types';
import {
  addDaysToDateStr,
  getCalendarBounds,
  getWeekdayIndexFromDateStr,
  listSpecialDays,
  WEEKDAY_SHORT_TR,
} from './calendar';
import { calcHoursBetween } from './shifts';
import { isWeekly, type SchedulePeriod } from './periods';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** G gündüz · N gece · A ara · Nİ gece sonrası dinlenme · Yİ izin · R rapor · B çalışmasın · NOT serbest not */
export type QuickCode = '' | 'G' | 'N' | 'A' | 'Nİ' | 'Yİ' | 'R' | 'B' | 'NOT';

export interface QuickCell {
  code: QuickCode;
  /** Text for NOT cells */
  note?: string;
  /** Entered by hand: kept as-is when the list is (re)generated */
  manual?: boolean;
}

export interface QuickSettings {
  names: string[];
  startDate: string;
  endDate: string;
  dayStart: string;
  dayEnd: string;
  nightStart: string;
  nightEnd: string;
  hasMid: boolean;
  midStart: string;
  midEnd: string;
  /** "Vardiya programınız kaç günlük olacak?" — weekly lists run Monday → Sunday */
  period?: SchedulePeriod;
  /**
   * People who worked the night shift on the day before startDate (end of the
   * previous list). They are kept free (nöbet izni) on the first day.
   */
  prevNight?: string[];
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
  day: number;
  night: number;
  mid: number;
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
  hours: { G: number; N: number; A: number };
  summary: QuickSummaryRow[];
  weekendWithinOne: boolean;
  warnings: string[];
  createdAt: string;
}

export const QUICK_LIST_MAX_DAYS = 93;
export const QUICK_LIST_MAX_PEOPLE = 60;
export const QUICK_LIST_PENDING_KEY = 'ov_quick_list_pending_v2';
export const QUICK_LIST_DRAFT_KEY = 'ov_quick_list_draft_v1';
export const QUICK_DAILY_HOURS = 8;
/** Last-day night workers of lists made on this device, for the next period's day-1 rest. */
export const QUICK_LIST_HISTORY_KEY = 'ov_quick_list_history_v1';

interface QuickHistoryEntry {
  endDate: string;
  night: string[];
}

function readHistory(): QuickHistoryEntry[] {
  try {
    const raw = localStorage.getItem(QUICK_LIST_HISTORY_KEY);
    const list = raw ? (JSON.parse(raw) as QuickHistoryEntry[]) : [];
    return Array.isArray(list) ? list.filter((e) => e && typeof e.endDate === 'string' && Array.isArray(e.night)) : [];
  } catch {
    return [];
  }
}

/** Names on the night shift on the list's last day. */
export function lastDayNightNames(r: QuickListResult): string[] {
  const last = r.dates.length - 1;
  if (last < 0) return [];
  return r.settings.names.filter((_, p) => r.cells[p]?.[last]?.code === 'N');
}

/** Remembers who ended the list on a night shift (latest list per end date wins). */
export function rememberQuickList(r: QuickListResult): void {
  const endDate = r.dates[r.dates.length - 1];
  if (!endDate) return;
  const list = readHistory().filter((e) => e.endDate !== endDate);
  list.push({ endDate, night: lastDayNightNames(r) });
  list.sort((a, b) => a.endDate.localeCompare(b.endDate));
  try {
    localStorage.setItem(QUICK_LIST_HISTORY_KEY, JSON.stringify(list.slice(-24)));
  } catch {
    // storage full or disabled
  }
}

/** Night workers of a previous list that ended the day before `startDate`, if one is known. */
export function nightBeforeFromHistory(startDate: string): string[] | null {
  const prev = addDaysToDateStr(startDate, -1);
  const hit = readHistory().find((e) => e.endDate === prev);
  return hit ? hit.night : null;
}

export const QUICK_CODE_LABEL: Record<QuickCode, string> = {
  '': '',
  G: 'Gündüz',
  N: 'Gece',
  A: 'Ara',
  'Nİ': 'Gece sonrası dinlenme',
  'Yİ': 'İzin',
  R: 'Rapor',
  B: 'Boş (çalışmasın)',
  NOT: 'Not',
};

export const QUICK_CODE_SHORT: Record<QuickCode, string> = {
  '': '',
  G: 'G',
  N: 'N',
  A: 'A',
  'Nİ': 'Nİ',
  'Yİ': 'İzin',
  R: 'Rapor',
  B: 'Boş',
  NOT: 'Not',
};

export const QUICK_CODE_COLOR: Record<QuickCode, { bg: string; fg: string }> = {
  '': { bg: '#ffffff', fg: '#94a3b8' },
  G: { bg: '#e0f2fe', fg: '#0c4a6e' },
  N: { bg: '#ede9fe', fg: '#4c1d95' },
  A: { bg: '#dcfce7', fg: '#14532d' },
  'Nİ': { bg: '#f1f5f9', fg: '#64748b' },
  'Yİ': { bg: '#fef3c7', fg: '#78350f' },
  R: { bg: '#ffedd5', fg: '#9a3412' },
  B: { bg: '#ffe4e6', fg: '#9f1239' },
  NOT: { bg: '#fae8ff', fg: '#701a75' },
};

const WORK: QuickCode[] = ['G', 'N', 'A'];
/** Days the person is excused: they do not owe hours and cannot be scheduled */
const EXCUSED: QuickCode[] = ['Yİ', 'R', 'NOT'];

export const isWorkCode = (c: QuickCode) => WORK.includes(c);

/* ------------------------------------------------------------------ */
/* Input helpers                                                       */
/* ------------------------------------------------------------------ */

const lower = (s: string) => s.toLocaleLowerCase('tr-TR');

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
  const times: [string, string][] = [
    [s.dayStart, 'Gündüz başlangıç'],
    [s.dayEnd, 'Gündüz bitiş'],
    [s.nightStart, 'Gece başlangıç'],
    [s.nightEnd, 'Gece bitiş'],
  ];
  if (s.hasMid) times.push([s.midStart, 'Ara vardiya başlangıç'], [s.midEnd, 'Ara vardiya bitiş']);
  for (const [t, label] of times) if (!TIME_RE.test(t)) return `${label} saatini SS:DD biçiminde girin.`;
  return null;
}

export function shiftHours(s: QuickSettings): { G: number; N: number; A: number } {
  return {
    G: calcHoursBetween(s.dayStart, s.dayEnd),
    N: calcHoursBetween(s.nightStart, s.nightEnd),
    A: s.hasMid ? calcHoursBetween(s.midStart, s.midEnd) : 0,
  };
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

/** Daily headcount, scaled to team size; weekends/holidays run lighter. */
export function dailyNeeds(n: number, day: QuickDayInfo, hasMid: boolean): { G: number; N: number; A: number } {
  const N = Math.max(1, Math.round(n / 5));
  const G = day.weekendLike ? Math.max(1, Math.round(n / 6)) : Math.max(1, Math.round(n / 5));
  const A = hasMid && !day.weekendLike ? Math.max(1, Math.round(n / 8)) : 0;
  return { G, N, A };
}

export function generateQuickList(settings: QuickSettings, manual: QuickManualMap): QuickListResult {
  const names = settings.names;
  const n = names.length;
  const dates = listDates(settings.startDate, settings.endDate);
  const days = dates.map(dayInfo);
  const D = dates.length;
  const hours = shiftHours(settings);
  const hoursOf = (c: QuickCode) => (c === 'G' ? hours.G : c === 'N' ? hours.N : c === 'A' ? hours.A : 0);
  const warnings: string[] = [];

  const cells: QuickCell[][] = buildBlankCells(names, dates, manual).map((row) => row.map((c) => ({ ...c })));
  const isManual = (p: number, d: number) => Boolean(cells[p][d].manual);
  const code = (p: number, d: number): QuickCode => (d >= 0 && d < D ? cells[p][d].code : '');
  const setAuto = (p: number, d: number, c: QuickCode) => {
    cells[p][d] = { code: c };
  };

  // Nöbet izni on day 1 for whoever worked the last night of the previous list.
  const prevNight = new Set((settings.prevNight ?? []).map(lower));
  for (let p = 0; p < n; p++) {
    if (!prevNight.has(lower(names[p])) || D === 0) continue;
    const first = cells[p][0];
    if (!first.manual) setAuto(p, 0, 'Nİ');
    else if (isWorkCode(first.code)) {
      warnings.push(`${names[p]}: önceki dönemin son günü gece çalıştığı için ${fmt(dates[0])} boş kalmalı, ancak elle vardiya yazılmış.`);
    }
  }

  // Rest day after every hand-entered night shift.
  for (let p = 0; p < n; p++) {
    for (let d = 0; d < D; d++) {
      if (code(p, d) !== 'N' || d + 1 >= D) continue;
      const next = cells[p][d + 1];
      if (!next.manual) setAuto(p, d + 1, 'Nİ');
      else if (isWorkCode(next.code)) {
        warnings.push(`${names[p]}: ${fmt(dates[d + 1])} gece sonrası olmasına rağmen elle vardiya yazılmış; gece sonrası gün boş bırakılmalı.`);
      }
    }
  }

  // Hours owed: weekday hours minus excused days (izin, rapor, not).
  const required = names.map((_, p) =>
    days.reduce((acc, day, d) => acc + (EXCUSED.includes(code(p, d)) ? 0 : day.requiredHours), 0)
  );
  const worked = names.map(() => 0);
  const counts = names.map(() => ({ G: 0, N: 0, A: 0 }));
  const wkDuties = names.map(() => 0);
  const addWork = (p: number, d: number, c: QuickCode, sign = 1) => {
    worked[p] += sign * hoursOf(c);
    if (c === 'G' || c === 'N' || c === 'A') counts[p][c] += sign;
    if (days[d].weekendLike) wkDuties[p] += sign;
  };
  for (let p = 0; p < n; p++) for (let d = 0; d < D; d++) if (isWorkCode(code(p, d))) addWork(p, d, code(p, d));

  // Weekend balance target: share of weekend slots by available weekend days.
  const needs = days.map((day) => dailyNeeds(n, day, settings.hasMid));
  const wkAvail = names.map((_, p) =>
    days.reduce((acc, day, d) => acc + (day.weekendLike && !['Yİ', 'R', 'NOT', 'B'].includes(code(p, d)) ? 1 : 0), 0)
  );
  const wkSlots = days.reduce((acc, day, d) => acc + (day.weekendLike ? needs[d].G + needs[d].N + needs[d].A : 0), 0);
  const sumAvail = wkAvail.reduce((a, b) => a + b, 0);
  const wkTarget = wkAvail.map((a) => (sumAvail > 0 ? (wkSlots * a) / sumAvail : 0));

  /** Free for a new shift on day d (and, for nights, the next day can become rest). */
  const canTake = (p: number, d: number, c: QuickCode) => {
    if (code(p, d) !== '') return false;
    if (code(p, d - 1) === 'N') return false;
    if (c === 'N' && d + 1 < D) {
      const next = cells[p][d + 1];
      if (next.manual && isWorkCode(next.code)) return false;
      if (!next.manual && next.code !== '' && next.code !== 'Nİ') return false;
    }
    return true;
  };
  const place = (p: number, d: number, c: QuickCode) => {
    setAuto(p, d, c);
    addWork(p, d, c);
    if (c === 'N' && d + 1 < D && !cells[p][d + 1].manual) setAuto(p, d + 1, 'Nİ');
  };
  const unplace = (p: number, d: number) => {
    const c = code(p, d);
    addWork(p, d, c, -1);
    setAuto(p, d, '');
    if (c === 'N' && d + 1 < D && !cells[p][d + 1].manual && cells[p][d + 1].code === 'Nİ') setAuto(p, d + 1, '');
  };

  const progressOf = (d: number) => (d + 1) / D;
  const score = (p: number, d: number, c: QuickCode) => {
    const day = days[d];
    let s = 0;
    if (day.weekendLike) {
      s += (wkDuties[p] - wkTarget[p]) * 100;
      if (wkDuties[p] === 0 && wkAvail[p] > 0) s -= 400;
    }
    // Stay close to owed hours along the way.
    s += (worked[p] - required[p] * progressOf(d)) * 2;
    if (c === 'N') s += counts[p].N * 25;
    if (c === 'A') s += counts[p].A * 20;
    if (c === 'G') s += counts[p].G * 3;
    return s + ((p + d) % n) * 0.01;
  };

  // 1) Daily coverage, nights first.
  for (let d = 0; d < D; d++) {
    for (const c of ['N', 'G', 'A'] as const) {
      const need = needs[d][c];
      let have = cells.reduce((acc, row) => acc + (row[d].code === c ? 1 : 0), 0);
      while (have < need) {
        const pool = names.map((_, p) => p).filter((p) => canTake(p, d, c));
        if (pool.length === 0) {
          warnings.push(`${fmt(dates[d])}: ${QUICK_CODE_LABEL[c]} için yeterli kişi yok (${have}/${need}).`);
          break;
        }
        pool.sort((a, b) => score(a, d, c) - score(b, d, c));
        place(pool[0], d, c);
        have += 1;
      }
    }
  }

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
          if (!days[d].weekendLike) continue;
          const c = code(dn, d);
          if (!isWorkCode(c) || isManual(dn, d)) continue;
          if (!canTake(rc, d, c)) continue;
          unplace(dn, d);
          if (!canTake(rc, d, c)) {
            place(dn, d, c);
            continue;
          }
          place(rc, d, c);
          moved = true;
          break outer;
        }
      }
    }
    if (!moved) break;
  }

  // 3) Even out overtime: move weekday shifts from the most to the least overworked person.
  const ot = (p: number) => worked[p] - required[p];
  for (let iter = 0; iter < 800; iter++) {
    const order = names.map((_, p) => p).sort((a, b) => ot(b) - ot(a));
    let moved = false;
    outer2: for (const hi of order) {
      for (const lo of [...order].reverse()) {
        if (hi === lo) continue;
        const gap = ot(hi) - ot(lo);
        if (gap <= hours.G + 1e-9) break;
        for (const c of ['N', 'G', 'A'] as const) {
          const h = hoursOf(c);
          // Only moves that shrink the gap.
          if (h <= 0 || h >= gap) continue;
          for (let d = 0; d < D; d++) {
            if (days[d].weekendLike || code(hi, d) !== c || isManual(hi, d)) continue;
            unplace(hi, d);
            if (canTake(lo, d, c)) {
              place(lo, d, c);
              moved = true;
              break outer2;
            }
            place(hi, d, c);
          }
        }
      }
    }
    if (!moved) break;
  }

  // 4) Top up owed hours with weekday day shifts, least-covered days first.
  const coverage = (d: number) => cells.reduce((acc, row) => acc + (isWorkCode(row[d].code) ? 1 : 0), 0);
  for (let round = 0; round < D; round++) {
    let changed = false;
    const order = names.map((_, p) => p).sort((a, b) => worked[a] - required[a] - (worked[b] - required[b]));
    for (const p of order) {
      if (required[p] - worked[p] < hours.G * 0.75) continue;
      const candidates = days
        .map((day, d) => ({ day, d }))
        .filter(({ day, d }) => !day.weekendLike && day.requiredHours > 0 && canTake(p, d, 'G'))
        .sort((a, b) => coverage(a.d) - coverage(b.d) || a.d - b.d);
      if (candidates.length === 0) continue;
      place(p, candidates[0].d, 'G');
      changed = true;
    }
    if (!changed) break;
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
      warnings.push(`${name}: müsait hafta sonu günleri olduğu hâlde hafta sonu nöbeti yazılamadı (gece sonrası dinlenme ve elle girilen hücreler nedeniyle).`);
    }
  });

  const summary: QuickSummaryRow[] = names.map((name, p) => {
    const row = cells[p];
    return {
      name,
      day: counts[p].G,
      night: counts[p].N,
      mid: counts[p].A,
      leaveDays: row.filter((c) => c.code === 'Yİ' || c.code === 'NOT').length,
      reportDays: row.filter((c) => c.code === 'R').length,
      weekendDuties: wkDuties[p],
      weekendAvailable: wkAvail[p],
      weekendTarget: Math.round(wkTarget[p] * 10) / 10,
      workedHours: Math.round(worked[p] * 10) / 10,
      requiredHours: Math.round(required[p] * 10) / 10,
      overtime: Math.round((worked[p] - required[p]) * 10) / 10,
    };
  });

  return {
    settings: { ...settings },
    dates,
    days,
    cells,
    hours,
    summary,
    weekendWithinOne,
    warnings: Array.from(new Set(warnings)).slice(0, 25),
    createdAt: new Date().toISOString(),
  };
}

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
      return c.manual ? { code: '' as QuickCode } : c; // manual entry removed → empty until regenerated
    })
  );
  const hoursOf = (c: QuickCode) => (c === 'G' ? r.hours.G : c === 'N' ? r.hours.N : c === 'A' ? r.hours.A : 0);
  const warnings = r.warnings.filter((w) => !w.includes('gece sonrası olmasına rağmen') && !w.includes('önceki dönemin son günü'));
  const prevNight = new Set((r.settings.prevNight ?? []).map(lower));
  cells.forEach((row, p) => {
    if (prevNight.has(lower(names[p])) && row.length > 0 && isWorkCode(row[0].code)) {
      warnings.unshift(`${names[p]}: önceki dönemin son günü gece çalıştığı için ${fmt(r.dates[0])} boş kalmalı, ancak vardiya yazılmış.`);
    }
  });
  cells.forEach((row, p) =>
    row.forEach((c, d) => {
      if (c.code === 'N' && d + 1 < row.length && isWorkCode(row[d + 1].code)) {
        warnings.unshift(`${names[p]}: ${fmt(r.dates[d + 1])} gece sonrası olmasına rağmen vardiya yazılmış; gece sonrası gün boş bırakılmalı.`);
      }
    })
  );
  const summary = r.summary.map((s, p) => {
    const row = cells[p];
    const worked = row.reduce((a, c) => a + hoursOf(c.code), 0);
    const required = r.days.reduce((a, day, d) => a + (EXCUSED.includes(row[d].code) ? 0 : day.requiredHours), 0);
    return {
      ...s,
      day: row.filter((c) => c.code === 'G').length,
      night: row.filter((c) => c.code === 'N').length,
      mid: row.filter((c) => c.code === 'A').length,
      leaveDays: row.filter((c) => c.code === 'Yİ' || c.code === 'NOT').length,
      reportDays: row.filter((c) => c.code === 'R').length,
      weekendDuties: row.filter((c, d) => r.days[d].weekendLike && isWorkCode(c.code)).length,
      workedHours: Math.round(worked * 10) / 10,
      requiredHours: Math.round(required * 10) / 10,
      overtime: Math.round((worked - required) * 10) / 10,
    };
  });
  return { ...r, cells, summary, warnings: Array.from(new Set(warnings)) };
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

export function cellText(c: QuickCell): string {
  return c.code === 'NOT' ? c.note || 'Not' : QUICK_CODE_SHORT[c.code];
}

export function formatSigned(v: number): string {
  return v > 0 ? `+${v}` : String(v);
}

const SUMMARY_HEAD = ['Gündüz', 'Gece', 'Ara', 'İzin', 'Rapor', 'H.sonu', 'Çalışılan saat', 'Zorunlu saat', 'Fazla çalışma'];

function summaryValues(r: QuickListResult, s: QuickSummaryRow): string[] {
  return [
    String(s.day),
    String(s.night),
    r.settings.hasMid ? String(s.mid) : '-',
    String(s.leaveDays),
    String(s.reportDays),
    String(s.weekendDuties),
    String(s.workedHours),
    String(s.requiredHours),
    formatSigned(s.overtime),
  ];
}

/** Tab-separated text: pastes straight into Excel, Google Sheets or a message. */
export function quickListToTsv(r: QuickListResult): string {
  const header = ['Ad Soyad', ...r.dates.map((d) => `${formatQuickDate(d)} ${weekdayShort(d)}`), ...SUMMARY_HEAD];
  const rows = r.settings.names.map((name, p) => [name, ...r.cells[p].map(cellText), ...summaryValues(r, r.summary[p])]);
  return [header, ...rows].map((row) => row.join('\t')).join('\n');
}

function csvCell(v: string): string {
  return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Semicolon CSV with BOM so Turkish Excel opens it with correct characters and columns. */
export function quickListToCsvBlob(r: QuickListResult): Blob {
  const lines = quickListToTsv(r)
    .split('\n')
    .map((line) => line.split('\t').map(csvCell).join(';'));
  return new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

function esc(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function shiftLegend(r: QuickListResult): string {
  const s = r.settings;
  const parts = [
    `G = Gündüz ${s.dayStart}–${s.dayEnd} (${r.hours.G} sa)`,
    `N = Gece ${s.nightStart}–${s.nightEnd} (${r.hours.N} sa)`,
  ];
  if (s.hasMid) parts.push(`A = Ara ${s.midStart}–${s.midEnd} (${r.hours.A} sa)`);
  parts.push('Nİ = Gece sonrası dinlenme');
  return parts.join(' · ');
}

/** Standalone printable page (landscape A4); the browser's print dialog can save it as PDF. */
export function quickListToPrintableHtml(r: QuickListResult, title: string): string {
  const head = r.dates
    .map((d, i) => `<th class="${r.days[i].weekendLike ? 'wk' : ''}">${esc(formatQuickDate(d))}<br><span>${esc(weekdayShort(d))}</span></th>`)
    .join('');
  const sumHead = SUMMARY_HEAD.map((h) => `<th class="sum">${esc(h)}</th>`).join('');
  const body = r.settings.names
    .map((name, p) => {
      const cells = r.cells[p]
        .map((c) => `<td style="background:${QUICK_CODE_COLOR[c.code].bg};color:${QUICK_CODE_COLOR[c.code].fg}">${esc(cellText(c))}</td>`)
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
<div class="legend">${esc(shiftLegend(r))}</div>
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
  codeMap: Record<QuickCode, string>;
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

  const shifts = team.rules.shifts;
  const typeNotes: string[] = [];
  const day = shifts.find((s) => !s.isNight && (s.category === 'day' || lower(s.name).includes('gündüz'))) ?? shifts.find((s) => !s.isNight);
  const night = shifts.find((s) => s.isNight);
  const mid =
    shifts.find((s) => !s.isNight && s.id !== day?.id && /ara/.test(lower(s.name))) ?? shifts.find((s) => !s.isNight && s.id !== day?.id);
  if (!day) typeNotes.push('Ekipte gündüz vardiyası yok; gündüz günleri boş bırakılacak.');
  if (!night) typeNotes.push('Ekipte gece vardiyası yok; gece günleri boş bırakılacak.');
  if (r.settings.hasMid && !mid) typeNotes.push(`Ekipte ara vardiya yok; ara günler "${day?.name ?? 'gündüz'}" olarak yazılacak.`);
  if (r.cells.some((row) => row.some((c) => c.code === 'NOT'))) typeNotes.push('Not yazılan günler ekipte yıllık izin (Yİ) olarak işaretlenecek.');

  const codeMap: Record<QuickCode, string> = {
    '': '',
    G: day?.id ?? '',
    N: night?.id ?? '',
    A: mid?.id ?? day?.id ?? '',
    'Nİ': 'Nİ',
    'Yİ': 'Yİ',
    R: 'R',
    B: 'B',
    NOT: 'Yİ',
  };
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
      const code = plan.codeMap[qc.code];
      const locked = Boolean(qc.manual) || ['Yİ', 'R', 'B'].includes(code);
      cells[mid] = { ...(cells[mid] ?? {}), [dayNum]: { code, locked, source: 'manual' } };
    });
    schedules[mk] = { ...base, cells };
  });
  return { ...team, members: [...team.members, ...plan.newMembers], schedules };
}

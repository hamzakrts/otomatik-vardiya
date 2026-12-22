/**
 * "Hızlı Liste Oluştur": account-free, team-free schedule generator.
 * Runs entirely in the browser; nothing is written to the database unless the
 * manager explicitly presses "Bu listeyi ekibe aktar".
 */
import type { MonthSchedule, Team, TeamMember } from '../types';
import { addDaysToDateStr, getCalendarBounds, getWeekdayIndexFromDateStr, WEEKDAY_SHORT_TR } from './calendar';

export interface QuickShiftType {
  name: string;
  /** People per day; null = share automatically */
  perDay: number | null;
}

export interface QuickListInput {
  names: string[];
  startDate: string;
  endDate: string;
  types: QuickShiftType[];
}

export interface QuickListResult {
  input: QuickListInput;
  dates: string[];
  /** grid[personIndex][dateIndex] = type index */
  grid: number[][];
  /** counts[personIndex][typeIndex] */
  counts: number[][];
  offTypeIndexes: number[];
  nightTypeIndexes: number[];
  warnings: string[];
  createdAt: string;
}

export const QUICK_LIST_MAX_DAYS = 93;
export const QUICK_LIST_MAX_PEOPLE = 60;
export const QUICK_LIST_PENDING_KEY = 'ov_quick_list_pending_v1';

const lower = (s: string) => s.toLocaleLowerCase('tr-TR');

export function isOffTypeName(name: string): boolean {
  const k = lower(name);
  return ['boş', 'bos', 'izin', 'tatil', 'off', 'serbest', 'dinlenme', 'istirahat'].some((w) => k.includes(w));
}

export function isNightTypeName(name: string): boolean {
  return /gece|nöbet|nobet/.test(lower(name));
}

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

export function validateQuickInput(input: QuickListInput): string | null {
  const { minDate, maxDate } = getCalendarBounds();
  if (input.names.length < 2) return 'En az iki kişi adı yazın (virgülle ya da alt alta).';
  if (input.names.length > QUICK_LIST_MAX_PEOPLE) return `En fazla ${QUICK_LIST_MAX_PEOPLE} kişi ekleyebilirsiniz.`;
  if (!input.startDate || !input.endDate) return 'Başlangıç ve bitiş tarihini seçin.';
  if (input.endDate < input.startDate) return 'Bitiş tarihi başlangıçtan önce olamaz.';
  if (input.startDate < minDate || input.endDate > maxDate) {
    return `Tarihler ${minDate.split('-').reverse().join('.')} ile ${maxDate.split('-').reverse().join('.')} arasında olmalı.`;
  }
  if (listDates(input.startDate, input.endDate).length > QUICK_LIST_MAX_DAYS) {
    return `Bir listede en fazla ${QUICK_LIST_MAX_DAYS} gün olabilir.`;
  }
  const types = input.types.filter((t) => t.name.trim());
  if (types.length === 0) return 'En az bir vardiya tipi yazın (ör. Gündüz, Gece, Boş).';
  if (types.every((t) => isOffTypeName(t.name))) return 'En az bir çalışma vardiyası gerekli (ör. Gündüz).';
  const fixed = types.reduce((a, t) => a + (t.perDay ?? 0), 0);
  if (fixed > input.names.length) return 'Günlük kişi sayılarının toplamı kişi sayısını geçemez.';
  return null;
}

/**
 * Fair rotation: every day each working shift is filled by the people who worked
 * that shift (and in total) the least so far; after a night shift a person gets the
 * off type next day when one exists and is never put on a day shift right away.
 */
export function generateQuickList(input: QuickListInput): QuickListResult {
  const types = input.types.filter((t) => t.name.trim()).map((t) => ({ ...t, name: t.name.trim() }));
  const names = input.names;
  const n = names.length;
  const dates = listDates(input.startDate, input.endDate);
  const offIdx = types.map((t, i) => (isOffTypeName(t.name) ? i : -1)).filter((i) => i >= 0);
  const nightIdx = types.map((t, i) => (!isOffTypeName(t.name) && isNightTypeName(t.name) ? i : -1)).filter((i) => i >= 0);
  const workIdx = types.map((_, i) => i).filter((i) => !offIdx.includes(i));

  // Daily headcount per type: fixed values first, the rest shared evenly.
  const perDay = types.map((t) => (t.perDay != null ? Math.max(0, Math.floor(t.perDay)) : -1));
  const autoTypes = types.map((_, i) => i).filter((i) => perDay[i] < 0);
  const fixedSum = perDay.reduce((a, v) => a + (v > 0 ? v : 0), 0);
  let remaining = Math.max(0, n - fixedSum);
  const autoWork = autoTypes.filter((i) => workIdx.includes(i));
  const autoOff = autoTypes.filter((i) => offIdx.includes(i));
  if (autoOff.length > 0) {
    // Leave everyone not needed on working shifts off.
    const shareTargets = autoTypes.length;
    const base = Math.floor(remaining / shareTargets);
    let extra = remaining - base * shareTargets;
    for (const i of autoWork) {
      perDay[i] = base + (extra > 0 ? 1 : 0);
      if (extra > 0) extra -= 1;
    }
    remaining = Math.max(0, n - perDay.reduce((a, v) => a + (v > 0 ? v : 0), 0));
    for (const i of autoOff) perDay[i] = 0; // filled with whoever is left
  } else {
    const base = autoWork.length ? Math.floor(remaining / autoWork.length) : 0;
    let extra = autoWork.length ? remaining - base * autoWork.length : 0;
    for (const i of autoWork) {
      perDay[i] = base + (extra > 0 ? 1 : 0);
      if (extra > 0) extra -= 1;
    }
  }

  const grid: number[][] = names.map(() => dates.map(() => -1));
  const counts: number[][] = names.map(() => types.map(() => 0));
  const workTotal = names.map(() => 0);
  const warnings: string[] = [];
  const restAfterNight = offIdx.length > 0;

  dates.forEach((_, di) => {
    const free = new Set(names.map((__, pi) => pi));
    const workedNightYesterday = (pi: number) => di > 0 && nightIdx.includes(grid[pi][di - 1]);
    // Night shifts first so rest rules can be applied to the others.
    const order = [...workIdx].sort((a, b) => Number(nightIdx.includes(b)) - Number(nightIdx.includes(a)));
    for (const ti of order) {
      const need = perDay[ti];
      for (let k = 0; k < need; k++) {
        const candidates = [...free].filter((pi) => !(restAfterNight && workedNightYesterday(pi)));
        const pool = candidates.length > 0 ? candidates : [...free];
        if (pool.length === 0) {
          warnings.push(`${dates[di]}: "${types[ti].name}" için yeterli kişi kalmadı.`);
          break;
        }
        pool.sort(
          (a, b) =>
            counts[a][ti] - counts[b][ti] ||
            workTotal[a] - workTotal[b] ||
            ((a + di) % n) - ((b + di) % n)
        );
        const pi = pool[0];
        grid[pi][di] = ti;
        counts[pi][ti] += 1;
        workTotal[pi] += 1;
        free.delete(pi);
      }
    }
    // Everyone left: the off type with the lowest count, else the working type they did least.
    for (const pi of free) {
      const targets = offIdx.length > 0 ? offIdx : workIdx;
      const ti = [...targets].sort((a, b) => counts[pi][a] - counts[pi][b])[0];
      grid[pi][di] = ti;
      counts[pi][ti] += 1;
      if (!offIdx.includes(ti)) workTotal[pi] += 1;
    }
  });

  return {
    input: { ...input, types },
    dates,
    grid,
    counts,
    offTypeIndexes: offIdx,
    nightTypeIndexes: nightIdx,
    warnings: Array.from(new Set(warnings)).slice(0, 10),
    createdAt: new Date().toISOString(),
  };
}

export function formatQuickDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}.${m}`;
}

export function weekdayShort(dateStr: string): string {
  return WEEKDAY_SHORT_TR[getWeekdayIndexFromDateStr(dateStr)];
}

/** Tab-separated text: pastes straight into Excel, Google Sheets or a message. */
export function quickListToTsv(r: QuickListResult): string {
  const header = ['Ad Soyad', ...r.dates.map((d) => `${formatQuickDate(d)} ${weekdayShort(d)}`), ...r.input.types.map((t) => t.name)];
  const rows = r.input.names.map((name, pi) => [
    name,
    ...r.grid[pi].map((ti) => (ti >= 0 ? r.input.types[ti].name : '')),
    ...r.counts[pi].map(String),
  ]);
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

const TYPE_COLORS = ['#e0f2fe', '#ede9fe', '#fef3c7', '#dcfce7', '#fce7f3', '#e2e8f0'];

export function quickTypeColor(r: QuickListResult, ti: number): string {
  if (r.offTypeIndexes.includes(ti)) return '#f1f5f9';
  if (r.nightTypeIndexes.includes(ti)) return '#ede9fe';
  return TYPE_COLORS[ti % TYPE_COLORS.length];
}

/** Standalone printable page (landscape A4); the browser's print dialog can save it as PDF. */
export function quickListToPrintableHtml(r: QuickListResult, title: string): string {
  const head = r.dates
    .map((d) => `<th>${esc(formatQuickDate(d))}<br><span>${esc(weekdayShort(d))}</span></th>`)
    .join('');
  const totals = r.input.types.map((t) => `<th>${esc(t.name)}</th>`).join('');
  const body = r.input.names
    .map((name, pi) => {
      const cells = r.grid[pi]
        .map((ti) => {
          const t = ti >= 0 ? r.input.types[ti].name : '';
          return `<td style="background:${quickTypeColor(r, ti)}">${esc(t.slice(0, 3))}</td>`;
        })
        .join('');
      const sums = r.counts[pi].map((c) => `<td class="sum">${c}</td>`).join('');
      return `<tr><th class="name">${esc(name)}</th>${cells}${sums}</tr>`;
    })
    .join('');
  const legend = r.input.types.map((t) => `<b>${esc(t.name.slice(0, 3))}</b> = ${esc(t.name)}`).join(' · ');
  const range = `${r.dates[0].split('-').reverse().join('.')} – ${r.dates[r.dates.length - 1].split('-').reverse().join('.')}`;
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page{size:A4 landscape;margin:10mm}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0f172a;margin:16px}
h1{font-size:16px;margin:0 0 4px}p{font-size:11px;color:#475569;margin:0 0 10px}
table{border-collapse:collapse;font-size:9px;width:100%}
th,td{border:1px solid #cbd5e1;padding:2px 3px;text-align:center}
thead th{background:#f8fafc;font-weight:600}thead th span{font-weight:400;color:#64748b}
th.name{text-align:left;white-space:nowrap;background:#fff}td.sum{font-weight:600;background:#f8fafc}
.legend{margin-top:8px;font-size:10px;color:#334155}
</style></head><body>
<h1>${esc(title)}</h1><p>${esc(range)} · ${r.input.names.length} kişi · Otomatik Vardiya ile hazırlandı</p>
<table><thead><tr><th class="name">Ad Soyad</th>${head}${totals}</tr></thead><tbody>${body}</tbody></table>
<div class="legend">${legend}</div>
<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},150)})</script>
</body></html>`;
}

/* ------------------------------------------------------------------ */
/* Optional import into a team (only after the manager confirms)       */
/* ------------------------------------------------------------------ */


export interface QuickImportPlan {
  /** name -> existing member id or new member */
  memberIdByName: Record<string, string>;
  newMembers: TeamMember[];
  /** quick type index -> team cell code ('' = left empty) */
  codeByType: string[];
  typeNotes: string[];
  monthKeys: string[];
  cellCount: number;
}

export function planQuickListImport(r: QuickListResult, team: Team): QuickImportPlan {
  const byName = new Map(team.members.map((m) => [lower(m.name.trim()), m]));
  const memberIdByName: Record<string, string> = {};
  const newMembers: TeamMember[] = [];
  const stamp = Date.now();
  r.input.names.forEach((name, i) => {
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
  const codeByType = r.input.types.map((t, ti) => {
    if (r.offTypeIndexes.includes(ti)) return '';
    const key = lower(t.name);
    const exact = shifts.find((s) => lower(s.name) === key || lower(s.code) === key);
    if (exact) return exact.id;
    const night = r.nightTypeIndexes.includes(ti);
    const similar = shifts.find((s) => (night ? s.isNight : !s.isNight));
    if (similar) {
      typeNotes.push(`"${t.name}" ekipteki "${similar.name}" vardiyası olarak yazılacak.`);
      return similar.id;
    }
    typeNotes.push(`"${t.name}" için ekipte uygun vardiya yok; bu günler boş bırakılacak.`);
    return '';
  });

  const monthKeys = Array.from(new Set(r.dates.map((d) => d.slice(0, 7))));
  const cellCount = r.input.names.length * r.dates.length;
  return { memberIdByName, newMembers, codeByType, typeNotes, monthKeys, cellCount };
}

/** Writes the quick list into the team's monthly schedules (overwrites only those people/days). */
export function applyQuickListImport(r: QuickListResult, team: Team, plan: QuickImportPlan): Team {
  const schedules: Record<string, MonthSchedule> = { ...team.schedules };
  r.dates.forEach((dateStr, di) => {
    const mk = dateStr.slice(0, 7);
    const day = Number(dateStr.slice(8, 10));
    const base = schedules[mk] ?? { cells: {}, overrides: {} };
    const cells = { ...base.cells };
    r.input.names.forEach((name, pi) => {
      const mid = plan.memberIdByName[name];
      const ti = r.grid[pi][di];
      const code = ti >= 0 ? plan.codeByType[ti] : '';
      cells[mid] = { ...(cells[mid] ?? {}), [day]: { code, locked: false, source: 'manual' } };
    });
    schedules[mk] = { ...base, cells };
  });
  return { ...team, members: [...team.members, ...plan.newMembers], schedules };
}

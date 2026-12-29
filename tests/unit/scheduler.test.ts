import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateQuickList,
  partTimeRequired,
  type QuickSettings,
  type QuickShift,
} from '../../src/utils/quickList.ts';

const SEED = 20261229; // fixed → deterministic generation for small scenarios
const day: QuickShift = { id: 'G', kind: 'day', label: 'Gündüz', start: '08:00', end: '16:00', count: 2, nextDay: 'auto' };
const night: QuickShift = { id: 'N', kind: 'night', label: 'Gece', start: '16:00', end: '08:00', count: 1, nextDay: 'off' };

function baseSettings(names: string[], over: Partial<QuickSettings> = {}): QuickSettings {
  return {
    names,
    startDate: '2026-06-01',
    endDate: '2026-06-28',
    shifts: [day, night],
    weeklyHours: 40,
    prevLast: {},
    maxAlternate: null,
    maxDaysOff: null,
    maxOvertimeGap: null,
    leaveModes: Object.fromEntries(names.map((n) => [n, { count: 1 as const, type: 'random' as const }])),
    ...over,
  };
}

const gen = (s: QuickSettings) => generateQuickList(s, {}, { seed: SEED });

// ---- partTimeRequired (pure) ----
test('partTimeRequired scales weekly/monthly to the list length', () => {
  assert.equal(partTimeRequired({ period: 'weekly', hours: 20 }, 14), 40); // 20 h/wk × 2 weeks
  assert.equal(partTimeRequired({ period: 'weekly', hours: 40 }, 7), 40); // full week
  assert.ok(Math.abs(partTimeRequired({ period: 'monthly', hours: 90 }, 30) - 88.7) < 1); // ≈ month
});

// ---- Feature #3: the 8-hour ladder is respected (no premature +16) ----
test('overtime stays within one 8h rung on a divisible full-time list', () => {
  const names = ['A', 'B', 'C', 'D', 'E'];
  const res = gen(baseSettings(names, { shifts: [{ ...day, count: 4 }], endDate: '2026-06-21' }));
  const ot = res.summary.map((s) => s.overtime);
  const spread = Math.max(...ot) - Math.min(...ot);
  assert.ok(spread <= 8 + 1e-9, `overtime spread ${spread} should be ≤ one 8h rung`);
  // The explicit defect feature #3 forbids: someone at +16 while another sits at/below 0.
  const lump = ot.some((o) => o >= 16 - 1e-9) && ot.some((o) => o <= 1e-9);
  assert.equal(lump, false, `no one should reach +16 while another is ≤0 (OT=${ot.join(',')})`);
  assert.equal(res.balance?.belowOwed ?? 0, 0, 'nobody below owed hours when fully available');
});

test('overtime never lumps +16 on one person across several team sizes', () => {
  for (const names of [['A', 'B', 'C'], ['A', 'B', 'C', 'D'], ['A', 'B', 'C', 'D', 'E', 'F']]) {
    const res = gen(baseSettings(names, { shifts: [{ ...day, count: Math.max(2, names.length - 1) }], endDate: '2026-06-14' }));
    const ot = res.summary.map((s) => s.overtime);
    const lump = ot.some((o) => o >= 16 - 1e-9) && ot.some((o) => o <= 1e-9);
    assert.equal(lump, false, `team ${names.length}: OT=${ot.join(',')}`);
  }
});

// ---- Feature #2: "Sadece X vardiyası" restriction is a hard constraint ----
test('a shift-restricted person only ever works the allowed shift', () => {
  const names = ['A', 'B', 'C', 'D'];
  const res = gen(baseSettings(names, { restrictShift: ['G', null, null, null] }));
  const a = res.summary[0].counts;
  assert.equal(a['N'] ?? 0, 0, 'restricted-to-G person must never get a night shift');
  assert.ok((a['G'] ?? 0) > 0, 'restricted person should still get their allowed shift');
});

// ---- Feature #2: part-time target replaces owed hours; overtime = worked − target ----
test('part-time required reflects the contracted target, not owed hours', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G2', 'H'];
  const res = gen(baseSettings(names, { partTime: [{ period: 'weekly', hours: 20 }, null, null, null, null, null, null, null] }));
  const a = res.summary[0];
  assert.equal(a.requiredHours, partTimeRequired({ period: 'weekly', hours: 20 }, 28)); // 80 h over 4 weeks
  assert.equal(Math.round((a.workedHours - a.requiredHours) * 10) / 10, a.overtime, 'overtime = worked − target');
  // With slack (8 people) the engine keeps the part-timer near target, not grossly overworked.
  assert.ok(a.workedHours <= a.requiredHours + 8 + 1e-9, `part-timer ${a.workedHours}h should stay near target ${a.requiredHours}h`);
});

// ---- A schedule is always produced (smoke) ----
test('generates a non-empty schedule for a normal team', () => {
  const res = gen(baseSettings(['A', 'B', 'C', 'D']));
  assert.equal(res.cells.length, 4);
  assert.ok(res.cells[0].length > 0);
  assert.equal(res.summary.length, 4);
});

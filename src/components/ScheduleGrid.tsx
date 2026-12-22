import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Search,
  SlidersHorizontal,
  Unlock,
  X,
} from 'lucide-react';
import {
  CalendarDay,
  DayCoverage,
  DayOverride,
  FairnessSummary,
  MemberStats,
  MonthSchedule,
  ScheduleCell,
  Team,
  TeamMember,
} from '../types';
import { teamShortName, getCellDisplayInfo, getWorkAreaName, getWorkAreaShort, hourGapLimit, hourGapText } from '../utils/shifts';
import { codeColor } from '../utils/quickList';
import { teamQuickShifts } from '../utils/scheduler';
import { GridEditToolbar, GridStamp, SELECTED_CELL_STYLE, useGridEditing } from './GridEditing';

interface ScheduleGridProps {
  team: Team;
  monthLabel: string;
  calendarDays: CalendarDay[];
  schedule: MonthSchedule;
  memberStats: MemberStats[];
  coverage: DayCoverage[];
  summary: FairnessSummary;
  warnings: string[];
  onDismissWarnings: () => void;
  onUpdateCell: (
    memberId: string,
    day: number,
    code: string,
    locked: boolean,
    areaId?: string
  ) => void;
  onUpdateDayOverride: (day: number, override: DayOverride | null) => void;
  /** Writes many cells at once (stamp, multi-select, row paste, undo); null clears the cell */
  onSetCells?: (updates: { memberId: string; day: number; cell: ScheduleCell | null }[]) => void;
  /** Undo snapshots of the whole schedule state (cells, report, warnings), kept by the app */
  history?: { snapshot: () => unknown; restore: (s: unknown) => void };
  /** "Çizelgeyi Yenile": another valid version; returns the message, changed false when nothing changed */
  onRefreshSchedule?: () => { changed: boolean; message: string };
  onNavigateView: (view: 'fairness' | 'requests' | 'settings') => void;
}

interface CellPopoverState {
  memberId: string;
  memberName: string;
  day: CalendarDay;
  x: number;
  y: number;
}

interface DayEditorState {
  day: CalendarDay;
  shiftCounts: Record<string, number>;
  isHoliday: boolean;
  isAdminLeave: boolean;
  adminLeaveHours: number;
  holidayName: string;
}

export const ScheduleGrid: React.FC<ScheduleGridProps> = ({
  team,
  monthLabel,
  calendarDays,
  schedule,
  memberStats,
  coverage,
  summary,
  warnings,
  onDismissWarnings,
  onUpdateCell,
  onUpdateDayOverride,
  onSetCells,
  history,
  onRefreshSchedule,
  onNavigateView,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [cellPopover, setCellPopover] = useState<CellPopoverState | null>(null);
  const [dayEditor, setDayEditor] = useState<DayEditorState | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const activeMembersRef = useRef<TeamMember[]>([]);
  const statsMap = useMemo(() => new Map(memberStats.map((s) => [s.memberId, s])), [memberStats]);
  const coverageMap = useMemo(() => new Map(coverage.map((c) => [c.day, c])), [coverage]);

  const activeMembers = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return team.members.filter((m) => {
      if (!m.active || m.approvalStatus === 'pending') return false;
      if (q && !m.name.toLocaleLowerCase('tr').includes(q)) return false;
      return true;
    });
  }, [team.members, searchQuery]);

  activeMembersRef.current = activeMembers;

  // ---- Shared editing tools (identical to Hızlı Liste: GridEditing) ----
  const stampLabel = (st: GridStamp) =>
    st === 'CLEAR'
      ? 'Temizle'
      : st === 'Yİ'
      ? 'İzin'
      : st === 'R'
      ? 'Rapor'
      : st === 'B'
      ? 'Boş'
      : st === 'Nİ'
      ? 'Nöbet İzni'
      : team.rules.shifts.find((x) => x.id === st)?.name ?? st;
  const scheduleRef = useRef(schedule);
  scheduleRef.current = schedule;
  const ed = useGridEditing<ScheduleCell, unknown>({
    rows: activeMembers.length,
    cols: calendarDays.length,
    scopeId: 'ekip-cizelge',
    rowName: (r) => activeMembersRef.current[r]?.name ?? '',
    stampLabel,
    stampValue: (st) => (st === 'CLEAR' ? null : { code: st, locked: true, source: 'manual' }),
    readRow: (r) => {
      const id = activeMembersRef.current[r]?.id;
      return calendarDays.map((d) => {
        const c = id ? scheduleRef.current.cells[id]?.[d.day] : undefined;
        return c && c.code ? { ...c, locked: true, source: 'manual' as const } : null;
      });
    },
    write: (updates) =>
      onSetCells?.(
        updates
          .filter((u) => activeMembersRef.current[u.r] && calendarDays[u.c])
          .map((u) => ({ memberId: activeMembersRef.current[u.r].id, day: calendarDays[u.c].day, cell: u.value }))
      ),
    snapshot: () =>
      history
        ? history.snapshot()
        : Object.fromEntries(Object.entries(scheduleRef.current.cells).map(([id, row]) => [id, { ...row }])),
    restore: (snap) => {
      if (history) return history.restore(snap);
      const cellsSnap = snap as Record<string, Record<number, ScheduleCell>>;
      const ups: { memberId: string; day: number; cell: ScheduleCell | null }[] = [];
      for (const m of activeMembersRef.current) for (const d of calendarDays) ups.push({ memberId: m.id, day: d.day, cell: cellsSnap[m.id]?.[d.day] ?? null });
      onSetCells?.(ups);
    },
    onOpen: ({ r, c }, e) => {
      const m = activeMembersRef.current[r];
      const d = calendarDays[c];
      if (m && d) handleOpenCell(e as React.MouseEvent<HTMLButtonElement>, m, d);
    },
    editorOpen: Boolean(cellPopover),
    onCloseEditor: () => setCellPopover(null),
    resetKey: `${monthLabel}|${searchQuery}`,
  });
  const { stamp } = ed;
  const [refreshing, setRefreshing] = useState(false);
  const refreshSchedule = () => {
    if (!onRefreshSchedule) return;
    setRefreshing(true);
    window.setTimeout(() => {
      let msg = '';
      ed.commit('Çizelgeyi Yenile', () => {
        const r = onRefreshSchedule();
        msg = r.message;
        return r.changed;
      });
      setRefreshing(false);
      if (msg) ed.say(msg);
    }, 30);
  };
  const quickShifts = useMemo(() => teamQuickShifts(team.rules.shifts), [team.rules.shifts]);

  const requestCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    for (const r of team.requests) {
      if (r.status === 'bekliyor') pending += 1;
      if (r.status === 'onaylandi') approved += 1;
    }
    return { pending, approved };
  }, [team.requests]);

  useEffect(() => {
    if (!cellPopover) return;
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setCellPopover(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCellPopover(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [cellPopover]);

  const handleOpenCell = (
    e: React.MouseEvent<HTMLButtonElement>,
    member: TeamMember,
    day: CalendarDay
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const popWidth = 248;
    const popHeight = 320;
    const x = Math.min(Math.max(12, rect.left), window.innerWidth - popWidth - 12);
    const y =
      rect.bottom + popHeight + 12 > window.innerHeight
        ? Math.max(12, rect.top - popHeight - 6)
        : rect.bottom + 6;

    setCellPopover({
      memberId: member.id,
      memberName: member.name,
      day,
      x,
      y,
    });
  };

  const handleOpenDayEditor = (day: CalendarDay) => {
    const existing = schedule.overrides[day.day];
    setDayEditor({
      day,
      shiftCounts: { ...day.requiredCounts },
      isHoliday: existing?.isHoliday !== undefined ? existing.isHoliday : day.isHoliday,
      isAdminLeave: Boolean(existing?.isAdminLeave),
      adminLeaveHours: existing?.adminLeaveHours ?? 8,
      holidayName: existing?.holidayName ?? day.holidayName ?? '',
    });
  };

  const handleSaveDayEditor = () => {
    if (!dayEditor) return;
    const cleanedCounts: Record<string, number> = {};
    for (const s of team.rules.shifts) {
      cleanedCounts[s.id] = Math.max(0, Math.min(40, dayEditor.shiftCounts[s.id] ?? 0));
    }
    const isAdmin = dayEditor.isAdminLeave;
    onUpdateDayOverride(dayEditor.day.day, {
      shiftCounts: cleanedCounts,
      isHoliday: isAdmin ? true : dayEditor.isHoliday,
      isAdminLeave: isAdmin ? true : undefined,
      adminLeaveHours: isAdmin
        ? Math.max(0.5, Math.min(8, Number(dayEditor.adminLeaveHours) || 8))
        : undefined,
      holidayName:
        dayEditor.holidayName.trim() || (isAdmin ? 'İdari İzin' : undefined),
    });
    setDayEditor(null);
  };

  const currentPopoverCell: ScheduleCell | undefined = cellPopover
    ? schedule.cells[cellPopover.memberId]?.[cellPopover.day.day]
    : undefined;

  const shiftOptions = useMemo(() => {
    return [
      ...team.rules.shifts.map((s) => ({
        code: s.id,
        label: `${s.code} · ${s.name}`,
        desc: `${s.hours}s`,
      })),
      { code: 'Nİ', label: 'Nİ · Nöbet İzni', desc: 'Dinlenme' },
      { code: 'Yİ', label: 'Yİ · Yıllık İzin', desc: `${team.rules.annualLeaveHoursPerDay}s` },
      { code: 'R', label: 'R · Rapor', desc: `${team.rules.annualLeaveHoursPerDay}s` },
      { code: 'B', label: 'B · Boşluk / Diğer', desc: '0s · Kilitli' },
      { code: '', label: 'Temizle', desc: 'Boş bırak' },
    ];
  }, [team.rules]);

  return (
    <div className="space-y-4">
      {/* Print-only title */}
      <div className="hidden print:block mb-3">
        <h1 className="text-lg font-bold text-slate-900">
          {team.name} — {monthLabel} Aylık Çalışma Çizelgesi
        </h1>
        <p className="text-xs text-slate-600">
          Zorunlu çalışma: {summary.mandatoryMonthlyHours}s · Fazla mesai farkı: {summary.spreadHours}s (Limit: {hourGapText(team.rules)}) ·{' '}
          {team.rules.shifts.map((s) => `${s.name}: ${s.startTime}-${s.endTime} (${s.hours}s)`).join(' · ')}
        </p>
      </div>

      {/* KPI Summary Strip */}
      <div className="bg-slate-200 border border-slate-200 rounded-lg overflow-hidden grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-px no-print">
        <div className="bg-white px-3.5 py-3 md:px-4 md:py-3.5">
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Zorunlu Çalışma</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {summary.mandatoryMonthlyHours}s
            </span>
          </div>
          <div className="mt-0.5 text-[11px] md:text-xs text-slate-500">
            Resmi tatil / idari izin hariç
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateView('fairness')}
          className="bg-white text-left px-3.5 py-3 md:px-4 md:py-3.5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Saat Farkı</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {summary.spreadHours}s
            </span>
            <span
              className={`text-[11px] font-medium inline-flex items-center gap-1 ${
                summary.isGapCompliant ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {summary.isGapCompliant ? (
                <>
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  {hourGapText(team.rules)}
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  Aşıldı
                </>
              )}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] md:text-xs text-slate-500 tabular-nums">
            {summary.minHours}s – {summary.maxHours}s arası
            {summary.hasBlankOffMembers ? ' · B hariç' : ''}
          </div>
        </button>

        <div className="bg-white px-3.5 py-3 md:px-4 md:py-3.5">
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Vardiya Doluluğu</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {summary.totalFilledSlots}/{summary.totalRequiredSlots}
            </span>
            <span
              className={`text-[11px] font-medium ${
                summary.underfilledDays.length === 0 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {summary.underfilledDays.length === 0
                ? 'Eksiksiz'
                : `${summary.underfilledDays.length} açık`}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] md:text-xs text-slate-500 tabular-nums">
            {team.rules.shiftCount} vardiya · {team.rules.maxConsecutiveAlternateNights >= 1 ? `Maks. ${team.rules.maxConsecutiveAlternateNights} günaşırı` : 'Günaşırı sınırsız'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateView('fairness')}
          className="bg-white text-left px-3.5 py-3 md:px-4 md:py-3.5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="text-[11px] md:text-xs font-medium text-slate-500">H.Sonu / Bayram</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {summary.minWeekendShifts === summary.maxWeekendShifts
                ? `${summary.maxWeekendShifts}`
                : `${summary.minWeekendShifts}–${summary.maxWeekendShifts}`}
            </span>
            <span className="text-[11px] font-medium text-slate-600">nöbet/kişi</span>
          </div>
          <div className="mt-0.5 text-[11px] md:text-xs text-slate-500 tabular-nums">
            Ort. {summary.averageHours}s
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('requests')}
          className="col-span-2 md:col-span-2 lg:col-span-1 bg-white text-left px-3.5 py-3 md:px-4 md:py-3.5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Gelen Talepler</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {requestCounts.pending}
            </span>
            <span className="text-[11px] font-medium text-amber-700">bekliyor</span>
            <span className="text-[11px] text-slate-500">· {requestCounts.approved} onaylı</span>
          </div>
          <div className="mt-0.5 text-[11px] md:text-xs text-slate-500">
            Onaylı talepler şablona otomatik işlenir
          </div>
        </button>
      </div>

      {/* Diagnostic Warnings */}
      {warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start justify-between gap-4 no-print">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">Planlama Uyarısı</div>
              <ul className="list-disc pl-4 space-y-0.5 text-amber-800">
                {warnings.slice(0, 4).map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
                {warnings.length > 4 && <li>ve {warnings.length - 4} ek uyarı daha...</li>}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissWarnings}
            className="text-amber-700 hover:text-amber-900 p-1 rounded"
            aria-label="Uyarıyı kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="İsim ara..."
            className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 w-52"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          {team.rules.shifts.map((s) => (
            <span key={s.id}>
              <strong className="font-mono text-slate-900">{teamShortName(s.id, team.rules.shifts, team.rules.shortNames) || '(boş hücre)'}</strong> {s.name} ({s.hours}s)
            </span>
          ))}
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            <strong className="font-mono text-slate-500">Nİ</strong> Dinlenme
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            <strong className="font-mono text-amber-800">Yİ</strong> Yıllık İzin ({team.rules.annualLeaveHoursPerDay}s)
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            <strong className="font-mono text-rose-800">B</strong> Boşluk (0s)
          </span>
        </div>
      </div>

      {onSetCells && (
        <GridEditToolbar
          ed={ed}
          testPrefix="team"
          stampLabel={stampLabel}
          onRefresh={onRefreshSchedule ? refreshSchedule : undefined}
          refreshing={refreshing}
          className="sticky top-16 z-30 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-2 space-y-1.5 no-print"
          stamps={[
            { st: 'Yİ', text: 'İzin' },
            { st: 'R', text: 'Rapor' },
            { st: 'B', text: 'Boş' },
            ...team.rules.shifts.map((sh) => ({ st: sh.id, text: sh.name })),
            { st: 'Nİ', text: 'Nöbet İzni' },
            { st: 'CLEAR', text: 'Temizle' },
          ].map((o) => ({ ...o, ...(o.st === 'CLEAR' ? {} : codeColor(quickShifts, o.st)) }))}
        />
      )}

      {/* Mobile horizontal scroll hint */}
      <div className="md:hidden text-[11px] text-slate-500 bg-slate-100/80 border border-slate-200/80 rounded-md px-3 py-1.5 no-print">
        Günleri görmek ve en sağdaki <strong>Toplam Saat / Mesai</strong> sütunlarına ulaşmak için tabloyu sağa kaydırın →
      </div>

      {/* Main Matrix Table — NAMES ONLY, NO PROFESSION */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-full" id="ekip-cizelge">
        <div className="overflow-x-auto matrix-scroll">
          <table className={`w-full border-collapse text-xs print-matrix-table ${onSetCells ? 'select-none' : ''}`}>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="sticky left-0 z-20 bg-slate-50 text-left px-2.5 md:px-3 py-2.5 font-semibold text-slate-700 border-r border-slate-200 min-w-[116px] max-w-[132px] md:min-w-[168px] md:max-w-[190px]">
                  Ad Soyad ({activeMembers.length})
                </th>

                {calendarDays.map((day) => (
                  <th
                    key={day.day}
                    className={`p-0 border-r border-slate-200/80 min-w-[36px] align-top ${
                      day.isHoliday
                        ? 'bg-rose-50/70'
                        : day.isWeekend
                        ? 'bg-slate-100/90'
                        : day.isToday
                        ? 'bg-teal-50/60'
                        : 'bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenDayEditor(day)}
                      title={`${day.day} ${monthLabel} ${day.weekdayFull}${
                        day.isAdminLeave
                          ? ` — İdari İzin (${day.adminLeaveHours ?? 8}s · Resmi tatil sayılır)`
                          : day.holidayName
                          ? ` — ${day.holidayName}`
                          : ''
                      }\n${team.rules.shifts
                        .map((s) => `${s.name}: ${day.requiredCounts[s.id] ?? 0}`)
                        .join(' · ')}\nDüzenlemek için tıklayın`}
                      className="w-full h-full px-1 py-2 flex flex-col items-center justify-center hover:bg-slate-200/50 transition-colors"
                    >
                      <span
                        className={`font-mono text-[11px] font-semibold tabular-nums leading-none ${
                          day.isToday
                            ? 'text-teal-700 underline decoration-2 underline-offset-2'
                            : day.isHoliday
                            ? 'text-rose-800'
                            : day.isWeekend
                            ? 'text-slate-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {day.day}
                      </span>
                      <span
                        className={`mt-1 text-[10px] leading-none font-medium ${
                          day.isHoliday
                            ? 'text-rose-700'
                            : day.isWeekend
                            ? 'text-slate-600'
                            : 'text-slate-400'
                        }`}
                      >
                        {day.weekdayShort}
                      </span>
                      {(day.holidayName || day.hasOverride || day.isAdminLeave) && (
                        <span className="mt-0.5 text-[9px] leading-none font-medium text-rose-700 truncate max-w-[32px]">
                          {day.isAdminLeave
                            ? `İİ ${day.adminLeaveHours ?? 8}s`
                            : day.isHoliday
                            ? 'Tatil'
                            : day.isHalfDay
                            ? 'Arife'
                            : 'Özel'}
                        </span>
                      )}
                    </button>
                  </th>
                ))}

                <th className="md:sticky md:right-[172px] md:z-20 bg-slate-50 px-1.5 py-2 font-semibold text-slate-600 border-l border-slate-300 text-center w-[40px] whitespace-nowrap">
                  Nöb.
                </th>
                <th className="md:sticky md:right-[132px] md:z-20 bg-slate-50 px-1.5 py-2 font-semibold text-slate-600 border-l border-slate-200 text-center w-[40px] whitespace-nowrap">
                  HS
                </th>
                <th className="md:sticky md:right-[86px] md:z-20 bg-slate-50 px-1.5 py-2 font-semibold text-slate-700 border-l border-slate-200 text-right w-[46px] whitespace-nowrap">
                  Saat
                </th>
                <th className="md:sticky md:right-[46px] md:z-20 bg-slate-50 px-1.5 py-2 font-semibold text-slate-600 border-l border-slate-200 text-right w-[40px] whitespace-nowrap">
                  Fark
                </th>
                <th
                  title={`Fazla Mesai = Toplam Saat − Zorunlu Aylık Saat (${summary.mandatoryMonthlyHours}s)`}
                  className="md:sticky md:right-0 md:z-20 bg-slate-50 px-1.5 py-2 font-semibold text-teal-800 border-l border-slate-200 text-right w-[46px] whitespace-nowrap"
                >
                  Mesai
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/80">
              {activeMembers.length === 0 ? (
                <tr>
                  <td
                    colSpan={calendarDays.length + 6}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    Ekipte eşleşen çalışan bulunamadı.
                  </td>
                </tr>
              ) : (
                activeMembers.map((member, rowIdx) => {
                  const st = statsMap.get(member.id);
                  const diff = st?.diffFromAverage ?? 0;
                  const overtime = st?.overtimeHours ?? 0;
                  const isOutlier =
                    st &&
                    st.blankOffDays === 0 &&
                    (st.totalHours - summary.minHours > hourGapLimit(team.rules) ||
                      summary.maxHours - st.totalHours > hourGapLimit(team.rules));

                  return (
                    <tr key={member.id} className="group hover:bg-slate-50/40">
                      <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 px-2.5 md:px-3 py-2 border-r border-slate-200 max-w-[132px] md:max-w-[190px]">
                        <div className="font-medium text-slate-900 truncate text-[12px]">
                          {member.name}
                        </div>
                        {member.exemptFromNight && (
                          <div className="text-[10px] text-slate-400">Nöbet muaf</div>
                        )}
                      </td>

                      {calendarDays.map((day, dayIdx) => {
                        const cell = schedule.cells[member.id]?.[day.day];
                        const code = cell?.code ?? '';
                        const info = getCellDisplayInfo(code, team.rules.shifts, team.rules.shortNames);
                        const locked = Boolean(cell?.locked);
                        const isNonWork = day.isWeekend || day.isHoliday;
                        const workAreas = team.rules.workAreas ?? [];
                        const isWorkShift =
                          Boolean(code) && code !== 'Nİ' && code !== 'Yİ' && code !== 'R' && code !== 'B';
                        const areaName =
                          isWorkShift && workAreas.length > 1
                            ? getWorkAreaName(cell?.areaId, workAreas)
                            : '';
                        const areaShort = areaName ? getWorkAreaShort(areaName) : '';
                        const sourceHint =
                          cell?.source === 'request'
                            ? ' (Onaylı talep)'
                            : cell?.source === 'leave_buffer'
                            ? ' (Yıllık izin boşluğu)'
                            : cell?.source === 'leave_weekend'
                            ? ' (5g izin hafta sonu)'
                            : locked
                            ? ' (Kilitli)'
                            : '';

                        return (
                          <td
                            key={day.day}
                            className="p-0 border-r border-slate-200/70 h-[40px] w-[38px]"
                          >
                            <button
                              type="button"
                              {...(onSetCells
                                ? ed.cellProps(rowIdx, dayIdx)
                                : { onClick: (e: React.MouseEvent<HTMLButtonElement>) => handleOpenCell(e, member, day) })}
                              data-member={member.id}
                              data-day={day.day}
                              data-code={code}
                              aria-pressed={ed.isSelected(rowIdx, dayIdx) || undefined}
                              style={ed.isSelected(rowIdx, dayIdx) ? SELECTED_CELL_STYLE : undefined}
                              title={`${member.name} — ${day.day} ${monthLabel}: ${info.label}${
                                areaName ? ` · Alan: ${areaName}` : ''
                              }${sourceHint}`}
                              className={`relative w-full h-full flex flex-col items-center justify-center font-mono text-[11px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                                code
                                  ? info.toneClass
                                  : isNonWork
                                  ? 'bg-slate-50/90 text-slate-300 hover:bg-slate-100'
                                  : 'bg-white text-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <span>{info.short || (code ? <span className="sr-only">{info.label}</span> : null)}</span>
                              {areaShort && (
                                <span className="text-[8px] font-sans font-semibold opacity-75 leading-none truncate max-w-[34px]">
                                  {areaShort}
                                </span>
                              )}
                              {locked && code !== '' && (
                                <Lock className="w-2.5 h-2.5 absolute top-0.5 right-0.5 opacity-40 no-print" />
                              )}
                            </button>
                          </td>
                        );
                      })}

                      <td className="md:sticky md:right-[172px] md:z-10 bg-white group-hover:bg-slate-50 px-1.5 text-center font-mono tabular-nums text-slate-700 border-l border-slate-300">
                        {st?.totalNightShifts ?? 0}
                      </td>
                      <td className="md:sticky md:right-[132px] md:z-10 bg-white group-hover:bg-slate-50 px-1.5 text-center font-mono tabular-nums text-slate-600 border-l border-slate-200">
                        {st?.weekendHolidayNightShifts ?? 0}
                      </td>
                      <td
                        className={`md:sticky md:right-[86px] md:z-10 px-1.5 text-right font-mono font-semibold tabular-nums border-l border-slate-200 ${
                          isOutlier
                            ? 'bg-rose-50 text-rose-800'
                            : 'bg-white group-hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        {st?.totalHours ?? 0}
                      </td>
                      <td
                        className={`md:sticky md:right-[46px] md:z-10 px-1.5 text-right font-mono tabular-nums border-l border-slate-200 text-[11px] ${
                          st && st.blankOffDays > 0
                            ? 'bg-rose-50/40 text-rose-700'
                            : Math.abs(diff) > hourGapLimit(team.rules) / 2
                            ? 'bg-amber-50/60 text-amber-800 font-medium'
                            : 'bg-white group-hover:bg-slate-50 text-slate-500'
                        }`}
                      >
                        {diff > 0 ? `+${diff}` : diff}
                      </td>
                      <td
                        title={`${member.name}: ${st?.totalHours ?? 0}s − ${summary.mandatoryMonthlyHours}s = ${overtime > 0 ? `+${overtime}` : overtime}s`}
                        className={`md:sticky md:right-0 md:z-10 px-1.5 text-right font-mono font-semibold tabular-nums border-l border-slate-200 text-[11px] ${
                          overtime > 0
                            ? 'bg-teal-50/80 text-teal-900'
                            : overtime < 0
                            ? 'bg-rose-50/60 text-rose-700'
                            : 'bg-white group-hover:bg-slate-50 text-slate-500'
                        }`}
                      >
                        {overtime > 0 ? `+${overtime}s` : `${overtime}s`}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Dynamic Coverage Rows — one per configured shift */}
            <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-mono text-[10px]">
              {team.rules.shifts.map((shift, sIdx) => (
                <tr
                  key={shift.id}
                  className={sIdx < team.rules.shifts.length - 1 ? 'border-b border-slate-200' : ''}
                >
                  <td className="sticky left-0 z-10 bg-slate-50 px-3 py-1.5 font-sans font-semibold text-slate-700 border-r border-slate-200 truncate">
                    {shift.name} ({shift.code})
                  </td>
                  {calendarDays.map((day) => {
                    const cov = coverageMap.get(day.day);
                    const actual = cov?.actualByShift[shift.id] ?? 0;
                    const target = cov?.targetByShift[shift.id] ?? 0;
                    const bad = actual < target;
                    const over = actual > target;
                    return (
                      <td
                        key={day.day}
                        className={`text-center py-1.5 border-r border-slate-200/80 tabular-nums ${
                          bad
                            ? 'bg-rose-50 text-rose-800 font-bold'
                            : over
                            ? 'bg-amber-50 text-amber-800 font-semibold'
                            : target === 0
                            ? 'text-slate-300'
                            : 'text-emerald-800 font-medium'
                        }`}
                      >
                        {actual}/{target}
                      </td>
                    );
                  })}
                  <td colSpan={5} className="md:sticky md:right-0 md:z-10 bg-slate-50 border-l border-slate-300" />
                </tr>
              ))}
            </tfoot>
          </table>
        </div>

        <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 no-print">
          <span>
            Hücreye tıklayarak vardiyayı elle düzenleyip kilitleyebilirsiniz. Gün başlığına tıklayarak o güne özel kişi sayısını veya idari izni tanımlayabilirsiniz.
          </span>
          <button
            type="button"
            onClick={() => onNavigateView('settings')}
            className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 font-medium whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Vardiya ve profil ayarları
          </button>
        </div>
      </div>

      {/* Cell Shift Picker Popover */}
      {cellPopover && (
        <div
          ref={popoverRef}
          style={{ left: cellPopover.x, top: cellPopover.y }}
          className="fixed z-50 w-[248px] bg-white border border-slate-200 rounded-lg shadow-xl p-3 no-print"
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {cellPopover.memberName}
              </div>
              <div className="text-[11px] text-slate-500">
                {cellPopover.day.day} {monthLabel} · {cellPopover.day.weekdayFull}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCellPopover(null)}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {currentPopoverCell?.source === 'request' && (
            <div className="mt-2 px-2.5 py-1.5 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              Bu hücre onaylı bir çalışan talebinden eklendi.
            </div>
          )}

          <div className="mt-2 grid grid-cols-1 gap-1 max-h-56 overflow-y-auto">
            {shiftOptions.map((opt) => {
              const selected = (currentPopoverCell?.code ?? '') === opt.code;
              return (
                <button
                  key={opt.code || 'empty'}
                  type="button"
                  onClick={() => {
                    onUpdateCell(
                      cellPopover.memberId,
                      cellPopover.day.day,
                      opt.code,
                      opt.code === '' ? false : true,
                      opt.code === '' || opt.code === 'Nİ' || opt.code === 'Yİ' || opt.code === 'R' || opt.code === 'B'
                        ? undefined
                        : currentPopoverCell?.areaId ?? (team.rules.workAreas?.[0]?.id || undefined)
                    );
                    setCellPopover(null);
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                    selected
                      ? 'bg-teal-50 text-teal-900 font-semibold border border-teal-200'
                      : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="text-[11px] text-slate-500 font-normal">{opt.desc}</span>
                </button>
              );
            })}
          </div>

          {currentPopoverCell &&
            currentPopoverCell.code !== '' &&
            currentPopoverCell.code !== 'Nİ' &&
            currentPopoverCell.code !== 'Yİ' &&
            currentPopoverCell.code !== 'R' &&
            currentPopoverCell.code !== 'B' &&
            (team.rules.workAreas?.length ?? 0) > 1 && (
              <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
                <div className="text-[11px] font-medium text-slate-600">Çalışma Alanı</div>
                <div className="flex flex-wrap gap-1">
                  {team.rules.workAreas.map((area) => {
                    const activeArea = currentPopoverCell.areaId === area.id;
                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => {
                          onUpdateCell(
                            cellPopover.memberId,
                            cellPopover.day.day,
                            currentPopoverCell.code,
                            Boolean(currentPopoverCell.locked),
                            area.id
                          );
                          setCellPopover(null);
                        }}
                        className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                          activeArea
                            ? 'bg-teal-700 text-white border-teal-700 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {area.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {currentPopoverCell && currentPopoverCell.code !== '' && (
            <div className="mt-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  onUpdateCell(
                    cellPopover.memberId,
                    cellPopover.day.day,
                    currentPopoverCell.code,
                    !currentPopoverCell.locked,
                    currentPopoverCell.areaId
                  );
                  setCellPopover(null);
                }}
                className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                {currentPopoverCell.locked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    Kilidi Kaldır
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Hücreyi Kilitle
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Per-day Dynamic Shift Override Modal */}
      {dayEditor && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4 no-print"
          onClick={() => setDayEditor(null)}
        >
          <div
            className="w-full max-w-sm bg-white border border-slate-200 rounded-lg shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {dayEditor.day.day} {monthLabel} · {dayEditor.day.weekdayFull}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bu güne özel vardiya kişi sayıları
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDayEditor(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {team.rules.shifts.map((s) => (
                <label key={s.id} className="block">
                  <span className="text-xs font-medium text-slate-700">
                    {s.name} ({s.code})
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={dayEditor.shiftCounts[s.id] ?? 0}
                    onChange={(e) =>
                      setDayEditor({
                        ...dayEditor,
                        shiftCounts: {
                          ...dayEditor.shiftCounts,
                          [s.id]: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </label>
              ))}
            </div>

            <div className="space-y-3 pt-1 border-t border-slate-100">
              <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer p-2.5 rounded-lg border border-amber-200 bg-amber-50/50">
                <input
                  type="checkbox"
                  checked={dayEditor.isAdminLeave}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    const nextCounts = { ...dayEditor.shiftCounts };
                    if (checked) {
                      for (const s of team.rules.shifts) {
                        nextCounts[s.id] = s.holidayCount;
                      }
                    } else if (!dayEditor.day.isWeekend) {
                      for (const s of team.rules.shifts) {
                        nextCounts[s.id] = s.weekdayCount;
                      }
                    }
                    setDayEditor({
                      ...dayEditor,
                      isAdminLeave: checked,
                      isHoliday: checked ? true : dayEditor.isHoliday && !dayEditor.day.isAdminLeave,
                      shiftCounts: nextCounts,
                      holidayName:
                        checked && !dayEditor.holidayName.trim()
                          ? 'İdari İzin'
                          : !checked && dayEditor.holidayName.trim() === 'İdari İzin'
                          ? ''
                          : dayEditor.holidayName,
                    });
                  }}
                  className="w-4 h-4 mt-0.5 rounded border-amber-400 text-teal-700 focus:ring-teal-600"
                />
                <span>
                  <strong className="font-semibold text-slate-900">İdari izin olarak işaretle</strong>
                  <span className="block text-[11px] text-slate-600 mt-0.5">
                    Bu gün resmi tatil sayılır ve girdiğiniz saat kadar aylık zorunlu çalışmadan düşülür.
                  </span>
                </span>
              </label>

              {dayEditor.isAdminLeave && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-800">
                      Bu gün kaç saat idari izin sayılsın?
                    </span>
                    <div className="relative mt-1.5">
                      <input
                        type="number"
                        min={0.5}
                        max={8}
                        step={0.5}
                        value={dayEditor.adminLeaveHours}
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          setDayEditor({
                            ...dayEditor,
                            adminLeaveHours: Number.isFinite(raw) ? raw : 8,
                          });
                        }}
                        className="w-full px-3 py-2 text-sm font-mono font-bold text-teal-900 tabular-nums bg-white border border-teal-300 rounded-lg pr-12 focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-teal-700">
                        saat
                      </span>
                    </div>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[3, 4, 5, 8].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setDayEditor({ ...dayEditor, adminLeaveHours: h })}
                        className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border transition-colors ${
                          dayEditor.adminLeaveHours === h
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {h}s
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!dayEditor.isAdminLeave && (
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dayEditor.isHoliday}
                    onChange={(e) => setDayEditor({ ...dayEditor, isHoliday: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Özel gün / bayram / tatil olarak işaretle</span>
                </label>
              )}

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Not (İsteğe bağlı)</span>
                <input
                  type="text"
                  value={dayEditor.holidayName}
                  onChange={(e) => setDayEditor({ ...dayEditor, holidayName: e.target.value })}
                  placeholder="Örn. Yoğun gün, İdari izin..."
                  className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </label>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              {dayEditor.day.hasOverride ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateDayOverride(dayEditor.day.day, null);
                    setDayEditor(null);
                  }}
                  className="text-xs text-rose-700 hover:text-rose-800 font-medium"
                >
                  Varsayılana Dön
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDayEditor(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={handleSaveDayEditor}
                  className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

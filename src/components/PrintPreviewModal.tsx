import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import { CalendarDay, FairnessSummary, MemberStats, MonthSchedule, Team } from '../types';
import { teamShortName, getCellDisplayInfo, getWorkAreaName, getWorkAreaShort, hourGapText } from '../utils/shifts';

interface PrintPreviewModalProps {
  team: Team;
  monthLabel: string;
  calendarDays: CalendarDay[];
  schedule: MonthSchedule;
  memberStats: MemberStats[];
  summary: FairnessSummary;
  onDownloadHtml: () => void;
  onDownloadCsv: () => void;
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  team,
  monthLabel,
  calendarDays,
  schedule,
  memberStats,
  summary,
  onDownloadHtml,
  onDownloadCsv,
  onClose,
}) => {
  const activeMembers = team.members.filter((m) => m.active && m.approvalStatus !== 'pending');
  const statsMap = new Map(memberStats.map((s) => [s.memberId, s]));

  const handleDirectPrint = () => {
    try {
      window.print();
    } catch {
      // Fallback gracefully if iframe blocks window.print
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1280px] max-h-[90vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden print:max-w-none print:max-h-none print:border-none print:shadow-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Action Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Yazdırma Önizleme — {monthLabel}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Önizleme penceresi tarayıcı yazdırma diyaloğunu engelliyorsa{' '}
              <strong>Yazdırılabilir Dosya İndir (.html)</strong> ile dosyayı açıp PDF veya yazıcıya gönderebilirsiniz.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV İndir
            </button>
            <button
              type="button"
              onClick={onDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Yazdırılabilir Dosya (.html)
            </button>
            <button
              type="button"
              onClick={handleDirectPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Yazdır
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Content */}
        <div className="flex-1 overflow-auto p-5 bg-slate-100/70 print:bg-white print:p-0 print:overflow-visible">
          <div className="bg-white border border-slate-200 rounded-lg p-5 print:border-none print:rounded-none print:p-0 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {team.name} — {monthLabel} Aylık Çalışma Çizelgesi
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                Zorunlu: {summary.mandatoryMonthlyHours}s · Fazla mesai farkı: {summary.spreadHours}s (Limit: {hourGapText(team.rules)}) · Ortalama: {summary.averageHours}s · Aktif çalışan: {summary.activeCount}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
              {team.rules.shifts.map((s) => (
                <span key={s.id}>
                  <strong className="font-mono text-slate-900">{teamShortName(s.id, team.rules.shifts, team.rules.shortNames) || '(boş hücre)'}</strong> {s.name} ({s.hours}s)
                </span>
              ))}
              <span>·</span>
              <span>
                <strong className="font-mono text-slate-600">Nİ</strong> Dinlenme
              </span>
              <span>·</span>
              <span>
                <strong className="font-mono text-amber-800">Yİ</strong> Yıllık İzin ({team.rules.annualLeaveHoursPerDay}s)
              </span>
              <span>·</span>
              <span>
                <strong className="font-mono text-rose-800">B</strong> Boşluk (0s)
              </span>
              {(team.rules.workAreas?.length ?? 0) > 1 && (
                <>
                  <span>·</span>
                  <span>
                    Alanlar:{' '}
                    {team.rules.workAreas.map((a) => (
                      <span key={a.id} className="mr-1.5">
                        <strong className="font-mono text-slate-800">{getWorkAreaShort(a.name)}</strong>={a.name}
                      </span>
                    ))}
                  </span>
                </>
              )}
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full border-collapse text-[10px] print-matrix-table">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-slate-300 text-left px-2 py-1.5 font-semibold text-slate-800 min-w-[130px]">
                      Ad Soyad
                    </th>
                    {calendarDays.map((d) => (
                      <th
                        key={d.day}
                        className={`border border-slate-300 px-0.5 py-1 text-center min-w-[24px] ${
                          d.isHoliday
                            ? 'bg-rose-50 text-rose-900'
                            : d.isWeekend
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-slate-50 text-slate-900'
                        }`}
                      >
                        <div className="font-mono font-bold leading-none">{d.day}</div>
                        <div className="text-[8px] font-medium text-slate-500 mt-0.5">
                          {d.weekdayShort}
                        </div>
                        {d.isAdminLeave && (
                          <div className="text-[7px] font-bold text-rose-700 leading-none mt-0.5">
                            İİ
                          </div>
                        )}
                      </th>
                    ))}
                    <th className="border border-slate-300 px-1.5 py-1 text-center">Nöb.</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">HS</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-right">Saat</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-right">Fark</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-right">Mesai</th>
                  </tr>
                </thead>
                <tbody>
                  {activeMembers.map((m) => {
                    const st = statsMap.get(m.id);
                    const diff = st?.diffFromAverage ?? 0;
                    const ot = st?.overtimeHours ?? 0;
                    return (
                      <tr key={m.id}>
                        <td className="border border-slate-300 px-2 py-1 font-medium text-slate-900 whitespace-nowrap">
                          {m.name}
                        </td>
                        {calendarDays.map((d) => {
                          const cell = schedule.cells[m.id]?.[d.day];
                          const code = cell?.code ?? '';
                          const info = getCellDisplayInfo(code, team.rules.shifts, team.rules.shortNames);
                          const isNonWork = d.isWeekend || d.isHoliday;
                          const workAreas = team.rules.workAreas ?? [];
                          const isWorkShift =
                            Boolean(code) && code !== 'Nİ' && code !== 'Yİ' && code !== 'R' && code !== 'B';
                          const areaName =
                            isWorkShift && workAreas.length > 1
                              ? getWorkAreaName(cell?.areaId, workAreas)
                              : '';
                          const areaShort = areaName ? getWorkAreaShort(areaName) : '';
                          return (
                            <td
                              key={d.day}
                              className={`border border-slate-300 text-center font-mono py-0.5 leading-tight ${
                                code
                                  ? info.toneClass
                                  : isNonWork
                                  ? 'bg-slate-50 text-slate-300'
                                  : 'bg-white text-slate-300'
                              }`}
                            >
                              <div>{info.short}</div>
                              {areaShort && (
                                <div className="text-[7px] font-sans opacity-75">{areaShort}</div>
                              )}
                            </td>
                          );
                        })}
                        <td className="border border-slate-300 text-center font-mono tabular-nums px-1">
                          {st?.totalNightShifts ?? 0}
                        </td>
                        <td className="border border-slate-300 text-center font-mono tabular-nums px-1">
                          {st?.weekendHolidayNightShifts ?? 0}
                        </td>
                        <td className="border border-slate-300 text-right font-mono font-semibold tabular-nums px-1.5">
                          {st?.totalHours ?? 0}
                        </td>
                        <td className="border border-slate-300 text-right font-mono tabular-nums px-1.5">
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                        <td className="border border-slate-300 text-right font-mono font-semibold tabular-nums px-1.5">
                          {ot > 0 ? `+${ot}s` : `${ot}s`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  {team.rules.shifts.map((s) => (
                    <tr key={s.id} className="bg-slate-50 font-mono text-[9px]">
                      <td className="border border-slate-300 px-2 py-1 font-sans font-semibold text-slate-700">
                        {s.name} ({s.code})
                      </td>
                      {calendarDays.map((d) => {
                        const actual = activeMembers.filter(
                          (m) => (schedule.cells[m.id]?.[d.day]?.code ?? '') === s.id
                        ).length;
                        const target = d.requiredCounts[s.id] ?? 0;
                        return (
                          <td
                            key={d.day}
                            className={`border border-slate-300 text-center tabular-nums py-1 ${
                              actual < target
                                ? 'text-rose-800 font-bold'
                                : target === 0
                                ? 'text-slate-300'
                                : 'text-emerald-800'
                            }`}
                          >
                            {actual}/{target}
                          </td>
                        );
                      })}
                      <td colSpan={5} className="border border-slate-300" />
                    </tr>
                  ))}
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

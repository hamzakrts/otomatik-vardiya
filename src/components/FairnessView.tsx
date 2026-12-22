import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpDown, CheckCircle2 } from 'lucide-react';
import { FairnessSummary, MemberStats, Team } from '../types';
import { hourGapLimit } from '../utils/shifts';

interface FairnessViewProps {
  team: Team;
  monthLabel: string;
  memberStats: MemberStats[];
  summary: FairnessSummary;
  onNavigateSettings: () => void;
}

type SortKey =
  | 'name'
  | 'totalHours'
  | 'totalNightShifts'
  | 'weekendHolidayNightShifts'
  | 'diffFromAverage'
  | 'overtimeHours';

export const FairnessView: React.FC<FairnessViewProps> = ({
  team,
  monthLabel,
  memberStats,
  summary,
  onNavigateSettings,
}) => {
  const gapLimit = hourGapLimit(team.rules);
  const [sortKey, setSortKey] = useState<SortKey>('totalHours');
  const [sortDesc, setSortDesc] = useState(true);

  const sortedStats = useMemo(() => {
    return [...memberStats].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortDesc ? valB.localeCompare(valA, 'tr') : valA.localeCompare(valB, 'tr');
      }
      return sortDesc ? Number(valB) - Number(valA) : Number(valA) - Number(valB);
    });
  }, [memberStats, sortKey, sortDesc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDesc((d) => !d);
    else {
      setSortKey(key);
      setSortDesc(key !== 'name');
    }
  };

  const chartMax = useMemo(() => {
    const raw = Math.max(
      summary.maxHours,
      summary.minHours + gapLimit,
      ...memberStats.map((s) => s.totalHours),
      160
    );
    return Math.ceil(raw / 20) * 20;
  }, [summary, gapLimit, memberStats]);

  const bandStartPct = (summary.minHours / chartMax) * 100;
  const bandWidthPct = Math.min(100 - bandStartPct, (gapLimit / chartMax) * 100);
  const avgPct = (summary.averageHours / chartMax) * 100;

  return (
    <div className="space-y-6">
      {/* Compliance Summary */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {summary.isGapCompliant ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
            )}
            <h2 className="text-lg font-semibold text-slate-900">
              {monthLabel} Çalışma Saati ve Nöbet Adaleti
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Saat farkı{' '}
            <strong
              className={`font-mono tabular-nums ${
                summary.isGapCompliant ? 'text-emerald-800' : 'text-rose-800'
              }`}
            >
              {summary.spreadHours} saat
            </strong>{' '}
            (Sınır: en fazla <strong className="font-mono">{gapLimit} saat</strong>).
            Yıllık izin ve rapor hafta içi {team.rules.annualLeaveHoursPerDay}s sayılır; hafta sonu ve resmî tatile denk gelen izin günleri 0s (boş gün) sayılır. Boşluk günleri 0s.
          </p>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 text-left sm:text-right">
          <div>
            <div className="text-xs text-slate-500">Zorunlu Saat</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-teal-800">
              {summary.mandatoryMonthlyHours}s
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">En Düşük</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900">
              {summary.minHours}s
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Ortalama</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900">
              {summary.averageHours}s
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">En Yüksek</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900">
              {summary.maxHours}s
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Band Chart */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Kişi Bazlı Aylık Saat Dağılımı
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Açık yeşil şerit +{gapLimit} saatlik izin verilen adalet bandını gösterir.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateSettings}
            className="text-xs font-medium text-teal-700 hover:text-teal-800"
          >
            Vardiya ve kural ayarları
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center">
            <div className="w-24 sm:w-40 shrink-0" />
            <div className="flex-1 flex justify-between text-[10px] font-mono tabular-nums text-slate-400 px-0.5">
              <span>0s</span>
              <span className="hidden sm:inline">{Math.round(chartMax * 0.25)}s</span>
              <span>{Math.round(chartMax * 0.5)}s</span>
              <span className="hidden sm:inline">{Math.round(chartMax * 0.75)}s</span>
              <span>{chartMax}s</span>
            </div>
            <div className="w-14 sm:w-20 shrink-0" />
          </div>

          <div className="space-y-2">
            {sortedStats.map((st) => {
              const pct = Math.min(100, (st.totalHours / chartMax) * 100);
              const inBand =
                st.blankOffDays > 0 || st.totalHours <= summary.minHours + gapLimit;

              return (
                <div key={st.memberId} className="flex items-center">
                  <div className="w-24 sm:w-40 shrink-0 pr-2 sm:pr-3 truncate">
                    <div className="text-xs font-medium text-slate-900 truncate">{st.name}</div>
                    {(st.annualLeaveDays > 0 || st.blankOffDays > 0) && (
                      <div className="text-[10px] text-slate-500 truncate">
                        {st.annualLeaveDays > 0 ? `${st.annualLeaveDays}g Yİ` : ''}
                        {st.annualLeaveDays > 0 && st.blankOffDays > 0 ? ' · ' : ''}
                        {st.blankOffDays > 0 ? `${st.blankOffDays}g boşluk` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 relative h-6 bg-slate-100/80 rounded overflow-hidden">
                    {summary.activeCount > 0 && (
                      <>
                        <div
                          className="absolute inset-y-0 bg-emerald-100/70 border-x border-emerald-300/60 pointer-events-none"
                          style={{ left: `${bandStartPct}%`, width: `${bandWidthPct}%` }}
                        />
                        <div
                          className="absolute inset-y-0 w-px bg-slate-500/70 pointer-events-none"
                          style={{ left: `${avgPct}%` }}
                        />
                      </>
                    )}
                    <div
                      className={`absolute inset-y-1 left-0 rounded-r transition-all duration-200 ${
                        st.blankOffDays > 0
                          ? 'bg-rose-400/80'
                          : inBand
                          ? 'bg-teal-700'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="w-14 sm:w-20 shrink-0 pl-2 sm:pl-3 text-right font-mono tabular-nums text-xs">
                    <span className="font-semibold text-slate-900">{st.totalHours}s</span>
                    <span className="block text-[10px] text-slate-500">
                      {st.diffFromAverage > 0 ? `+${st.diffFromAverage}s` : `${st.diffFromAverage}s`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Breakdown Table — Dynamic Shift Columns, NO Profession */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Detaylı Dağılım Tablosu</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="text-left px-4 py-2.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Ad Soyad <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                {team.rules.shifts.map((s) => (
                  <th key={s.id} className="text-right px-3 py-2.5 font-semibold whitespace-nowrap">
                    {s.name} ({s.code})
                  </th>
                ))}
                <th className="text-right px-3 py-2.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('weekendHolidayNightShifts')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    HS/Bayram <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right px-3 py-2.5 font-semibold">Cuma</th>
                <th className="text-right px-3 py-2.5 font-semibold">Yİ / Boşluk</th>
                <th className="text-right px-3 py-2.5 font-semibold">Fiili</th>
                <th className="text-right px-3 py-2.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('totalHours')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Toplam <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right px-3 py-2.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('diffFromAverage')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Fark <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right px-4 py-2.5 font-semibold text-teal-800 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('overtimeHours')}
                    className="inline-flex items-center gap-1 hover:text-teal-950"
                  >
                    Fazla Mesai <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {sortedStats.map((st) => {
                const isOverCap =
                  st.blankOffDays === 0 && st.totalHours > summary.minHours + gapLimit;

                return (
                  <tr key={st.memberId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{st.name}</td>
                    {team.rules.shifts.map((s) => (
                      <td
                        key={s.id}
                        className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700"
                      >
                        {st.countsByShift[s.id] ?? 0}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-indigo-800 font-medium">
                      {st.weekendHolidayNightShifts}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {st.fridayNightShifts}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      <span className="text-amber-800">{st.annualLeaveDays}g</span>
                      {' / '}
                      <span className="text-rose-800">{st.blankOffDays}g</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {st.workedHours}s
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono tabular-nums font-semibold ${
                        isOverCap ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {st.totalHours}s
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                        isOverCap ? 'text-rose-700 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {st.diffFromAverage > 0 ? `+${st.diffFromAverage}s` : `${st.diffFromAverage}s`}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        st.overtimeHours > 0
                          ? 'text-teal-800'
                          : st.overtimeHours < 0
                          ? 'text-rose-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {st.overtimeHours > 0 ? `+${st.overtimeHours}s` : `${st.overtimeHours}s`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Work Area Distribution Fairness Table (only shown when multiple areas configured) */}
      {(team.rules.workAreas?.length ?? 0) > 1 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Çalışma Alanı Dağılımı
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Her çalışanın farklı alanlara kaç kez görevlendirildiği burada dengeli olarak takip edilir.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="text-left px-4 py-2.5 font-semibold">Ad Soyad</th>
                  {team.rules.workAreas.map((area) => (
                    <th key={area.id} className="text-right px-3 py-2.5 font-semibold whitespace-nowrap">
                      {area.name}
                    </th>
                  ))}
                  <th className="text-right px-4 py-2.5 font-semibold text-slate-800">Toplam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {sortedStats.map((st) => {
                  const counts = st.areaCounts ?? {};
                  const totalAssigned = team.rules.workAreas.reduce(
                    (acc, a) => acc + (counts[a.id] ?? 0),
                    0
                  );
                  return (
                    <tr key={st.memberId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-medium text-slate-900">{st.name}</td>
                      {team.rules.workAreas.map((area) => (
                        <td
                          key={area.id}
                          className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700"
                        >
                          {counts[area.id] ?? 0}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-teal-900">
                        {totalAssigned}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

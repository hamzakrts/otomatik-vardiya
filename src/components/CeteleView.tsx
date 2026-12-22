import React, { useMemo, useState } from 'react';
import { ClipboardList, Lock, Star } from 'lucide-react';
import { Team, UserAccount } from '../types';
import { buildCeteleReport, CeteleAccessError, TallyRow } from '../utils/cetele';
import { formatDateTR, WEEKDAY_FULL_TR, WEEKDAY_SHORT_TR } from '../utils/calendar';

interface CeteleViewProps {
  team: Team;
  viewer: UserAccount;
  monthKey: string;
}

const TallyTable: React.FC<{ title: string; subtitle: string; rows: TallyRow[]; empty: boolean }> = ({ title, subtitle, rows, empty }) => (
  <section className="bg-white border border-slate-200 rounded-xl">
    <header className="px-4 py-3 border-b border-slate-100">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500">{subtitle}</p>
    </header>
    {empty ? (
      <p className="px-4 py-6 text-xs text-slate-500">Bu dönem için kayıtlı çizelge yok.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-xs">
          <thead className="text-slate-500 bg-slate-50/60">
            <tr>
              <th className="py-2 px-3 text-left font-medium">Kişi</th>
              <th className="py-2 px-2 text-right font-medium" title="Yıllık izinli veya raporlu hafta sonu/tatil günü">İzinli h.sonu</th>
              <th className="py-2 px-2 text-right font-medium" title="İzinli, raporlu veya boşlukta olmadığı hafta sonu/tatil günü">Müsait h.sonu</th>
              <th className="py-2 px-2 text-right font-medium">Tutulan h.sonu</th>
              <th className="py-2 px-2 text-right font-medium" title="Tutulan / müsait">Oran</th>
              <th className="py-2 px-3 text-right font-medium" title="Tutulan - müsaitliğe göre adil pay (eksi: eksik tuttu, sonraki çizelgede önceliklidir)">Fark</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums text-slate-800">
            {rows.map((r) => (
              <tr key={r.memberId} className="border-t border-slate-100">
                <td className="py-1.5 px-3 font-sans">{r.name}</td>
                <td className="py-1.5 px-2 text-right">{r.leaveWeekends}</td>
                <td className="py-1.5 px-2 text-right">{r.availableWeekends}</td>
                <td className="py-1.5 px-2 text-right">{r.weekendDuties}</td>
                <td className="py-1.5 px-2 text-right">{r.ratio === null ? '—' : `%${Math.round(r.ratio * 100)}`}</td>
                <td
                  className={`py-1.5 px-3 text-right font-semibold ${
                    r.diff <= -1 ? 'text-rose-700' : r.diff >= 1 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {r.diff > 0 ? `+${r.diff}` : r.diff}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

/** Manager-only tally. The report builder itself refuses non-manager viewers. */
export const CeteleView: React.FC<CeteleViewProps> = ({ team, viewer, monthKey }) => {
  const [weekday, setWeekday] = useState<number | null>(null);
  const [specialDate, setSpecialDate] = useState<string | null>(null);

  const result = useMemo(() => {
    try {
      return { report: buildCeteleReport(team, viewer, monthKey), error: '' };
    } catch (err) {
      return { report: null, error: err instanceof CeteleAccessError ? err.message : (err as Error).message };
    }
  }, [team, viewer, monthKey]);

  if (!result.report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-center gap-2 text-sm text-slate-600">
        <Lock className="w-4 h-4" /> {result.error}
      </div>
    );
  }
  const report = result.report;

  const weekdayRows =
    weekday === null
      ? []
      : [...report.thisYear.rows]
          .map((r) => ({ name: r.name, id: r.memberId, count: r.weekdayCounts[weekday] }))
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr'));
  const special = report.specialDays.find((s) => s.dateStr === specialDate) ?? null;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2">
        <ClipboardList className="w-5 h-5 text-teal-700 mt-0.5" />
        <div>
          <h2 className="text-base font-semibold text-slate-900">Çetele</h2>
          <p className="text-xs text-slate-500">
            Yalnızca yönetici görür. Otomatik dağıtım, buradaki hafta sonu farkını ve özel gün sayılarını dikkate alarak eksik
            tutanlara öncelik verir.
          </p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Haftanın günleri</h3>
          <p className="text-xs text-slate-500">
            Bir güne dokunun: {report.thisYear.year} başından bugüne ({formatDateTR(report.thisYear.cutoff)}) o gün kimin kaç kez çalıştığı listelenir.
          </p>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAY_SHORT_TR.map((w, i) => (
            <button
              key={w}
              type="button"
              onClick={() => setWeekday(weekday === i ? null : i)}
              aria-pressed={weekday === i}
              className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                weekday === i ? 'bg-teal-700 text-white border-teal-700' : i >= 5 ? 'bg-rose-50/60 border-rose-100 text-rose-900' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
        {weekday !== null && (
          <div>
            <div className="text-xs font-medium text-slate-700 mb-1">{WEEKDAY_FULL_TR[weekday]} günleri çalışma sayısı</div>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-0.5 text-xs">
              {weekdayRows.map((r) => (
                <li key={r.id} className="flex justify-between border-b border-slate-100 py-1">
                  <span className="text-slate-800">{r.name}</span>
                  <span className="font-mono tabular-nums font-semibold">{r.count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <TallyTable
          title={`Geçen ay · ${report.lastMonth.label}`}
          subtitle="Hafta sonu ve resmî tatil günleri; nöbet = gece vardiyası (gece vardiyası yoksa tüm vardiyalar)."
          rows={report.lastMonth.rows}
          empty={!report.lastMonth.hasData}
        />
        <TallyTable
          title={`Bu yıl · ${report.thisYear.label}`}
          subtitle={`${report.thisYear.monthsUsed} aylık kayıt. Fark: tutulan − müsait güne göre adil pay.`}
          rows={report.thisYear.rows}
          empty={report.thisYear.monthsUsed === 0}
        />
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-start gap-2">
          <Star className="w-4 h-4 text-amber-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Özel günler · {report.thisYear.year}</h3>
            <p className="text-xs text-slate-500">14 Şubat ve tüm resmî tatiller. Bir güne dokunun, o gün çalışanlar listelensin.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {report.specialDays.map((s) => (
            <button
              key={s.dateStr}
              type="button"
              onClick={() => setSpecialDate(specialDate === s.dateStr ? null : s.dateStr)}
              aria-pressed={specialDate === s.dateStr}
              title={s.name}
              className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                specialDate === s.dateStr
                  ? 'bg-teal-700 text-white border-teal-700'
                  : s.kind === 'special'
                  ? 'bg-pink-50 border-pink-200 text-pink-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {formatDateTR(s.dateStr).slice(0, 5)}
              <span className="ml-1 opacity-80">{s.name.length > 22 ? `${s.name.slice(0, 22)}…` : s.name}</span>
            </button>
          ))}
        </div>
        {special && (
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
            <div className="font-semibold text-slate-900">
              {formatDateTR(special.dateStr)} · {special.name}
              {special.halfDay ? ' (yarım gün)' : ''}
            </div>
            {!special.hasSchedule ? (
              <p className="text-slate-500 mt-1">Bu ay için kayıtlı çizelge yok.</p>
            ) : special.workers.length === 0 ? (
              <p className="text-slate-500 mt-1">Bu gün çalışan yok.</p>
            ) : (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {special.workers.map((w) => (
                  <li key={w.memberId} className="px-2 py-0.5 rounded-md bg-white border border-slate-200">
                    {w.name} <span className="font-mono text-slate-500">{w.shortLabel}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

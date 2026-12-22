import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { WeekendBalanceReport } from '../types';

interface BalanceReportCardProps {
  report: WeekendBalanceReport;
}

/** Weekend balance badge + notes from the last automatic generation (manager only). */
export const BalanceReportCard: React.FC<BalanceReportCardProps> = ({ report }) => {
  const [open, setOpen] = useState(false);
  const notes = [...report.zeroNotes, ...report.assignmentNotes];
  const ok = report.withinOne;

  return (
    <section className={`rounded-xl border no-print ${ok ? 'bg-emerald-50/60 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 flex-wrap min-w-0">
          {ok ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              ok ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
            }`}
          >
            {ok ? 'Hafta sonu dengesi ±1 içinde' : `Hafta sonu farkı ${report.spread} · açık sonraki aya devredildi`}
          </span>
          {report.balance && (
            <span className="text-xs text-slate-700" data-testid="team-balance-spread">
              Fark: nöbet {report.balance.dutySpread} · mesai {report.balance.mesaiSpread} · günaşırı {report.balance.alternateSpread}
              {typeof report.balance.overtimeSpread === 'number' ? ` · fazla mesai ${String(report.balance.overtimeSpread).replace('.', ',')} sa` : ''}
              {typeof report.balance.overtimeRung === 'number' ? ` (basamak ${report.balance.overtimeRung} sa${report.balance.overtimeLimit ? ` / sınır ${report.balance.overtimeLimit} sa` : ' / otomatik'})` : ''}
              {(report.balance.belowOwed ?? 0) > 0 ? ` · zorunlu saatin altında ${report.balance.belowOwed} kişi` : ''}
              {report.balance.offViolations > 0 ? ` · boş gün sınırı aşımı ${report.balance.offViolations}` : ''}
              <span className="text-slate-500"> (zorunlu saate göre)</span>
            </span>
          )}
          {notes.length > 0 && <span className="text-xs text-slate-600">{notes.length} not</span>}
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
      </button>

      {open && (
        <div className="px-4 pb-3 space-y-3 text-xs">
          <p className="text-slate-600">
            Hedef, her kişinin izinli/raporlu olmadığı (müsait) hafta sonu ve tatil günü sayısına göre hesaplanır; önceki aylardan
            devreden açık da eklenir. Fark 1 tutturulamazsa çizelge yine oluşturulur, açık sonraki ayların dengesine aktarılır.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-1 pr-2 font-medium">Kişi</th>
                  <th className="py-1 px-2 font-medium text-right">Müsait g.</th>
                  <th className="py-1 px-2 font-medium text-right">Tutulan</th>
                  <th className="py-1 px-2 font-medium text-right">Hedef</th>
                  <th className="py-1 pl-2 font-medium text-right">Devir</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums text-slate-800">
                {report.rows.map((r) => (
                  <tr key={r.memberId} className="border-t border-black/5">
                    <td className="py-1 pr-2 font-sans">{r.name}</td>
                    <td className="py-1 px-2 text-right">{r.available}</td>
                    <td className={`py-1 px-2 text-right ${r.duties === 0 && r.available > 0 ? 'text-rose-700 font-semibold' : ''}`}>{r.duties}</td>
                    <td className="py-1 px-2 text-right">{r.expected}</td>
                    <td className="py-1 pl-2 text-right">{r.carryIn > 0 ? `+${r.carryIn}` : r.carryIn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.people && report.people.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left" data-testid="team-person-balance">
                <thead className="text-slate-500">
                  <tr>
                    <th className="py-1 pr-2 font-medium">Kişi</th>
                    <th className="py-1 px-2 font-medium text-right">Nöbet</th>
                    <th className="py-1 px-2 font-medium text-right">Mesai</th>
                    <th className="py-1 px-2 font-medium text-right">Günaşırı</th>
                    <th className="py-1 pl-2 font-medium">Not</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums text-slate-800">
                  {report.people.map((r) => (
                    <tr key={r.memberId} className={`border-t border-black/5 ${r.note ? 'bg-amber-100/60' : ''}`}>
                      <td className="py-1 pr-2 font-sans">{r.name}</td>
                      <td className="py-1 px-2 text-right">{r.duty}</td>
                      <td className="py-1 px-2 text-right">{r.mesai}</td>
                      <td className="py-1 px-2 text-right">{r.alternate}</td>
                      <td className="py-1 pl-2 font-sans text-amber-900">{r.note ? `Dengesiz: ${r.note}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {notes.length > 0 && (
            <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
              {notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};

import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

/**
 * The three hour columns beside each person, the same on Hızlı Liste and the team
 * schedule (screen, print, PDF, CSV): owed hours after izin / rapor, worked shift hours,
 * and overtime = worked − owed.
 */
export const HOURS_HEAD = ['Zorunlu', 'Çalışılan', 'Fazla Mesai'] as const;

export const formatHours = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
export const formatOvertime = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : ''}${formatHours(r)}`;
};
export const overtimeTitle = (name: string, worked: number, required: number, ot: number) =>
  `${name}: ${formatHours(worked)} − ${formatHours(required)} = ${formatOvertime(ot)} sa${ot < 0 ? ' (zorunlu saatin altında)' : ''}`;
/** Tone of the overtime cell: above owed amber, below owed rose (warning), even green. */
export const overtimeTone = (ot: number) =>
  ot > 0 ? 'text-amber-800 bg-amber-50' : ot < 0 ? 'text-rose-700 bg-rose-50' : 'text-emerald-700 bg-emerald-50';
/** Inline colours of the same tones, for printouts and the downloadable page. */
export const overtimeInline = (ot: number) =>
  ot > 0 ? 'color:#92400e;background:#fffbeb;' : ot < 0 ? 'color:#be123c;background:#fff1f2;' : 'color:#047857;background:#ecfdf5;';

// Fixed widths (Fazla Mesai is the widest title), so sticky offsets line up exactly.
const COL_W = ['min-w-[3.75rem] w-[3.75rem] max-w-[3.75rem]', 'min-w-[3.75rem] w-[3.75rem] max-w-[3.75rem]', 'min-w-[4.75rem] w-[4.75rem] max-w-[4.75rem]'].map(
  (w) => `${w} print-hours box-border`
);
// sticky offsets on wide screens: Zorunlu | Çalışılan | Fazla Mesai at the right edge
const STICKY = ['md:sticky md:right-[8.5rem]', 'md:sticky md:right-[4.75rem]', 'md:sticky md:right-0'];

export const HoursSummaryHead: React.FC<{ sticky?: boolean; className?: string }> = ({ sticky, className }) => (
  <>
    {HOURS_HEAD.map((h, i) => (
      <th
        key={h}
        scope="col"
        title={i === 0 ? 'Zorunlu mesai: hafta içi günler, izin ve rapor günleri düşülür' : i === 1 ? 'Çalışılan vardiya saatleri' : 'Fazla Mesai = Çalışılan − Zorunlu'}
        className={`${COL_W[i]} ${sticky ? `${STICKY[i]} md:z-20` : ''} bg-slate-100 px-1.5 py-1.5 text-[11px] font-semibold text-slate-700 border-b border-l border-slate-200 text-center whitespace-nowrap ${
          className ?? ''
        }`}
        data-hours-col={h}
      >
        {h}
      </th>
    ))}
  </>
);

export const HoursSummaryCells: React.FC<{
  name: string;
  required: number;
  worked: number;
  overtime: number;
  sticky?: boolean;
}> = ({ name, required, worked, overtime, sticky }) => (
  <>
    <td className={`${COL_W[0]} ${sticky ? `${STICKY[0]} md:z-10` : ''} px-1.5 py-1 text-center text-[12px] font-mono tabular-nums border-b border-l border-slate-100 bg-slate-50 whitespace-nowrap`} data-hours="required">
      {formatHours(required)}
    </td>
    <td className={`${COL_W[1]} ${sticky ? `${STICKY[1]} md:z-10` : ''} px-1.5 py-1 text-center text-[12px] font-mono tabular-nums border-b border-l border-slate-100 bg-slate-50 whitespace-nowrap`} data-hours="worked">
      {formatHours(worked)}
    </td>
    <td
      className={`${COL_W[2]} ${sticky ? `${STICKY[2]} md:z-10` : ''} px-1.5 py-1 text-center text-[12px] font-mono tabular-nums font-semibold border-b border-l border-slate-100 whitespace-nowrap ${overtimeTone(overtime)}`}
      title={overtimeTitle(name, worked, required, overtime)}
      data-hours="overtime"
    >
      {formatOvertime(overtime)}
    </td>
  </>
);

const DETAIL_KEY = 'ov_summary_details_v1';

/** "Ayrıntılı özet" on / off, remembered on this device (shared by both screens). */
export function useSummaryDetails(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DETAIL_KEY) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(DETAIL_KEY, on ? '1' : '0');
    } catch {
      /* private mode */
    }
  }, [on]);
  return [on, setOn];
}

export const SummaryDetailToggle: React.FC<{ on: boolean; onChange: (v: boolean) => void; testId: string }> = ({ on, onChange, testId }) => (
  <button
    type="button"
    aria-expanded={on}
    onClick={() => onChange(!on)}
    data-testid={testId}
    className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:underline no-print"
    title="Vardiya, nöbet, izin, rapor ve hafta sonu sayılarını sütun olarak gösterir"
  >
    {on ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
    Ayrıntılı özet {on ? '(açık)' : '(kapalı)'}
  </button>
);

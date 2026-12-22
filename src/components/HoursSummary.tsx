import React from 'react';
import { HOURS_COLUMNS, formatHours, formatOvertime, type HoursRow } from '../utils/summaryColumns';

/**
 * The three hour columns beside each person, the same on Hızlı Liste and the team
 * schedule (screen, print, PDF, CSV): owed hours after izin / rapor, worked shift hours,
 * and overtime = worked − owed.
 */
export { HOURS_COLUMNS, HOURS_HEAD, formatHours, formatOvertime, hoursRowOf } from '../utils/summaryColumns';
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

/** Header cells of HOURS_COLUMNS (screen and print preview use this same component). */
export const HoursSummaryHead: React.FC<{ sticky?: boolean; className?: string }> = ({ sticky, className }) => (
  <>
    {HOURS_COLUMNS.map((col, i) => (
      <th
        key={col.key}
        scope="col"
        title={col.title}
        className={`${COL_W[i]} ${sticky ? `${STICKY[i]} md:z-20` : ''} bg-slate-100 px-1.5 py-1.5 text-[11px] font-semibold text-slate-700 border-b border-l border-slate-200 text-center whitespace-nowrap ${
          className ?? ''
        }`}
        data-hours-col={col.label}
      >
        {col.label}
      </th>
    ))}
  </>
);

/** Value cells of HOURS_COLUMNS for one person. */
export const HoursSummaryCells: React.FC<HoursRow & { name: string; sticky?: boolean; className?: string }> = ({
  name,
  sticky,
  className,
  ...row
}) => (
  <>
    {HOURS_COLUMNS.map((col, i) => {
      const ot = col.key === 'overtime';
      return (
        <td
          key={col.key}
          className={`${COL_W[i]} ${sticky ? `${STICKY[i]} md:z-10` : ''} px-1.5 py-1 text-center text-[12px] font-mono tabular-nums border-b border-l border-slate-100 whitespace-nowrap ${
            ot ? `font-semibold ${overtimeTone(row.overtime)}` : 'bg-slate-50'
          } ${className ?? ''}`}
          title={ot ? overtimeTitle(name, row.worked, row.required, row.overtime) : undefined}
          data-hours={col.key}
        >
          {col.text(row)}
        </td>
      );
    })}
  </>
);

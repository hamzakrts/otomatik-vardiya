import type { MemberStats } from '../types';

/**
 * The single list of summary columns beside each person. The screen (Hızlı Liste and
 * the team schedule), the print preview, the downloadable PDF page and the CSV all map
 * over this list, so they always show the same three columns in the same order.
 * No other per-person count (vardiya, nöbet, mesai, günaşırı, izin, rapor, h.sonu)
 * is rendered in any output.
 */
export interface HoursRow {
  /** Owed hours after izin / rapor */
  required: number;
  /** Shift hours worked */
  worked: number;
  /** worked − required */
  overtime: number;
}

export const formatHours = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
export const formatOvertime = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : ''}${formatHours(r)}`;
};

export interface HoursColumn {
  key: keyof HoursRow;
  label: string;
  title: string;
  text: (r: HoursRow) => string;
}

export const HOURS_COLUMNS: readonly HoursColumn[] = [
  { key: 'required', label: 'Zorunlu', title: 'Zorunlu mesai: hafta içi günler, izin ve rapor günleri düşülür', text: (r) => formatHours(r.required) },
  { key: 'worked', label: 'Çalışılan', title: 'Çalışılan vardiya saatleri', text: (r) => formatHours(r.worked) },
  { key: 'overtime', label: 'Fazla Mesai', title: 'Fazla Mesai = Çalışılan − Zorunlu', text: (r) => formatOvertime(r.overtime) },
];

export const HOURS_HEAD = HOURS_COLUMNS.map((c) => c.label);

/** Team stats → the three values (same formula as Hızlı Liste's summary). */
export const hoursRowOf = (st?: Pick<MemberStats, 'requiredHours' | 'workedHours' | 'overtimeHours'>): HoursRow => ({
  required: st?.requiredHours ?? 0,
  worked: st?.workedHours ?? 0,
  overtime: st?.overtimeHours ?? 0,
});

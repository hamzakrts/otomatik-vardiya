import React, { useMemo, useState } from 'react';
import { CalendarCheck, ChevronDown, ChevronUp, Trash2, UserCheck } from 'lucide-react';
import { CalendarDay, TeamMember } from '../types';

interface DayAssignmentPanelProps {
  calendarDays: CalendarDay[];
  members: TeamMember[];
  assignments: Record<number, string[]>;
  onChange: (next: Record<number, string[]>) => void;
}

/**
 * Manager tool: pick several days, pick people, and only those people get shifts on those days
 * when the schedule is generated. Conflicts are reported as notes; nothing is locked.
 */
export const DayAssignmentPanel: React.FC<DayAssignmentPanelProps> = ({
  calendarDays,
  members,
  assignments,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedDays, setSelectedDays] = useState<Set<number>>(new Set());
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set());

  const activeMembers = useMemo(
    () => members.filter((m) => m.active && m.approvalStatus !== 'pending'),
    [members]
  );
  const nameOf = useMemo(() => new Map(members.map((m) => [m.id, m.name])), [members]);
  const assignedDays = Object.keys(assignments)
    .map(Number)
    .filter((d) => (assignments[d] ?? []).length > 0)
    .sort((a, b) => a - b);

  const toggleDay = (d: number) =>
    setSelectedDays((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  const toggleMember = (id: string) =>
    setSelectedMembers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const applyToSelected = () => {
    if (selectedDays.size === 0 || selectedMembers.size === 0) return;
    const next = { ...assignments };
    for (const d of selectedDays) next[d] = [...selectedMembers];
    onChange(next);
    setSelectedDays(new Set());
  };
  const clearSelected = () => {
    if (selectedDays.size === 0) return;
    const next = { ...assignments };
    for (const d of selectedDays) delete next[d];
    onChange(next);
    setSelectedDays(new Set());
  };
  const removeDay = (d: number) => {
    const next = { ...assignments };
    delete next[d];
    onChange(next);
  };
  const loadDay = (d: number) => {
    setSelectedDays(new Set([d]));
    setSelectedMembers(new Set(assignments[d] ?? []));
    setOpen(true);
  };

  const firstWeekday = calendarDays[0]?.weekdayIndex ?? 0;

  return (
    <section className="bg-white border border-slate-200 rounded-xl no-print">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0">
          <CalendarCheck className="w-4 h-4 text-teal-700 shrink-0" />
          <span className="text-sm font-semibold text-slate-900">Seçili Gün Ataması</span>
          <span className="text-xs text-slate-500 truncate">
            {assignedDays.length > 0 ? `${assignedDays.length} günde özel liste` : 'Belirli günlerde yalnızca seçtiğiniz kişiler çalışsın'}
          </span>
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-100 pt-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <div className="text-xs font-medium text-slate-700 mb-1.5">1. Günleri seçin ({selectedDays.size})</div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((w) => (
                  <div key={w} className="text-[10px] font-semibold text-slate-400">
                    {w}
                  </div>
                ))}
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <div key={`pad-${i}`} />
                ))}
                {calendarDays.map((d) => {
                  const selected = selectedDays.has(d.day);
                  const hasList = (assignments[d.day] ?? []).length > 0;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => toggleDay(d.day)}
                      aria-pressed={selected}
                      title={d.holidayName ?? d.weekdayFull}
                      className={`relative h-9 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                        selected
                          ? 'bg-teal-700 text-white border-teal-700'
                          : d.isWeekend || d.isHoliday
                          ? 'bg-rose-50/60 text-rose-900 border-rose-100 hover:border-teal-400'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-teal-400'
                      }`}
                    >
                      {d.day}
                      {hasList && !selected && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-teal-600" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-700">2. Çalışacak kişileri seçin ({selectedMembers.size})</span>
                <span className="flex gap-2 text-[11px]">
                  <button type="button" className="text-teal-700 hover:underline" onClick={() => setSelectedMembers(new Set(activeMembers.map((m) => m.id)))}>
                    Tümü
                  </button>
                  <button type="button" className="text-slate-500 hover:underline" onClick={() => setSelectedMembers(new Set())}>
                    Temizle
                  </button>
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                {activeMembers.map((m) => (
                  <label key={m.id} className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-800 cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={selectedMembers.has(m.id)}
                      onChange={() => toggleMember(m.id)}
                      className="accent-teal-700"
                    />
                    <span className="truncate">{m.name}</span>
                    {m.exemptFromNight && <span className="ml-auto text-[10px] text-slate-400">gece muaf</span>}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyToSelected}
              disabled={selectedDays.size === 0 || selectedMembers.size === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Seçili günlere listeyi uygula
            </button>
            <button
              type="button"
              onClick={clearSelected}
              disabled={selectedDays.size === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg"
            >
              Seçili günlerdeki listeyi kaldır
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Liste yalnızca “Otomatik Dağıt” ile oluşturulan çizelgeye uygulanır. Listedeki kişi izinli/raporluysa ya da kişi sayısı yetmezse
            çizelge kilitlenmez; planlama uyarısı olarak not düşülür. Onaylı talepler listeden önce gelir.
          </p>

          {assignedDays.length > 0 && (
            <ul className="space-y-1">
              {assignedDays.map((d) => {
                const day = calendarDays.find((x) => x.day === d);
                return (
                  <li key={d} className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-1.5">
                    <button type="button" onClick={() => loadDay(d)} className="font-mono font-semibold text-teal-800 hover:underline shrink-0">
                      {d} {day?.weekdayShort ?? ''}
                    </button>
                    <span className="flex-1 min-w-0">{(assignments[d] ?? []).map((id) => nameOf.get(id) ?? '—').join(', ')}</span>
                    <button type="button" onClick={() => removeDay(d)} className="text-slate-400 hover:text-rose-700" aria-label={`${d}. gün listesini kaldır`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};

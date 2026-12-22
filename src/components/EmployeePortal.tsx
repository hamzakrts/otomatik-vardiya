import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
  X,
} from 'lucide-react';
import {
  CalendarDay,
  MemberStats,
  MonthSchedule,
  RequestType,
  ShiftRequest,
  Team,
  UserAccount,
} from '../types';
import {
  buildMonthCalendar,
  computeMonthlyWorkHours,
  formatMonthLabel,
  formatShortDatesSummary,
  getNextMonthKey,
  getPrevMonthKey,
  parseMonthKey,
  WEEKDAY_SHORT_TR,
} from '../utils/calendar';
import { teamShortName, getCellDisplayInfo, getWorkAreaName, getWorkAreaShort } from '../utils/shifts';

interface EmployeePortalProps {
  user: UserAccount;
  team: Team;
  monthKey: string;
  monthLabel: string;
  calendarDays: CalendarDay[];
  schedule: MonthSchedule;
  memberStats: MemberStats[];
  isSchedulePublished: boolean;
  publishedAt?: string;
  onSubmitRequest: (req: Omit<ShiftRequest, 'id' | 'teamId' | 'createdAt' | 'status'>) => void;
  onDeleteRequest: (requestId: string) => void;
}

const REQUEST_TYPE_OPTIONS: {
  type: RequestType;
  label: string;
  desc: string;
  activeClass: string;
}[] = [
  {
    type: 'nobet',
    label: 'Nöbet',
    desc: 'Seçilen günlerde gece nöbeti tutma talebi',
    activeClass: 'border-teal-600 bg-teal-50 text-teal-950',
  },
  {
    type: 'bosluk',
    label: 'Boşluk',
    desc: 'Çalışılmayan boş gün (toplam saate 0s eklenir)',
    activeClass: 'border-rose-500 bg-rose-50 text-rose-950',
  },
  {
    type: 'yillik_izin',
    label: 'Yıllık İzin',
    desc: 'Yıllık izin (her gün 8 saat çalışmış sayılır)',
    activeClass: 'border-amber-500 bg-amber-50 text-amber-950',
  },
  {
    type: 'rapor',
    label: 'Rapor',
    desc: 'Sağlık raporu (her gün 8 saat çalışmış sayılır, ekipte paylaşılmaz)',
    activeClass: 'border-orange-500 bg-orange-50 text-orange-950',
  },
  {
    type: 'gunduz',
    label: 'Gündüz Çalışma',
    desc: 'Seçilen günlerde gündüz vardiyası tercihi',
    activeClass: 'border-sky-600 bg-sky-50 text-sky-950',
  },
];

export function getRequestTypeLabel(type: RequestType): { label: string; color: string } {
  switch (type) {
    case 'nobet':
      return { label: 'Nöbet', color: 'text-teal-800' };
    case 'bosluk':
      return { label: 'Boşluk', color: 'text-rose-800' };
    case 'yillik_izin':
      return { label: 'Yıllık İzin', color: 'text-amber-800' };
    case 'gunduz':
      return { label: 'Gündüz Çalışma', color: 'text-sky-800' };
    case 'rapor':
      return { label: 'Rapor', color: 'text-orange-800' };
  }
}

export const EmployeePortal: React.FC<EmployeePortalProps> = ({
  user,
  team,
  monthKey,
  monthLabel,
  calendarDays,
  schedule,
  memberStats,
  isSchedulePublished,
  publishedAt,
  onSubmitRequest,
  onDeleteRequest,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<'select' | 'choose'>('select');
  const [pickerMonthKey, setPickerMonthKey] = useState(monthKey);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<RequestType>('bosluk');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const myMemberId = user.memberId ?? team.members.find((m) => m.linkedUserId === user.id)?.id ?? '';
  const myStat = memberStats.find((s) => s.memberId === myMemberId);
  const { mandatoryHours } = useMemo(
    () => computeMonthlyWorkHours(calendarDays),
    [calendarDays]
  );

  const myRequests = useMemo(() => {
    return team.requests
      .filter((r) => r.memberId === myMemberId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [team.requests, myMemberId]);

  const canSeeTeamRequests = team.rules.shareRequestsWithTeam !== false;

  // When manager allows sharing, everyone sees all incoming & approved team requests (excluding rejected)
  const teamLeaveAndBlankRequests = useMemo(() => {
    if (!canSeeTeamRequests) return [];
    const memberNameMap = new Map(team.members.map((m) => [m.id, m.name]));
    return team.requests
      .filter((r) => r.status !== 'reddedildi')
      .map((r) => ({
        ...r,
        memberName: memberNameMap.get(r.memberId) ?? 'Ekip Üyesi',
        isMine: r.memberId === myMemberId,
      }))
      .sort((a, b) => {
        const aFirst = a.dates[0] ?? '';
        const bFirst = b.dates[0] ?? '';
        return aFirst.localeCompare(bFirst);
      });
  }, [canSeeTeamRequests, team.requests, team.members, myMemberId]);

  // Map YYYY-MM-DD -> count of OTHER teammates with leave/blank-off on that date
  const teammateLeaveByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!canSeeTeamRequests) return map;
    for (const r of teamLeaveAndBlankRequests) {
      if (r.isMine) continue;
      if (r.type !== 'yillik_izin' && r.type !== 'bosluk') continue;
      for (const d of r.dates) {
        const list = map.get(d) ?? [];
        const label = `${r.memberName} (${r.type === 'yillik_izin' ? 'Yİ' : 'Boşluk'})`;
        if (!list.includes(label)) list.push(label);
        map.set(d, list);
      }
    }
    return map;
  }, [canSeeTeamRequests, teamLeaveAndBlankRequests]);

  const pickerCalDays = useMemo(() => {
    const { year, monthIndex } = parseMonthKey(pickerMonthKey);
    const ov = team.schedules[pickerMonthKey]?.overrides ?? {};
    return buildMonthCalendar(year, monthIndex, team.rules, ov);
  }, [pickerMonthKey, team.rules, team.schedules]);

  // Leading empty cells for Monday-first calendar layout
  const leadingBlanks = pickerCalDays[0]?.weekdayIndex ?? 0;

  const existingRequestDateMap = useMemo(() => {
    const map = new Map<string, ShiftRequest>();
    for (const r of myRequests) {
      if (r.status === 'reddedildi') continue;
      for (const d of r.dates) {
        map.set(d, r);
      }
    }
    return map;
  }, [myRequests]);

  const openRequestModal = () => {
    setPickerMonthKey(monthKey);
    setSelectedDates([]);
    setModalStep('select');
    setSelectedType('bosluk');
    setNote('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const toggleDate = (dateStr: string) => {
    setSelectedDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr].sort()
    );
  };

  const handleConfirmSelection = () => {
    if (selectedDates.length === 0) {
      setErrorMsg('Lütfen takvimden en az bir gün seçin.');
      return;
    }
    setErrorMsg('');
    setModalStep('choose');
  };

  const handleSubmit = () => {
    if (!myMemberId || selectedDates.length === 0) return;
    onSubmitRequest({
      memberId: myMemberId,
      type: selectedType,
      dates: [...selectedDates].sort(),
      note: note.trim() || undefined,
    });
    setModalOpen(false);
  };

  const activeMembers = team.members.filter((m) => m.active && m.approvalStatus !== 'pending');
  const pendingCount = myRequests.filter((r) => r.status === 'bekliyor').length;

  return (
    <div className="space-y-6">
      {/* Top Employee Action Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Merhaba, {user.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {team.name} · {monthLabel} çizelgesi ve kişisel talepleriniz
          </p>
        </div>

        <button
          type="button"
          onClick={openRequestModal}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Takvimden Talep Oluştur</span>
        </button>
      </div>

      {/* Personal Monthly Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-3 md:grid-cols-4 divide-x divide-slate-200">
        <div className="hidden md:block px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">Bu Ay Toplam Saat</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {isSchedulePublished ? `${myStat?.totalHours ?? 0}s` : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {isSchedulePublished
              ? `Zorunlu: ${mandatoryHours}s · Mesai: ${
                  (myStat?.overtimeHours ?? 0) > 0
                    ? `+${myStat?.overtimeHours}s`
                    : `${myStat?.overtimeHours ?? 0}s`
                }`
              : `Aylık zorunlu: ${mandatoryHours}s`}
          </div>
        </div>
        <div className="px-3 md:px-5 py-3 md:py-3.5">
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Nöbet Sayım</div>
          <div className="mt-1 text-xl md:text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {isSchedulePublished ? myStat?.totalNightShifts ?? 0 : '—'}
          </div>
          <div className="text-[11px] md:text-xs text-slate-500 mt-0.5 tabular-nums">
            {isSchedulePublished
              ? `HS/Tatil: ${myStat?.weekendHolidayNightShifts ?? 0}`
              : 'Onay bekleniyor'}
          </div>
        </div>
        <div className="px-3 md:px-5 py-3 md:py-3.5">
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Yıllık / Boşluk</div>
          <div className="mt-1 text-xl md:text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {isSchedulePublished
              ? `${myStat?.annualLeaveDays ?? 0}g / ${myStat?.blankOffDays ?? 0}g`
              : '—'}
          </div>
          <div className="text-[11px] md:text-xs text-slate-500 mt-0.5">
            Yİ hafta içi {team.rules.annualLeaveHoursPerDay}s, h.sonu/tatil 0s · B 0s
          </div>
        </div>
        <div className="px-3 md:px-5 py-3 md:py-3.5">
          <div className="text-[11px] md:text-xs font-medium text-slate-500">Bekleyen</div>
          <div className="mt-1 text-xl md:text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {pendingCount}
          </div>
          <div className="text-[11px] md:text-xs text-slate-500 mt-0.5">
            Toplam {myRequests.length} talep
          </div>
        </div>
      </div>

      {/* Team Read-Only Monthly Schedule (NO profession shown anywhere!) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {monthLabel} Ekip Çalışma Çizelgesi
            </h3>
            {isSchedulePublished && publishedAt && (
              <p className="text-[11px] text-emerald-700 mt-0.5">
                Paylaşıldı · {new Date(publishedAt).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            )}
          </div>
          {isSchedulePublished && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              {team.rules.shifts.map((s) => (
                <span key={s.id}>
                  <strong className="font-mono text-slate-900">{teamShortName(s.id, team.rules.shifts, team.rules.shortNames) || '(boş hücre)'}</strong> {s.name} ({s.hours}s)
                </span>
              ))}
              <span>·</span>
              <span>
                <strong className="font-mono text-slate-500">Nİ</strong> Dinlenme
              </span>
              <span>·</span>
              <span>
                <strong className="font-mono text-amber-800">Yİ</strong> Yıllık İzin
              </span>
              <span>·</span>
              <span>
                <strong className="font-mono text-rose-800">B</strong> Boşluk
              </span>
            </div>
          )}
        </div>

        {!isSchedulePublished ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-800">
              {monthLabel} çalışma çizelgesi henüz paylaşılmadı.
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Yöneticiniz çizelgeyi hazırlayıp <strong>Çalışanlarla Paylaş</strong> dediğinde burada görüntülenecektir. Bu sürede takvimden izin veya nöbet talebinizi gönderebilirsiniz.
            </p>
          </div>
        ) : (
        <>
        <div className="md:hidden px-3 py-1.5 text-[11px] text-slate-500 bg-slate-50 border-b border-slate-200">
          Toplam saat ve fazla mesai için listeyi en sağa kaydırın →
        </div>
        <div className="overflow-x-auto matrix-scroll">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="sticky left-0 z-10 bg-slate-50 text-left px-2.5 md:px-3 py-2 font-semibold text-slate-700 border-r border-slate-200 min-w-[116px] max-w-[132px] md:min-w-[160px] md:max-w-none">
                  Ad Soyad
                </th>
                {calendarDays.map((day) => (
                  <th
                    key={day.day}
                    className={`px-1 py-2 border-r border-slate-200/80 min-w-[34px] text-center ${
                      day.isHoliday
                        ? 'bg-rose-50/70'
                        : day.isWeekend
                        ? 'bg-slate-100/90'
                        : day.isToday
                        ? 'bg-teal-50/60'
                        : ''
                    }`}
                  >
                    <div className="font-mono text-[11px] font-semibold tabular-nums text-slate-900">
                      {day.day}
                    </div>
                    <div className="text-[10px] font-medium text-slate-500">{day.weekdayShort}</div>
                    {day.isAdminLeave && (
                      <div className="text-[9px] font-semibold text-rose-700 leading-tight mt-0.5">
                        İİ
                      </div>
                    )}
                  </th>
                ))}
                <th className="md:sticky md:right-[52px] md:z-10 bg-slate-50 px-2 py-2 font-semibold text-slate-700 border-l border-slate-300 text-right w-[52px] whitespace-nowrap">
                  Saat
                </th>
                <th
                  title="Fazla Mesai = Çalışılan − Zorunlu (izin ve rapor günleri zorunlu saatten düşülür; Hızlı Liste ile aynı)"
                  className="md:sticky md:right-0 md:z-10 bg-slate-50 px-2 py-2 font-semibold text-teal-800 border-l border-slate-200 text-right w-[52px] whitespace-nowrap"
                >
                  Mesai
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {activeMembers.map((member) => {
                const isMe = member.id === myMemberId;
                const st = memberStats.find((s) => s.memberId === member.id);
                return (
                  <tr key={member.id} className={isMe ? 'bg-teal-50/40' : ''}>
                    <td
                      className={`sticky left-0 z-10 px-2.5 md:px-3 py-2 border-r border-slate-200 font-medium whitespace-nowrap max-w-[132px] md:max-w-none truncate ${
                        isMe
                          ? 'bg-teal-50 text-teal-950 font-semibold'
                          : 'bg-white text-slate-900'
                      }`}
                    >
                      {member.name}
                      {isMe && <span className="ml-1.5 text-[10px] text-teal-700">(Siz)</span>}
                    </td>
                    {calendarDays.map((day) => {
                      const cell = schedule.cells[member.id]?.[day.day];
                      const code = cell?.code ?? '';
                      const info = getCellDisplayInfo(code, team.rules.shifts, team.rules.shortNames);
                      const isNonWork = day.isWeekend || day.isHoliday;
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
                          key={day.day}
                          title={`${member.name} — ${day.day} ${monthLabel}: ${info.label}${
                            areaName ? ` · Alan: ${areaName}` : ''
                          }`}
                          className={`p-0 border-r border-slate-200/70 h-[38px] text-center font-mono text-[11px] leading-tight ${
                            code
                              ? info.toneClass
                              : isNonWork
                              ? 'bg-slate-50/80'
                              : isMe
                              ? 'bg-teal-50/20'
                              : 'bg-white'
                          }`}
                        >
                          <div className="flex flex-col items-center justify-center h-full">
                            <span>{info.short}</span>
                            {areaShort && (
                              <span className="text-[8px] font-sans font-semibold opacity-75 leading-none truncate max-w-[32px]">
                                {areaShort}
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                    <td
                      className={`md:sticky md:right-[52px] md:z-10 px-2 text-right font-mono font-semibold tabular-nums border-l border-slate-300 ${
                        isMe ? 'bg-teal-50 text-teal-950' : 'bg-white text-slate-900'
                      }`}
                    >
                      {st?.totalHours ?? 0}s
                    </td>
                    <td
                      className={`md:sticky md:right-0 md:z-10 px-2 text-right font-mono font-semibold tabular-nums border-l border-slate-200 text-[11px] ${
                        (st?.overtimeHours ?? 0) > 0
                          ? isMe
                            ? 'bg-teal-100/80 text-teal-950'
                            : 'bg-teal-50/70 text-teal-900'
                          : (st?.overtimeHours ?? 0) < 0
                          ? 'bg-rose-50/60 text-rose-700'
                          : isMe
                          ? 'bg-teal-50 text-slate-600'
                          : 'bg-white text-slate-500'
                      }`}
                    >
                      {(st?.overtimeHours ?? 0) > 0
                        ? `+${st?.overtimeHours}s`
                        : `${st?.overtimeHours ?? 0}s`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
        )}
      </div>

      {/* Employee's Own Requests List */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Taleplerim</h3>
          <button
            type="button"
            onClick={openRequestModal}
            className="text-xs font-medium text-teal-700 hover:text-teal-800"
          >
            + Yeni Talep
          </button>
        </div>

        {myRequests.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Henüz gönderilmiş bir talebiniz bulunmuyor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="text-left px-4 py-2.5 font-semibold">Talep Türü</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Tarihler</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Gün</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Not</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Durum</th>
                  <th className="text-right px-4 py-2.5 font-semibold">İptal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {myRequests.map((req) => {
                  const tInfo = getRequestTypeLabel(req.type);
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className={`px-4 py-3 font-semibold ${tInfo.color}`}>
                        {tInfo.label}
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-700">
                        {formatShortDatesSummary(req.dates)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900">
                        {req.dates.length}
                      </td>
                      <td className="px-3 py-3 text-slate-500">{req.note || '—'}</td>
                      <td className="px-3 py-3 font-medium">
                        <span
                          className={
                            req.status === 'onaylandi'
                              ? 'text-emerald-700'
                              : req.status === 'reddedildi'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }
                        >
                          {req.status === 'onaylandi'
                            ? 'Onaylandı'
                            : req.status === 'reddedildi'
                            ? 'Reddedildi'
                            : 'Bekliyor'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {req.status === 'bekliyor' ? (
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(req.id)}
                            className="p-1 text-slate-400 hover:text-rose-700 rounded"
                            aria-label="Talebi iptal et"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Team-Visible Requests (Only when manager enables shareRequestsWithTeam) */}
      {canSeeTeamRequests ? (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Ekip Talepleri
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Yöneticiniz taleplerin ekip içinde paylaşılmasına izin verdiği için tüm gelen talepler burada görünür.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {teamLeaveAndBlankRequests.length} kayıt
          </span>
        </div>

        {teamLeaveAndBlankRequests.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Şu anda ekipte kayıtlı talep bulunmuyor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="text-left px-4 py-2.5 font-semibold">Ad Soyad</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Tür</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Tarihler</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Gün</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {teamLeaveAndBlankRequests.map((req) => {
                  const tInfo = getRequestTypeLabel(req.type);
                  return (
                    <tr
                      key={req.id}
                      className={req.isMine ? 'bg-teal-50/40' : 'hover:bg-slate-50/70'}
                    >
                      <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        {req.memberName}
                        {req.isMine && (
                          <span className="ml-1.5 text-[10px] text-teal-700 font-semibold">
                            (Siz)
                          </span>
                        )}
                      </td>
                      <td className={`px-3 py-2.5 font-semibold whitespace-nowrap ${tInfo.color}`}>
                        {tInfo.label}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatShortDatesSummary(req.dates)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {req.dates.length}
                      </td>
                      <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                        <span
                          className={
                            req.status === 'onaylandi' ? 'text-emerald-700' : 'text-amber-700'
                          }
                        >
                          {req.status === 'onaylandi' ? 'Onaylandı' : 'Bekliyor'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 text-xs text-slate-500">
          Diğer ekip üyelerinin talepleri yönetici tercihi gereği yalnızca yöneticiye görünür. Yukarıda kendi taleplerinizi takip edebilirsiniz.
        </div>
      )}

      {/* Multi-Day Calendar Request Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-3 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {modalStep === 'select'
                    ? 'Talep Edilecek Günleri Seçin'
                    : 'Talep Türünü Seçin'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {modalStep === 'select'
                    ? 'Takvimden bir veya birden fazla gün işaretleyip Seçimi Tamamla butonuna basın.'
                    : `${selectedDates.length} gün seçildi · ${formatShortDatesSummary(selectedDates)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* STEP 1: Calendar Multi-Day Picker */}
            {modalStep === 'select' && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setPickerMonthKey(getPrevMonthKey(pickerMonthKey))}
                    className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                    aria-label="Önceki ay"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-sm font-semibold text-slate-900">
                    {formatMonthLabel(pickerMonthKey)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerMonthKey(getNextMonthKey(pickerMonthKey))}
                    className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                    aria-label="Sonraki ay"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Weekday Header */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAY_SHORT_TR.map((wd) => (
                    <div key={wd} className="text-[11px] font-semibold text-slate-500 py-1">
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: leadingBlanks }).map((_, i) => (
                    <div key={`blank-${i}`} />
                  ))}
                  {pickerCalDays.map((d) => {
                    const isSelected = selectedDates.includes(d.dateStr);
                    const existingReq = existingRequestDateMap.get(d.dateStr);
                    const othersLeave = teammateLeaveByDate.get(d.dateStr) ?? [];
                    const titleParts: string[] = [];
                    if (d.holidayName) titleParts.push(`${d.day} (${d.holidayName})`);
                    if (existingReq) {
                      titleParts.push(`Mevcut talep: ${getRequestTypeLabel(existingReq.type).label}`);
                    }
                    if (othersLeave.length > 0) {
                      titleParts.push(`Ekipte izin/boşluk: ${othersLeave.join(', ')}`);
                    }

                    return (
                      <button
                        key={d.dateStr}
                        type="button"
                        onClick={() => toggleDate(d.dateStr)}
                        title={titleParts.length > 0 ? titleParts.join('\n') : undefined}
                        className={`h-11 rounded-lg border text-xs font-mono tabular-nums flex flex-col items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-teal-700 text-white border-teal-700 font-semibold'
                            : d.isHoliday
                            ? 'bg-rose-50/70 text-rose-800 border-rose-200 hover:bg-rose-100'
                            : d.isWeekend
                            ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                            : 'bg-white text-slate-900 border-slate-200 hover:border-teal-400 hover:bg-teal-50/40'
                        }`}
                      >
                        <span>{d.day}</span>
                        {existingReq && !isSelected && (
                          <span className="text-[9px] leading-none font-sans font-medium text-amber-700">
                            {existingReq.type === 'yillik_izin'
                              ? 'Yİ'
                              : existingReq.type === 'rapor'
                              ? 'R'
                              : existingReq.type === 'bosluk'
                              ? 'B'
                              : existingReq.type === 'nobet'
                              ? 'N'
                              : 'G'}
                          </span>
                        )}
                        {!existingReq && othersLeave.length > 0 && !isSelected && (
                          <span className="text-[8px] leading-none font-sans font-medium text-slate-500">
                            {othersLeave.length} izin
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {teammateLeaveByDate.size > 0 && (
                  <p className="text-[11px] text-slate-500">
                    “izin” etiketi olan günlerde ekipten başka çalışanların onaylı veya bekleyen izin/boşluk talebi vardır.
                  </p>
                )}

                {errorMsg && (
                  <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {errorMsg}
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="text-xs text-slate-600">
                    {selectedDates.length > 0 ? (
                      <>
                        <strong className="font-mono text-teal-800">{selectedDates.length}</strong> gün seçildi
                        <button
                          type="button"
                          onClick={() => setSelectedDates([])}
                          className="ml-2 text-slate-500 underline hover:text-slate-800"
                        >
                          Temizle
                        </button>
                      </>
                    ) : (
                      'Henüz gün seçilmedi'
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmSelection}
                    disabled={selectedDates.length === 0}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Seçimi Tamamla
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Choose Request Type (Nöbet, Boşluk, Yıllık İzin, Gündüz Çalışma) */}
            {modalStep === 'choose' && (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {REQUEST_TYPE_OPTIONS.map((opt) => {
                    const active = selectedType === opt.type;
                    return (
                      <button
                        key={opt.type}
                        type="button"
                        onClick={() => setSelectedType(opt.type)}
                        className={`p-3.5 rounded-lg border text-left transition-colors ${
                          active
                            ? opt.activeClass
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">
                    Açıklama / Not (İsteğe bağlı)
                  </span>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Örn. Ailevi mazeret, nöbet değişim tercihi..."
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </label>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalStep('select')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Günleri Değiştir
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="px-5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                  >
                    Talebi Gönder
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

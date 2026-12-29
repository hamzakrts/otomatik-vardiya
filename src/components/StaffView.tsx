import React, { useMemo, useState } from 'react';
import { Check, Copy, Plus, Search, Trash2, UserCheck, UserMinus, Users, UserX } from 'lucide-react';
import { Team, TeamMember, WeeklyLeaveCount } from '../types';

interface StaffViewProps {
  team: Team;
  onAddMember: (name: string, exemptFromNight: boolean) => void;
  onUpdateMember: (memberId: string, patch: Partial<TeamMember>) => void;
  onApproveMember: (memberId: string) => void;
  onRejectMember: (memberId: string) => void;
  onDeleteMember: (memberId: string) => void;
  onDeleteMembersBulk: (memberIds: string[]) => void;
}

export const StaffView: React.FC<StaffViewProps> = ({
  team,
  onAddMember,
  onUpdateMember,
  onApproveMember,
  onRejectMember,
  onDeleteMember,
  onDeleteMembersBulk,
}) => {
  const [name, setName] = useState('');
  const [exemptFromNight, setExemptFromNight] = useState(false);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const pendingMembers = useMemo(
    () => team.members.filter((m) => m.approvalStatus === 'pending'),
    [team.members]
  );

  const approvedMembers = useMemo(
    () => team.members.filter((m) => m.approvalStatus !== 'pending'),
    [team.members]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    return approvedMembers.filter((m) =>
      q ? m.name.toLocaleLowerCase('tr').includes(q) : true
    );
  }, [approvedMembers, search]);

  const activeCount = approvedMembers.filter((m) => m.active).length;

  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => approvedMembers.some((m) => m.id === id)),
    [selectedIds, approvedMembers]
  );

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((m) => validSelectedIds.includes(m.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((m) => m.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...validSelectedIds, ...filtered.map((m) => m.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleBulkRemove = () => {
    if (validSelectedIds.length === 0) return;
    onDeleteMembersBulk(validSelectedIds);
    setSelectedIds([]);
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(team.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Lütfen ad soyad girin.');
      return;
    }
    onAddMember(name.trim(), exemptFromNight);
    setName('');
    setExemptFromNight(false);
  };

  return (
    <div className="space-y-6">
      {/* Join Code Invite Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Ekip Oturum Kodu
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Çalışanlar bu kodla kayıt olduğunda onayınız istenir. Onaylamadığınız kişiler {team.name} ekibine dahil olamaz.
          </p>
        </div>
        <div className="w-full sm:w-auto flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-lg bg-teal-50 border border-teal-200 font-mono text-lg sm:text-xl font-bold tracking-widest text-teal-900">
            {team.code}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
          </button>
        </div>
      </div>

      {/* Pending Join Requests Requiring Manager Approval */}
      {pendingMembers.length > 0 && (
        <section className="bg-amber-50/60 border border-amber-200 rounded-lg overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-amber-200/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-amber-950">
                Katılım Onayı Bekleyenler ({pendingMembers.length})
              </h3>
              <p className="text-[11px] text-amber-900/80 mt-0.5">
                Bu kişiler oturum koduyla başvurdu. Onayladığınızda ekip listesine ve nöbet çizelgesine dahil edilirler.
              </p>
            </div>
          </div>

          <div className="divide-y divide-amber-200/70 bg-white">
            {pendingMembers.map((m) => (
              <div
                key={m.id}
                className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{m.name}</div>
                  <div className="text-[11px] text-slate-500">
                    Kodla katılım başvurusu · Onay bekliyor
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onApproveMember(m.id)}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectMember(m.id)}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    Reddet
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Manual Add Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Elle Çalışan Ekle</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aktif {activeCount} kişi ekibe dahil
            </p>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Ad Soyad</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn. Selda Demir"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={exemptFromNight}
              onChange={(e) => setExemptFromNight(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              <strong className="font-medium text-slate-900">Nöbet muafiyeti</strong>
              <span className="block text-[11px] text-slate-500">
                Gece nöbeti yazılmaz, yalnızca gündüz/aracı vardiyalara atanır.
              </span>
            </span>
          </label>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Listeye Ekle
          </button>
        </form>

        {/* Team Members Table — NAMES ONLY, NO PROFESSION */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-sm font-semibold text-slate-900">
                Ekip Listesi ({approvedMembers.length})
              </h3>
              {validSelectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <UserMinus className="w-3.5 h-3.5" />
                  Seçilenleri Çıkar ({validSelectedIds.length})
                </button>
              )}
            </div>
            <div className="relative w-full sm:w-auto">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="İsim ara..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 w-full sm:w-44"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 text-center px-6">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <div className="text-sm font-medium text-slate-700">Onaylı çalışan bulunamadı</div>
              <p className="text-xs text-slate-500 mt-1">
                Oturum kodunu paylaşarak başvuruları onaylayabilir veya sol formdan elle kişi ekleyebilirsiniz.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="w-10 px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                        aria-label="Tümünü seç"
                      />
                    </th>
                    <th className="text-left px-3 py-2.5 font-semibold">Ad Soyad</th>
                    <th className="text-left px-3 py-2.5 font-semibold">Bağlantı</th>
                    <th className="text-center px-3 py-2.5 font-semibold">Nöbet Muaf</th>
                    <th className="text-center px-3 py-2.5 font-semibold">Haftalık İzin</th>
                    <th className="text-center px-3 py-2.5 font-semibold">Özel Durum</th>
                    <th className="text-center px-3 py-2.5 font-semibold">Durum</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Ekipten Çıkar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {filtered.map((m) => {
                    const checked = validSelectedIds.includes(m.id);
                    return (
                      <tr
                        key={m.id}
                        className={
                          checked
                            ? 'bg-rose-50/40'
                            : m.active
                            ? 'hover:bg-slate-50/70'
                            : 'bg-slate-50/60 opacity-65'
                        }
                      >
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(m.id)}
                            className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                            aria-label={`${m.name} seç`}
                          />
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-900">{m.name}</td>
                        <td className="px-3 py-3 text-slate-500">
                          {m.linkedUserId
                            ? 'Hesap bağlı'
                            : m.joinedViaCode
                            ? 'Kodla katıldı'
                            : 'Elle eklendi'}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={m.exemptFromNight}
                            onChange={(e) =>
                              onUpdateMember(m.id, { exemptFromNight: e.target.checked })
                            }
                            className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                            aria-label={`${m.name} nöbet muafiyeti`}
                          />
                        </td>
                        <td className="px-3 py-3">
                          {(() => {
                            const curType: NonNullable<TeamMember['weeklyLeaveType']> =
                              m.weeklyLeaveType ??
                              (m.weeklyLeaveMode === '1' || m.weeklyLeaveMode === '2'
                                ? 'weekday'
                                : m.weeklyLeaveMode === 'weekend'
                                ? 'weekend'
                                : 'random');
                            const curCount: WeeklyLeaveCount = m.weeklyLeaveCount ?? (m.weeklyLeaveMode === '2' ? 2 : 1);
                            const parseCount = (v: string): WeeklyLeaveCount => (v === 'random' ? 'random' : v === '2' ? 2 : 1);
                            const selCls =
                              'px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 cursor-pointer';
                            return (
                              <div className="flex items-center justify-center gap-1.5">
                                <select
                                  value={String(curCount)}
                                  onChange={(e) =>
                                    onUpdateMember(m.id, {
                                      weeklyLeaveCount: parseCount(e.target.value),
                                      weeklyLeaveType: curType,
                                      weeklyLeaveMode: undefined,
                                    })
                                  }
                                  className={selCls}
                                  aria-label={`${m.name} haftalık izin günü sayısı`}
                                  title="Haftalık izin günü sayısı"
                                >
                                  <option value="1">1 gün</option>
                                  <option value="2">2 gün</option>
                                  <option value="random">Rastgele</option>
                                </select>
                                <select
                                  value={curType}
                                  onChange={(e) => {
                                    const v = e.target.value as NonNullable<TeamMember['weeklyLeaveType']>;
                                    onUpdateMember(
                                      m.id,
                                      v === 'random'
                                        ? { weeklyLeaveType: undefined, weeklyLeaveCount: undefined, weeklyLeaveMode: undefined }
                                        : { weeklyLeaveType: v, weeklyLeaveCount: curCount, weeklyLeaveMode: undefined }
                                    );
                                  }}
                                  className={selCls}
                                  aria-label={`${m.name} izin tipi`}
                                  title="İzin tipi"
                                >
                                  <option value="random">Rastgele</option>
                                  <option value="weekday">Hafta içi</option>
                                  <option value="weekend">Hafta sonu</option>
                                </select>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-3 py-3">
                          {(() => {
                            const shifts = team.rules.shifts;
                            const selCls =
                              'px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 cursor-pointer';
                            const hasShift = m.shiftRestriction && shifts.some((s) => s.id === m.shiftRestriction);
                            const selVal = m.partTime ? 'pt' : hasShift ? `shift:${m.shiftRestriction}` : '';
                            const maxH = m.partTime?.period === 'monthly' ? 744 : 168;
                            return (
                              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                <select
                                  value={selVal}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === '') onUpdateMember(m.id, { shiftRestriction: undefined, partTime: undefined });
                                    else if (v === 'pt')
                                      onUpdateMember(m.id, {
                                        shiftRestriction: undefined,
                                        partTime: m.partTime ?? { period: 'weekly', hours: 40 },
                                      });
                                    else onUpdateMember(m.id, { shiftRestriction: v.slice('shift:'.length), partTime: undefined });
                                  }}
                                  className={selCls}
                                  aria-label={`${m.name} özel durum`}
                                  title="Özel durum"
                                >
                                  <option value="">Normal</option>
                                  {shifts.map((s) => (
                                    <option key={s.id} value={`shift:${s.id}`}>
                                      Sadece {s.name || s.code}
                                    </option>
                                  ))}
                                  <option value="pt">Part-Time</option>
                                </select>
                                {m.partTime && (
                                  <>
                                    <select
                                      value={m.partTime.period}
                                      onChange={(e) =>
                                        onUpdateMember(m.id, { partTime: { period: e.target.value as 'weekly' | 'monthly', hours: m.partTime!.hours } })
                                      }
                                      className={selCls}
                                      aria-label={`${m.name} part-time periyodu`}
                                      title="Part-time periyodu"
                                    >
                                      <option value="weekly">Haftalık</option>
                                      <option value="monthly">Aylık</option>
                                    </select>
                                    <input
                                      type="number"
                                      min={1}
                                      max={maxH}
                                      step={1}
                                      value={m.partTime.hours}
                                      onChange={(e) => {
                                        const h = Math.max(1, Math.min(maxH, Math.round(Number(e.target.value) || 0)));
                                        onUpdateMember(m.id, { partTime: { period: m.partTime!.period, hours: h } });
                                      }}
                                      className="w-16 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                                      aria-label={`${m.name} part-time saat`}
                                      title="Part-time çalışma saati (haftalık 1–168, aylık 1–744)"
                                    />
                                  </>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => onUpdateMember(m.id, { active: !m.active })}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                              m.active
                                ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                                : 'text-slate-600 bg-slate-200/70 hover:bg-slate-200'
                            }`}
                          >
                            {m.active ? 'Aktif' : 'Pasif'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteMember(m.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:text-rose-900 bg-rose-50/70 hover:bg-rose-100 border border-rose-200/80 rounded-md transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" />
                            Çıkar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

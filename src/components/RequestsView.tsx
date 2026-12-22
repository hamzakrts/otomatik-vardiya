import React, { useMemo, useState } from 'react';
import { CalendarOff, Check, Plus, Trash2, X } from 'lucide-react';
import { RequestStatus, RequestType, ShiftRequest, Team } from '../types';
import { expandDateRange, formatShortDatesSummary, getCalendarBounds } from '../utils/calendar';
import { getRequestTypeLabel } from './EmployeePortal';

interface RequestsViewProps {
  team: Team;
  monthKey: string;
  monthLabel: string;
  onAddRequest: (req: Omit<ShiftRequest, 'id' | 'teamId' | 'createdAt'>) => void;
  onUpdateStatus: (id: string, status: RequestStatus) => void;
  onDeleteRequest: (id: string) => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  team,
  monthKey,
  monthLabel,
  onAddRequest,
  onUpdateStatus,
  onDeleteRequest,
}) => {
  const activeMembers = useMemo(
    () => team.members.filter((m) => m.active && m.approvalStatus !== 'pending'),
    [team.members]
  );
  const memberMap = useMemo(() => new Map(team.members.map((m) => [m.id, m])), [team.members]);

  const [memberId, setMemberId] = useState(activeMembers[0]?.id ?? '');
  const [type, setType] = useState<RequestType>('yillik_izin');
  const [startDate, setStartDate] = useState(`${monthKey}-15`);
  const [endDate, setEndDate] = useState(`${monthKey}-19`);
  const [note, setNote] = useState('');
  const [autoApprove, setAutoApprove] = useState(true);
  const [formError, setFormError] = useState('');

  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | RequestType>('all');

  const dateList = useMemo(() => expandDateRange(startDate, endDate), [startDate, endDate]);

  const filteredRequests = useMemo(() => {
    return [...team.requests]
      .filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'bekliyor' && b.status !== 'bekliyor') return -1;
        if (a.status !== 'bekliyor' && b.status === 'bekliyor') return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [team.requests, statusFilter, typeFilter]);

  const counts = useMemo(
    () => ({
      total: team.requests.length,
      bekliyor: team.requests.filter((r) => r.status === 'bekliyor').length,
      onaylandi: team.requests.filter((r) => r.status === 'onaylandi').length,
      reddedildi: team.requests.filter((r) => r.status === 'reddedildi').length,
    }),
    [team.requests]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!memberId) return setFormError('Lütfen bir çalışan seçin.');
    if (dateList.length === 0) return setFormError('Geçerli bir tarih aralığı seçin.');

    onAddRequest({
      memberId,
      type,
      dates: dateList,
      status: autoApprove ? 'onaylandi' : 'bekliyor',
      note: note.trim() || undefined,
    });
    setNote('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Manager manual entry form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">Talep / İzin Ekle</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Onaylanan tüm talepler {monthLabel} çizelgesine doğrudan işlenir ve otomatik dağıtımda dikkate alınır.
          </p>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">Çalışan</span>
          <select
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          >
            {activeMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="text-xs font-medium text-slate-700 block mb-1.5">Talep Türü</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['yillik_izin', 'Yıllık İzin (8s)'],
                ['rapor', 'Rapor (8s)'],
                ['bosluk', 'Boşluk / Diğer (0s)'],
                ['nobet', 'Nöbet'],
                ['gunduz', 'Gündüz Çalışma'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setType(key)}
                className={`py-2 px-2 text-xs font-medium rounded-md border transition-colors ${
                  type === key
                    ? 'bg-teal-50 text-teal-900 border-teal-300 font-semibold'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Başlangıç</span>
            <input
              type="date"
              value={startDate}
              min={getCalendarBounds().minDate}
              max={getCalendarBounds().maxDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
              className="mt-1 w-full px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Bitiş</span>
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={getCalendarBounds().maxDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </label>
        </div>

        {dateList.length > 0 && (
          <div className="text-xs text-slate-600">
            Seçili süre: <strong className="font-mono text-slate-900">{dateList.length} gün</strong>
            {type === 'yillik_izin' && dateList.length >= 5 && (
              <span className="block text-[11px] text-amber-800 mt-0.5">
                5+ gün yıllık izin kuralı uygulanır (öncesi/sonrası boşluk ve hafta sonu).
              </span>
            )}
          </div>
        )}

        <label className="block">
          <span className="text-xs font-medium text-slate-700">Not (İsteğe bağlı)</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Kısa açıklama..."
            className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={autoApprove}
            onChange={(e) => setAutoApprove(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span>Doğrudan onaylı olarak şablona ekle</span>
        </label>

        {formError && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {formError}
          </div>
        )}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Kaydet
        </button>
      </form>

      {/* Incoming Requests List */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex w-full sm:w-auto items-center p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                ['all', `Tümü (${counts.total})`],
                ['bekliyor', `Bekleyen (${counts.bekliyor})`],
                ['onaylandi', `Onaylı (${counts.onaylandi})`],
                ['reddedildi', `Red (${counts.reddedildi})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStatusFilter(k)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  statusFilter === k
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | RequestType)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          >
            <option value="all">Tüm Talep Türleri</option>
            <option value="nobet">Nöbet</option>
            <option value="bosluk">Boşluk</option>
            <option value="yillik_izin">Yıllık İzin</option>
            <option value="rapor">Rapor</option>
            <option value="gunduz">Gündüz Çalışma</option>
          </select>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="py-16 text-center px-6">
            <CalendarOff className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <div className="text-sm font-medium text-slate-700">Gelen talep bulunmuyor</div>
            <p className="text-xs text-slate-500 mt-1">
              Çalışanlar kendi ekranlarından takvim açıp talep gönderdiklerinde burada görünür.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="text-left px-4 py-2.5 font-semibold">Ad Soyad</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Talep Türü</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Tarihler</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Gün</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Durum</th>
                  <th className="text-right px-4 py-2.5 font-semibold">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {filteredRequests.map((req) => {
                  const member = memberMap.get(req.memberId);
                  const tInfo = getRequestTypeLabel(req.type);
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {member?.name ?? 'Silinmiş üye'}
                        </div>
                        {req.note && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{req.note}</div>
                        )}
                      </td>
                      <td className={`px-3 py-3 font-semibold whitespace-nowrap ${tInfo.color}`}>
                        {tInfo.label}
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatShortDatesSummary(req.dates)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                        {req.dates.length}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-medium">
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
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {req.status !== 'onaylandi' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(req.id, 'onaylandi')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Onayla
                            </button>
                          )}
                          {req.status !== 'reddedildi' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(req.id, 'reddedildi')}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-rose-800 hover:bg-rose-50 rounded-md transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reddet
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(req.id)}
                            className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                            aria-label="Talebi sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
  );
};

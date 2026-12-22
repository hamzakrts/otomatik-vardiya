import { PERIOD_LABEL, PERIOD_QUESTION } from '../utils/periods';
import React, { useEffect, useState } from 'react';
import { Check, Copy, Edit3, RefreshCw, RotateCcw, X } from 'lucide-react';
import { Team, TeamRules } from '../types';
import { PROFESSION_OPTIONS } from '../utils/shifts';
import { ShiftRulesEditor } from './ShiftRulesEditor';

interface ProfileSettingsViewProps {
  team: Team;
  managerName: string;
  monthLabel: string;
  onUpdateTeamMeta: (patch: { name?: string; profession?: string }) => void;
  onSaveRules: (rules: TeamRules, regenerateAfter?: boolean) => void;
  onRegenerateNow: () => void;
  onResetAllData: () => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  team,
  managerName,
  monthLabel,
  onUpdateTeamMeta,
  onSaveRules,
  onRegenerateNow,
  onResetAllData,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditingRules, setIsEditingRules] = useState(false);
  const [draftRules, setDraftRules] = useState<TeamRules>(team.rules);

  const isPresetProfession = PROFESSION_OPTIONS.includes(team.profession);
  const [customProfessionMode, setCustomProfessionMode] = useState(!isPresetProfession);

  useEffect(() => {
    if (!isEditingRules) {
      setDraftRules(team.rules);
    }
  }, [team.rules, isEditingRules]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(team.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleStartEdit = () => {
    setDraftRules(team.rules);
    setIsEditingRules(true);
  };

  const handleCancelEdit = () => {
    setDraftRules(team.rules);
    setIsEditingRules(false);
  };

  const handleSave = (regenerate = false) => {
    onSaveRules(draftRules, regenerate);
    setIsEditingRules(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6">
        {/* Manager Profile & ONLY place where Profession is displayed/edited */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Yönetici Profili ve Ekip Bilgileri
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Yönetici: <strong className="text-slate-700">{managerName}</strong> · Meslek bilgisi yalnızca bu ekranda görüntülenir.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Oturum Kodu:</span>
              <span className="font-mono text-sm font-bold tracking-widest text-teal-900 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-md">
                {team.code}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                aria-label="Kodu kopyala"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Ekip / Birim Adı</span>
              <input
                type="text"
                value={team.name}
                onChange={(e) => onUpdateTeamMeta({ name: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Ekip Mesleği (Sadece Yönetici Görür)</span>
              <select
                value={customProfessionMode ? 'Diğer' : team.profession}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'Diğer') {
                    setCustomProfessionMode(true);
                  } else {
                    setCustomProfessionMode(false);
                    onUpdateTeamMeta({ profession: val });
                  }
                }}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              >
                {PROFESSION_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            {customProfessionMode && (
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-700">Özel Meslek Adı</span>
                <input
                  type="text"
                  value={team.profession}
                  onChange={(e) => onUpdateTeamMeta({ profession: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </label>
            )}
          </div>
        </section>

        {/* Saved Shift & Rule Answers — Edit ONLY via "Ayarları Güncelle" button */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Vardiya, Nöbet ve İzin Kuralları
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bu kurallar hesap oluşturulurken tanımlanır. Değiştirmek için <strong>Ayarları Güncelle</strong> butonunu kullanabilirsiniz; yeni değişiklik sonrasındaki tüm listeler buna göre oluşturulur.
              </p>
            </div>

            {!isEditingRules ? (
              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Ayarları Güncelle
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Vazgeç
              </button>
            )}
          </div>

          {!isEditingRules ? (
            <div className="space-y-4">
              {/* Saved shifts overview table */}
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="text-left px-3 py-2 font-semibold">Vardiya</th>
                      <th className="text-left px-3 py-2 font-semibold">Saat Aralığı</th>
                      <th className="text-right px-3 py-2 font-semibold">Süre</th>
                      <th className="text-right px-3 py-2 font-semibold">H.İçi Kişi</th>
                      <th className="text-right px-3 py-2 font-semibold">Özel / Bayram</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {team.rules.shifts.map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2.5 font-medium text-slate-900">
                          <span className="font-mono font-semibold text-teal-800 mr-1.5">{s.code}</span>
                          {s.name}
                          {s.isNight && (
                            <span className="ml-1.5 text-[11px] text-slate-500">(Gece)</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-slate-700">
                          {s.startTime} – {s.endTime}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {s.hours}s
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 font-medium">
                          {s.weekdayCount}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 font-medium">
                          {s.holidayCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Saved rule answers list */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Arka arkaya günaşırı limiti</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {!(team.rules.maxConsecutiveAlternateNights >= 1)
                      ? 'Sınırsız'
                      : team.rules.maxConsecutiveAlternateNights === 1
                      ? '1 (Günaşırı yok)'
                      : `En fazla ${team.rules.maxConsecutiveAlternateNights} günaşırı`}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Üst üste en fazla boş gün</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {team.rules.maxConsecutiveDaysOff === 0
                      ? 'Sınır yok'
                      : `${team.rules.maxConsecutiveDaysOff} gün (Nİ dahil)`}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Fazla mesai önceliği</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    En çok yıllık izinli çalışana
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">5g yıllık izin hafta sonu</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {team.rules.fiveDayLeavePrevWeekendOff && team.rules.fiveDayLeaveNextWeekendOff
                      ? 'Önce & Sonra boş'
                      : team.rules.fiveDayLeavePrevWeekendOff
                      ? 'Sadece önceki boş'
                      : team.rules.fiveDayLeaveNextWeekendOff
                      ? 'Sadece sonraki boş'
                      : 'Kapalı'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100" data-testid="period-summary">
                  <dt className="text-slate-500">{PERIOD_QUESTION}</dt>
                  <dd className="font-semibold text-teal-800 text-right">{PERIOD_LABEL[team.rules.periodLength ?? 'month']}</dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">En az – en çok çalışan saat farkı</dt>
                  <dd className="font-mono font-semibold text-teal-800 text-right">
                    En fazla {team.rules.maxHourGap} saat
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Yıllık izin günlük hesabı</dt>
                  <dd className="font-mono font-medium text-slate-900 text-right">
                    {team.rules.annualLeaveHoursPerDay} saat / gün
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Çalışma alanları</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {(team.rules.workAreas?.length ?? 0) > 1
                      ? `${team.rules.workAreas.length} Alan (${team.rules.workAreas.map((a) => a.name).join(', ')})`
                      : 'Tek alan'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Ekip içi talep görünürlüğü</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {team.rules.shareRequestsWithTeam !== false
                      ? 'Herkes görebilir'
                      : 'Sadece yönetici görür'}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="space-y-5">
              <ShiftRulesEditor rules={draftRules} onChange={setDraftRules} />

              <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors"
                >
                  Ayarları Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {draftRules.periodLength === 'week' || draftRules.periodLength === 'twoWeeks'
                    ? 'Kaydet ve Seçili Dönemi Yenile'
                    : draftRules.periodLength === 'threeMonths'
                      ? `Kaydet ve ${monthLabel} + 2 Ayı Yenile`
                      : `Kaydet ve ${monthLabel} Çizelgesini Yenile`}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right Summary Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Hızlı İşlem</h3>
          <p className="text-xs text-slate-500">
            Mevcut kayıtlı kurallarınızı kullanarak {monthLabel} çizelgesini yeniden oluşturabilirsiniz.
          </p>
          <button
            type="button"
            onClick={onRegenerateNow}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {team.rules.periodLength === 'week' || team.rules.periodLength === 'twoWeeks'
              ? 'Seçili Dönemi Yeniden Dağıt'
              : team.rules.periodLength === 'threeMonths'
                ? `${monthLabel} ve Sonraki 2 Ayı Yeniden Dağıt`
                : `${monthLabel} Çizelgesini Yeniden Dağıt`}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Veri Sıfırlama</h3>
          <p className="text-xs text-slate-500">
            Hesaplar ve ekip çizelgeleri bulutta saklanır. Bu seçenek yalnızca örnek Acil Servis ekibini (OTV482) başlangıç haline döndürür; diğer ekipler etkilenmez.
          </p>
          <button
            type="button"
            onClick={onResetAllData}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Örnek Verileri Geri Yükle
          </button>
        </div>
      </aside>
    </div>
  );
};

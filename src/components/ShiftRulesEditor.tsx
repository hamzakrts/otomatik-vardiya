import React from 'react';
import { ShiftDefinition, TeamRules } from '../types';
import { PERIOD_OPTIONS, PERIOD_QUESTION } from '../utils/periods';
import { calcHoursBetween, deriveShiftCode, syncShiftsForCount, syncWorkAreasForCount, teamHourCodeShortNames, teamShortName } from '../utils/shifts';
import { teamNextDay } from '../utils/scheduler';

const SHORT_MAX = 6;

interface ShiftRulesEditorProps {
  rules: TeamRules;
  onChange: (next: TeamRules) => void;
  compact?: boolean;
}

const SHIFT_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6];
const WORK_AREA_OPTIONS = [1, 2, 3, 4, 5, 6];
const WEEKLY_HOURS_PRESETS = [40, 45, 48];

export const ShiftRulesEditor: React.FC<ShiftRulesEditorProps> = ({
  rules,
  onChange,
  compact = false,
}) => {
  const handleShiftCountChange = (count: number) => {
    const nextShifts = syncShiftsForCount(count, rules.shifts);
    onChange({
      ...rules,
      shiftCount: count,
      shifts: nextShifts,
    });
  };

  const updateShift = (id: string, patch: Partial<ShiftDefinition>, index: number) => {
    const nextShifts = rules.shifts.map((s) => {
      if (s.id !== id) return s;
      const merged = { ...s, ...patch };
      if (patch.startTime !== undefined || patch.endTime !== undefined) {
        merged.hours = calcHoursBetween(merged.startTime, merged.endTime);
      }
      if (patch.name !== undefined && s.category === 'custom') {
        merged.code = deriveShiftCode(merged.name, index + 1);
      }
      return merged;
    });
    onChange({ ...rules, shifts: nextShifts });
  };

  const hasNightShift = rules.shifts.some((s) => s.isNight || teamNextDay(s, rules.shifts) === 'off');
  const setShortName = (code: string, value: string) =>
    onChange({ ...rules, shortNames: { ...(rules.shortNames ?? {}), [code]: value.replace(/\s+/g, ' ').slice(0, SHORT_MAX) } });
  const shortFieldCls =
    'w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600';
  const duplicateShorts = (() => {
    const seen = new Map<string, number>();
    for (const code of [...rules.shifts.map((x) => x.id), 'Nİ', 'B', 'Yİ', 'R']) {
      const t = teamShortName(code, rules.shifts, rules.shortNames).trim();
      if (t) seen.set(t, (seen.get(t) ?? 0) + 1);
    }
    return [...seen.entries()].filter(([, n]) => n > 1).map(([t]) => `“${t}”`);
  })();
  const workAreaCount = rules.workAreaCount ?? 1;
  const workAreas = rules.workAreas ?? [];

  const handleWorkAreaCountChange = (count: number) => {
    onChange({
      ...rules,
      workAreaCount: count,
      workAreas: syncWorkAreasForCount(count, workAreas),
    });
  };

  const handleWorkAreaNameChange = (id: string, name: string) => {
    onChange({
      ...rules,
      workAreas: workAreas.map((a) => (a.id === id ? { ...a, name } : a)),
    });
  };

  const weeklyHours = rules.weeklyHours ?? 40;
  const isOtherWeekly = !WEEKLY_HOURS_PRESETS.includes(weeklyHours);
  const dailyHours = Math.round((weeklyHours / 5) * 10) / 10;

  return (
    <div className={compact ? 'space-y-5' : 'space-y-6'}>
      {/* Weekly mandatory work hours */}
      <fieldset data-testid="weekly-hours">
        <legend className="block text-xs font-semibold text-slate-800 mb-1.5">Haftalık zorunlu çalışma süresi</legend>
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Haftalık zorunlu çalışma süresi">
          {WEEKLY_HOURS_PRESETS.map((h) => (
            <button
              key={h}
              type="button"
              role="radio"
              aria-checked={weeklyHours === h}
              onClick={() => onChange({ ...rules, weeklyHours: h })}
              className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                weeklyHours === h ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
              }`}
            >
              {h} saat
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={isOtherWeekly}
            onClick={() => onChange({ ...rules, weeklyHours: isOtherWeekly ? weeklyHours : 42 })}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              isOtherWeekly ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
            }`}
          >
            Diğer
          </button>
          {isOtherWeekly && (
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input
                type="number"
                min={1}
                max={80}
                step={1}
                value={weeklyHours}
                onChange={(e) => onChange({ ...rules, weeklyHours: Math.max(1, Math.min(80, Number(e.target.value) || 1)) })}
                className="w-20 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                aria-label="Haftalık zorunlu çalışma süresi (saat)"
              />
              <span className="text-[11px] text-slate-500">saat</span>
            </label>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          Günlük zorunlu saat = haftalık süre ÷ 5 (şu an günde {dailyHours} saat). Aylık zorunlu saat ve fazla mesai bu değere göre hesaplanır; hafta sonu ve resmî tatiller 0 saattir.
        </p>
      </fieldset>

      {/* Schedule period length */}
      <fieldset data-testid="period-length">
        <legend className="block text-xs font-semibold text-slate-800 mb-1.5">{PERIOD_QUESTION}</legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="radiogroup" aria-label={PERIOD_QUESTION}>
          {PERIOD_OPTIONS.map((o) => {
            const on = (rules.periodLength ?? 'month') === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ ...rules, periodLength: o.id })}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  on ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
                }`}
              >
                <span className="block font-semibold">{o.label}</span>
                <span className={`block text-[10px] ${on ? 'text-teal-50' : 'text-slate-500'}`}>{o.hint}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          {(rules.periodLength ?? 'month') === 'week' || rules.periodLength === 'twoWeeks'
            ? 'Liste her zaman Pazartesi başlar, Pazar biter. Önceki dönemin Pazar gecesi nöbet tutan kişi Pazartesi günü nöbet izninde (boş) kalır.'
            : 'Liste ayın 1’inden son gününe kadar yazılır. Önceki ayın son gecesi nöbet tutan kişi yeni ayın ilk günü nöbet izninde (boş) kalır.'}
        </p>
      </fieldset>

      {/* Shift Count Selector */}
      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1.5">
          Kaç farklı vardiya uygulanacak?
        </label>
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {SHIFT_COUNT_OPTIONS.map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => handleShiftCountChange(cnt)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rules.shiftCount === cnt
                  ? 'bg-white text-teal-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cnt} Vardiya
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          {rules.shiftCount === 1 && 'Sadece Gündüz vardiyası oluşturulur.'}
          {rules.shiftCount === 2 && 'Gündüz ve Gece vardiyaları oluşturulur.'}
          {rules.shiftCount === 3 && 'Gündüz, Gece ve Aracı vardiyaları oluşturulur.'}
          {rules.shiftCount >= 4 &&
            'İlk 3 vardiya (Gündüz, Gece, Aracı) sabittir; 4. ve sonraki vardiyalara istediğiniz ismi verebilirsiniz.'}
        </p>
      </div>

      {/* Per-shift name, time range, and staffing counts */}
      <div className="space-y-3">
        <div className="text-xs font-semibold text-slate-800">
          Vardiya Saatleri ve Kişi Sayıları
        </div>
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden bg-white">
          {rules.shifts.map((shift, idx) => {
            const isCustomNameEditable = idx >= 3;
            return (
              <div
                key={shift.id}
                className="p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-3">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">
                    {idx + 1}. Vardiya ({shift.code})
                  </span>
                  {isCustomNameEditable ? (
                    <input
                      type="text"
                      value={shift.name}
                      onChange={(e) => updateShift(shift.id, { name: e.target.value }, idx)}
                      placeholder={`Özel vardiya ${idx + 1}`}
                      className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                    />
                  ) : (
                    <div className="px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md">
                      {shift.name}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">
                    Saat Aralığı ({shift.hours}s)
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="time"
                      value={shift.startTime}
                      onChange={(e) => updateShift(shift.id, { startTime: e.target.value }, idx)}
                      className="w-full px-1.5 py-1.5 text-[11px] font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                    />
                    <span className="text-slate-400 text-xs">-</span>
                    <input
                      type="time"
                      value={shift.endTime}
                      onChange={(e) => updateShift(shift.id, { endTime: e.target.value }, idx)}
                      className="w-full px-1.5 py-1.5 text-[11px] font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">
                    Süre (Saat)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    step={0.5}
                    value={shift.hours}
                    onChange={(e) =>
                      updateShift(
                        shift.id,
                        { hours: Math.max(1, Number(e.target.value) || shift.hours) },
                        idx
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">
                    H.İçi Kişi
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={shift.weekdayCount}
                    onChange={(e) =>
                      updateShift(
                        shift.id,
                        { weekdayCount: Math.max(0, Number(e.target.value) || 0) },
                        idx
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">
                    H.Sonu/Bayram
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={shift.holidayCount}
                    onChange={(e) =>
                      updateShift(
                        shift.id,
                        { holidayCount: Math.max(0, Number(e.target.value) || 0) },
                        idx
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </div>

                <label className="sm:col-span-7 block min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">Sonraki gün için özel durum var mı?</span>
                  <select
                    value={teamNextDay(shift, rules.shifts)}
                    onChange={(e) => updateShift(shift.id, { nextDay: e.target.value }, idx)}
                    data-next-day={shift.id}
                    aria-label={`${shift.name} sonrası sonraki gün`}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  >
                    <option value="auto">Yok (otomatik)</option>
                    <option value="off">Boş Gün (nöbet izni / çıkışı)</option>
                    {rules.shifts
                      .filter((o) => o.id !== shift.id)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.startTime}–{o.endTime})
                        </option>
                      ))}
                  </select>
                </label>
                <label className="sm:col-span-5 block min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 block mb-1">Kısa Ad / Etiket</span>
                  <input
                    value={teamShortName(shift.id, rules.shifts, rules.shortNames)}
                    onChange={(e) => setShortName(shift.id, e.target.value)}
                    maxLength={SHORT_MAX}
                    placeholder="Boş bırakılabilir"
                    data-short={shift.id}
                    aria-label={`${shift.name} kısa adı`}
                    className={shortFieldCls}
                  />
                </label>

                {idx >= 3 && (
                  <label className="sm:col-span-12 flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={shift.isNight}
                      onChange={(e) => updateShift(shift.id, { isNight: e.target.checked }, idx)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span>Bu vardiya gece nöbeti sayılsın (ertesi gün dinlenme ve günaşırı kuralı uygulanır)</span>
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <fieldset className="min-w-0 rounded-lg border border-slate-200 p-3 space-y-2.5" data-testid="team-short-names">
        <legend className="px-1 text-xs font-semibold text-slate-800">Kısa Ad / Etiket</legend>
        <p className="text-[11px] text-slate-500">
          Çizelgede, çalışan ekranında ve çıktılarda (Yazdır, PDF, Excel/CSV) görünecek kısa adlar. Boş bırakılan kısa ad hücrede boş
          görünür; renk ve üzerine gelince çıkan açıklama türünü gösterir. Kurallar, çetele ve hesaplar kısa addan etkilenmez.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...rules, shortNames: teamHourCodeShortNames(rules.shifts) })}
            data-testid="team-short-template-hours"
            className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg"
          >
            Saat Kodu (8/16/24/Boş)
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...rules, shortNames: {} })}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-teal-400 rounded-lg"
          >
            Varsayılan (G/N/A, Nİ, B)
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { code: 'Nİ', label: 'Nöbet İzni / Çıkışı (vardiya sonrası boş gün)' },
            { code: 'B', label: 'Boş (çalışmasın)' },
          ].map(({ code, label }) => (
            <label key={code} className="block min-w-0">
              <span className="text-[11px] font-medium text-slate-500 block mb-1">{label}</span>
              <input
                value={teamShortName(code, rules.shifts, rules.shortNames)}
                onChange={(e) => setShortName(code, e.target.value)}
                maxLength={SHORT_MAX}
                placeholder="Boş bırakılabilir"
                data-short={code}
                aria-label={`${label} kısa adı`}
                className={shortFieldCls}
              />
            </label>
          ))}
        </div>
        {duplicateShorts.length > 0 && (
          <p className="text-[11px] text-amber-800">
            Aynı kısa ad birden fazla türde kullanılıyor: {duplicateShorts.join(', ')}. Çıktıda bu türler birbirinden ayırt edilemez.
          </p>
        )}
      </fieldset>

      {/* Night Spacing, Leave Buffers, 5-Day Weekend & 16h Cap */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
        {hasNightShift && (
          <label className="block">
            <span className="text-xs font-medium text-slate-800 block mb-1">
              Arka arkaya en fazla kaç günaşırı nöbet tutulabilir?
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              placeholder="Sınırsız"
              aria-label="Arka arkaya en fazla günaşırı nöbet sayısı"
              data-testid="max-alternate-input"
              value={rules.maxConsecutiveAlternateNights >= 1 ? rules.maxConsecutiveAlternateNights : ''}
              onChange={(e) => {
                const v = Math.floor(Number(e.target.value));
                onChange({ ...rules, maxConsecutiveAlternateNights: Number.isFinite(v) && v >= 1 ? Math.min(31, v) : 0 });
              }}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              Boş bırakırsanız ya da 0 yazarsanız sınırsız sayılır. 1 = günaşırı yok (Nöbet → Boş → Boş); 2 = Nöbet → Boş → Nöbet → Boş sonrası takip eden güne nöbet yazılmaz.
            </span>
          </label>
        )}

        <label className="block">
          <span className="text-xs font-medium text-slate-800 block mb-1">
            En fazla kaç gün boş kalınabilir?
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={31}
            placeholder="Sınırsız"
            aria-label="Üst üste en fazla boş gün sayısı"
            data-testid="max-days-off-input"
            value={rules.maxConsecutiveDaysOff >= 1 ? rules.maxConsecutiveDaysOff : ''}
            onChange={(e) => {
              const v = Math.floor(Number(e.target.value));
              onChange({ ...rules, maxConsecutiveDaysOff: Number.isFinite(v) && v >= 1 ? Math.min(31, v) : 0 });
            }}
            className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
          <span className="text-[11px] text-slate-500 mt-1 block">
            Nöbetten çıkılan gün (Nİ) dahil üst üste boş kalınabilecek en fazla gün sayısıdır. Boş bırakırsanız ya da 0 yazarsanız sınırsız sayılır.
          </span>
        </label>

        <div className={`space-y-2 p-3 rounded-lg bg-teal-50/30 border border-teal-200/80 ${hasNightShift ? 'sm:col-span-2' : ''}`}>
          <label className="block">
            <span className="text-xs font-semibold text-slate-900 block mb-1">
              En fazla fazla mesai farkı (saat)
            </span>
            <div className="relative">
              <input
                type="number"
                min={0}
                max={72}
                value={rules.maxHourGap > 0 ? rules.maxHourGap : ''}
                placeholder="Otomatik"
                data-testid="team-max-ot-gap"
                aria-label="En fazla fazla mesai farkı (saat)"
                onChange={(e) =>
                  onChange({
                    ...rules,
                    maxHourGap: Math.max(0, Math.min(200, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono font-semibold text-teal-900 tabular-nums border border-teal-300 bg-white rounded-lg pr-12 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-teal-700">
                saat
              </span>
            </div>
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {[0, 8, 12, 16, 24].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ ...rules, maxHourGap: preset })}
                className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border transition-colors ${
                  rules.maxHourGap === preset
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                }`}
              >
                {preset === 0 ? 'Otomatik' : `${preset}s`}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-600 block">
            Fazla mesai = çalışılan − zorunlu saat; yıllık izin ve rapor hafta içi {rules.annualLeaveHoursPerDay} saat, hafta sonu ve resmî tatilde 0 saat sayılır. Dağıtım kişiler arası farkı bu sınıra çekmeye çalışır; tutmazsa nedeni tek satırda yazılır. Boş ya da 0 = otomatik (esnek): hedef en uzun bir vardiyanın saatidir.
          </span>
        </div>
      </div>

      {/* 5-day Annual Leave Weekend Rule & Fairness Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-800">
          5 Günlük Yıllık İzin Hafta Sonu Kuralı
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-50">
            <input
              type="checkbox"
              checked={rules.fiveDayLeavePrevWeekendOff}
              onChange={(e) =>
                onChange({ ...rules, fiveDayLeavePrevWeekendOff: e.target.checked })
              }
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              <strong className="font-medium text-slate-900">Önceki hafta sonu boş</strong>
              <span className="block text-[11px] text-slate-500">
                5+ gün yıllık izin öncesi Cmt–Paz vardiya yazılmaz.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-50">
            <input
              type="checkbox"
              checked={rules.fiveDayLeaveNextWeekendOff}
              onChange={(e) =>
                onChange({ ...rules, fiveDayLeaveNextWeekendOff: e.target.checked })
              }
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              <strong className="font-medium text-slate-900">Sonraki hafta sonu boş</strong>
              <span className="block text-[11px] text-slate-500">
                5+ gün yıllık izin sonrası Cmt–Paz vardiya yazılmaz.
              </span>
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={rules.balanceWeekends}
              onChange={(e) => onChange({ ...rules, balanceWeekends: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>Hafta sonu ve bayram nöbetlerini eşit dağıt</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={rules.balanceFridays}
              onChange={(e) => onChange({ ...rules, balanceFridays: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>Cuma nöbetlerini dengeli dağıt</span>
          </label>
        </div>
      </div>

      {/* Work Areas Setup (Multiple zones with fair rotation) */}
      <div className="space-y-3 pt-2 border-t border-slate-200">
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">
            Kaç farklı çalışma alanına bakıyorsunuz?
          </label>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {WORK_AREA_OPTIONS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => handleWorkAreaCountChange(cnt)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  workAreaCount === cnt
                    ? 'bg-white text-teal-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cnt === 1 ? '1 (Tek alan)' : `${cnt} Alan`}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            {workAreaCount === 1
              ? 'Tüm çalışanlar tek bir alanda görevlendirilir.'
              : 'Çalışma alanlarını isimlendirin; çizelge aynı kişileri farklı alanlara dengeli ve hakkaniyetli dağıtır.'}
          </p>
        </div>

        {workAreaCount > 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {workAreas.map((area, idx) => (
              <label key={area.id} className="block">
                <span className="text-[11px] font-medium text-slate-600 block mb-1">
                  {idx + 1}. Çalışma Alanı Adı
                </span>
                <input
                  type="text"
                  value={area.name}
                  onChange={(e) => handleWorkAreaNameChange(area.id, e.target.value)}
                  placeholder={`Örn. Alan ${idx + 1}`}
                  className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Team-wide Request Visibility Question */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-800">
          Ekipteki herkes gelen izin taleplerini görebilsin mi?
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onChange({ ...rules, shareRequestsWithTeam: true })}
            className={`text-left p-3 rounded-lg border transition-colors ${
              rules.shareRequestsWithTeam !== false
                ? 'border-teal-600 bg-teal-50/60 text-teal-950'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className="text-xs font-semibold">Evet, herkes görsün</div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Bir çalışan talep gönderdiğinde ekipteki tüm üyeler talepler listesinde görebilir.
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...rules, shareRequestsWithTeam: false })}
            className={`text-left p-3 rounded-lg border transition-colors ${
              rules.shareRequestsWithTeam === false
                ? 'border-teal-600 bg-teal-50/60 text-teal-950'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className="text-xs font-semibold">Hayır, sadece ben göreyim</div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Çalışanlar yalnızca kendi taleplerini görür; diğer talepler gizli kalır.
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

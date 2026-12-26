import { ShiftDefinition, Team, TeamRules, WorkArea } from '../types';

export const PROFESSION_OPTIONS = [
  'Hemşire',
  'Doktor',
  'Polis',
  // 50 vardiyalı çalışabilecek meslek
  'Paramedik',
  'ATT (Acil Tıp Teknisyeni)',
  'Ebe',
  'Sağlık Memuru',
  'Anestezi Teknikeri',
  'Radyoloji Teknikeri',
  'Laboratuvar Teknikeri',
  'Diş Hekimi',
  'Eczacı',
  'Fizyoterapist',
  'Diyaliz Teknikeri',
  'Perfüzyonist',
  'Hasta Bakıcı',
  'Veteriner Hekim',
  'İtfaiyeci',
  'Özel Güvenlik Görevlisi',
  'Zabıta Memuru',
  'Jandarma',
  'Sahil Güvenlik Personeli',
  'İnfaz ve Koruma Memuru',
  'Gümrük Muhafaza Memuru',
  'AFAD Arama Kurtarma Teknisyeni',
  '112 Çağrı Merkezi Operatörü',
  'Hava Trafik Kontrolörü',
  'Pilot',
  'Kabin Memuru',
  'Uçak Bakım Teknisyeni',
  'Havalimanı Yer Hizmetleri Personeli',
  'Gemi Kaptanı',
  'Gemi Makinisti',
  'Liman Operatörü',
  'Makinist (Demiryolu)',
  'Otobüs / Metro Sürücüsü',
  'Ambulans Şoförü',
  'Lojistik ve Depo Görevlisi',
  'Ağır Vasıta Şoförü',
  'Kargo ve Kurye Görevlisi',
  'Fabrika Üretim Operatörü',
  'CNC Operatörü',
  'Kalite Kontrol Uzmanı',
  'Enerji Santrali Operatörü',
  'Elektrik Teknikeri',
  'Makine Bakım Teknikeri',
  'Sistem / Ağ Yöneticisi (IT)',
  'Siber Güvenlik Analisti (SOC)',
  'Çağrı Merkezi Müşteri Temsilcisi',
  'Otel Resepsiyonisti',
  'Aşçı / Şef',
  'Garson / Servis Personeli',
  'Fırıncı / Unlu Mamuller Ustası',
  'Diğer',
];

/** Computes shift duration in hours from HH:MM start & end strings (handles overnight wrap & 24h) */
export function calcHoursBetween(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 8;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 8;
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  let diff = endMin - startMin;
  if (diff <= 0) diff += 24 * 60; // overnight or 24h full cycle
  return Math.round((diff / 60) * 10) / 10;
}

/**
 * Generates or adjusts the list of ShiftDefinitions based on requested shift count:
 * - 1 shift: only Gündüz
 * - 2 shifts: Gündüz, Gece
 * - 3 shifts: Gündüz, Gece, Aracı
 * - 4+ shifts: Gündüz, Gece, Aracı, then manager-named custom shifts
 */
export function syncShiftsForCount(
  count: number,
  existing: ShiftDefinition[] = []
): ShiftDefinition[] {
  const safeCount = Math.max(1, Math.min(8, Math.floor(count)));
  const result: ShiftDefinition[] = [];

  const getExistingById = (id: string) => existing.find((s) => s.id === id);

  // Slot 1: Gündüz (always present)
  const existingDay = getExistingById('day') ?? existing.find((s) => s.category === 'day');
  result.push(
    existingDay
      ? { ...existingDay, id: 'day', name: 'Gündüz', category: 'day', isNight: false }
      : {
          id: 'day',
          code: 'G',
          name: 'Gündüz',
          category: 'day',
          startTime: '08:00',
          endTime: '16:00',
          hours: 8,
          weekdayCount: 3,
          holidayCount: 0,
          isNight: false,
        }
  );

  // Slot 2: Gece (when count >= 2)
  if (safeCount >= 2) {
    const existingNight = getExistingById('night') ?? existing.find((s) => s.category === 'night');
    result.push(
      existingNight
        ? { ...existingNight, id: 'night', name: 'Gece', category: 'night', isNight: true }
        : {
            id: 'night',
            code: 'N',
            name: 'Gece',
            category: 'night',
            startTime: '16:00',
            endTime: '08:00',
            hours: 16,
            weekdayCount: 2,
            holidayCount: 2,
            isNight: true,
          }
    );
  }

  // Slot 3: Aracı (when count >= 3)
  if (safeCount >= 3) {
    const existingMid =
      getExistingById('mid') ?? existing.find((s) => s.category === 'intermediate');
    result.push(
      existingMid
        ? { ...existingMid, id: 'mid', name: 'Aracı', category: 'intermediate', isNight: false }
        : {
            id: 'mid',
            code: 'A',
            name: 'Aracı',
            category: 'intermediate',
            startTime: '12:00',
            endTime: '20:00',
            hours: 8,
            weekdayCount: 1,
            holidayCount: 1,
            isNight: false,
          }
    );
  }

  // Slot 4+: custom manager-named shifts
  for (let i = 4; i <= safeCount; i++) {
    const id = `custom_${i}`;
    const existingCustom = getExistingById(id);
    result.push(
      existingCustom
        ? { ...existingCustom, id, category: 'custom' }
        : {
            id,
            code: `V${i}`,
            name: `Vardiya ${i}`,
            category: 'custom',
            startTime: '10:00',
            endTime: '18:00',
            hours: 8,
            weekdayCount: 1,
            holidayCount: 0,
            isNight: false,
          }
    );
  }

  return result;
}

/** Builds a clean short display code from a custom shift name */
export function deriveShiftCode(name: string, fallbackIndex: number): string {
  const cleaned = name.trim().toLocaleUpperCase('tr');
  if (!cleaned) return `V${fallbackIndex}`;
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).slice(0, 3);
  }
  return cleaned.slice(0, 2);
}

/** Builds or adjusts named work areas while preserving existing custom names */
export function syncWorkAreasForCount(
  count: number,
  existing: WorkArea[] = []
): WorkArea[] {
  const safeCount = Math.max(1, Math.min(8, Math.floor(count)));
  if (safeCount <= 1) return [];
  const result: WorkArea[] = [];
  for (let i = 1; i <= safeCount; i++) {
    const id = `area_${i}`;
    const prev = existing.find((a) => a.id === id) ?? existing[i - 1];
    result.push({
      id,
      name: prev?.name?.trim() ? prev.name : `Alan ${i}`,
    });
  }
  return result;
}

/** Returns a compact short label for displaying a work area inside a matrix cell */
export function getWorkAreaShort(areaName: string): string {
  const cleaned = areaName.trim();
  if (!cleaned) return '';
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    // e.g. "Servis 1" -> "S1", "Üretim A" -> "ÜA"
    return (words[0][0] + words[1].slice(0, 2)).toLocaleUpperCase('tr');
  }
  return cleaned.slice(0, 4);
}

/** Finds a work area name by id */
export function getWorkAreaName(
  areaId: string | undefined,
  workAreas: WorkArea[] = []
): string {
  if (!areaId) return '';
  return workAreas.find((a) => a.id === areaId)?.name ?? '';
}

/**
 * Overtime gap limit in hours. 0 means automatic: the hours of the longest shift
 * (one shift's difference cannot be avoided when shifts are whole).
 */
export function hourGapLimit(rules: TeamRules): number {
  if (rules.maxHourGap > 0) return rules.maxHourGap;
  return Math.max(8, ...rules.shifts.map((s) => s.hours || 0));
}

/** "≤ 16s" or "otomatik (≤ 24s)" */
export function hourGapText(rules: TeamRules): string {
  return rules.maxHourGap > 0 ? `≤ ${rules.maxHourGap}s` : `otomatik (≤ ${hourGapLimit(rules)}s)`;
}

export function createDefaultRules(shiftCount = 2): TeamRules {
  return {
    shiftCount,
    shifts: syncShiftsForCount(shiftCount),
    weeklyHours: 40,
    maxHourGap: 16,
    maxConsecutiveAlternateNights: 2, // En fazla 2 günaşırı (N - Nİ - N - Nİ)
    maxConsecutiveDaysOff: 3, // Nöbetten çıkılan gün dahil en fazla 3 gün boş
    annualLeaveBufferBefore: 0,
    annualLeaveBufferAfter: 0,
    fiveDayLeavePrevWeekendOff: true,
    fiveDayLeaveNextWeekendOff: true,
    annualLeaveHoursPerDay: 8,
    balanceWeekends: true,
    balanceFridays: true,
    shareRequestsWithTeam: true,
    workAreaCount: 1,
    workAreas: [],
    periodLength: 'month',
  };
}

/** Generates a unique human-friendly 6-character team join code */
/** Canonical form of a team join code: surrounding spaces removed, upper case. */
export function normalizeTeamCode(code: string): string {
  return (code ?? '').trim().toUpperCase();
}

export function generateTeamCode(existingTeams: Team[]): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const taken = new Set(existingTeams.map((t) => normalizeTeamCode(t.code)));
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!taken.has(code)) return code;
  }
  return `OV${String(Date.now()).slice(-4)}`;
}

/** Returns human-readable Turkish description of a cell code */
/** Default Kısa Ad of a team cell code (shift code, Nİ, B …). */
export function defaultTeamShortName(code: string, shifts: ShiftDefinition[]): string {
  const sh = shifts.find((x) => x.id === code);
  return sh ? sh.code : code;
}

/** Kısa Ad / Etiket shown in the grid and outputs; '' leaves the cell empty (colour and tooltip stay). */
export function teamShortName(code: string, shifts: ShiftDefinition[], shortNames?: Record<string, string>): string {
  if (!code) return '';
  if (code === 'Yİ' || code === 'R') return code;
  const v = shortNames?.[code];
  return typeof v === 'string' ? v : defaultTeamShortName(code, shifts);
}

/** "Saat Kodu (8/16/24/Boş)": every shift shows its hours, Nİ and B stay empty. */
export function teamHourCodeShortNames(shifts: ShiftDefinition[]): Record<string, string> {
  const out: Record<string, string> = { 'Nİ': '', B: '' };
  for (const s of shifts) out[s.id] = String(Math.round(s.hours * 10) / 10).replace('.', ',');
  return out;
}

export function getCellDisplayInfo(
  code: string,
  shifts: ShiftDefinition[],
  shortNames?: Record<string, string>
): { short: string; label: string; toneClass: string } {
  const info = baseCellDisplayInfo(code, shifts);
  return code ? { ...info, short: teamShortName(code, shifts, shortNames) } : info;
}

function baseCellDisplayInfo(
  code: string,
  shifts: ShiftDefinition[]
): { short: string; label: string; toneClass: string } {
  if (code === 'Nİ') {
    return {
      short: 'Nİ',
      label: 'Nöbet İzni (Dinlenme)',
      toneClass: 'bg-slate-100 text-slate-500 font-medium',
    };
  }
  if (code === 'Yİ') {
    return {
      short: 'Yİ',
      label: 'Yıllık İzin (8s)',
      toneClass: 'bg-amber-50 text-amber-900 font-semibold border-amber-200/80',
    };
  }
  if (code === 'R') {
    return {
      short: 'R',
      label: 'Rapor (sağlık izni)',
      toneClass: 'bg-orange-50 text-orange-900 font-semibold border-orange-200/80',
    };
  }
  if (code === 'B') {
    return {
      short: 'B',
      label: 'Boşluk / İzin (0s)',
      toneClass: 'bg-rose-50 text-rose-800 font-semibold border-rose-200/80',
    };
  }
  if (code === 'Hİ') {
    return {
      short: 'Hİ',
      label: 'Haftalık İzin (0s)',
      toneClass: 'bg-teal-50 text-teal-800 font-semibold border-teal-200/80',
    };
  }
  const shift = shifts.find((s) => s.id === code);
  if (shift) {
    if (shift.category === 'day') {
      return {
        short: shift.code,
        label: `${shift.name} (${shift.startTime}–${shift.endTime}, ${shift.hours}s)`,
        toneClass: 'bg-sky-50 text-sky-900 font-semibold border-sky-200/70',
      };
    }
    if (shift.category === 'night' || shift.isNight) {
      return {
        short: shift.code,
        label: `${shift.name} (${shift.startTime}–${shift.endTime}, ${shift.hours}s)`,
        toneClass: 'bg-teal-50 text-teal-900 font-semibold border-teal-200/80',
      };
    }
    if (shift.category === 'intermediate') {
      return {
        short: shift.code,
        label: `${shift.name} (${shift.startTime}–${shift.endTime}, ${shift.hours}s)`,
        toneClass: 'bg-indigo-50 text-indigo-900 font-semibold border-indigo-200/80',
      };
    }
    return {
      short: shift.code,
      label: `${shift.name} (${shift.startTime}–${shift.endTime}, ${shift.hours}s)`,
      toneClass: 'bg-violet-50 text-violet-900 font-semibold border-violet-200/80',
    };
  }
  return {
    short: '',
    label: 'Boş',
    toneClass: '',
  };
}

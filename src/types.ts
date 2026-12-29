export type UserRole = 'manager' | 'employee';

export interface UserAccount {
  id: string;
  name: string;
  username: string; // email or username
  password: string;
  role: UserRole;
  teamId: string;
  /** Linked roster member id for employee accounts */
  memberId?: string;
}

export type ShiftCategory = 'day' | 'night' | 'intermediate' | 'custom';

export interface ShiftDefinition {
  id: string;
  code: string; // e.g. 'G', 'N', 'A', 'V4'
  name: string; // e.g. 'Gündüz', 'Gece', 'Aracı', custom
  category: ShiftCategory;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  hours: number;
  weekdayCount: number;
  holidayCount: number; // Weekends, special days & public holidays
  isNight: boolean; // If true, next day is strictly off (Nİ) and günaşırı spacing applies
  /** "Sonraki gün için özel durum": 'auto', 'off' (boş gün) or another shift id. Default: night → 'off', others → 'auto' */
  nextDay?: string;
}

export interface WorkArea {
  id: string;
  name: string;
}

/** İzin tipi: hafta içi / hafta sonu / rastgele (aylık dengeye göre). */
export type WeeklyLeaveType = 'weekday' | 'weekend' | 'random';
/** Haftalık izin günü sayısı: 1, 2 ya da 'random' (haftadan haftaya 1–2 arası değişir). */
export type WeeklyLeaveCount = 1 | 2 | 'random';
/** @deprecated Tek alanlı eski model; artık weeklyLeaveType + weeklyLeaveCount kullanılıyor. */
export type WeeklyLeaveMode = '1' | '2' | 'weekend' | 'random';

export interface TeamMember {
  id: string;
  name: string;
  active: boolean;
  exemptFromNight: boolean;
  /** Haftalık izin günü sayısı (1, 2 veya 'random'); eksik = 1. İzin tipi 'random' iken etkisizdir. */
  weeklyLeaveCount?: WeeklyLeaveCount;
  /** Haftalık izin tipi; eksik = 'random' (bugünkü davranış, zorlanan gün yok). */
  weeklyLeaveType?: WeeklyLeaveType;
  /** @deprecated Eski tek alanlı model; geriye dönük uyumluluk için okunur. */
  weeklyLeaveMode?: WeeklyLeaveMode;
  /**
   * "Özel Durum · Sadece X vardiyası": doluysa bu kişi yalnızca bu vardiya kimliğine yazılır;
   * diğer iş vardiyaları motorda engellenir. Geçersiz/silinmiş vardiya kimliği yok sayılır.
   */
  shiftRestriction?: string;
  /**
   * "Özel Durum · Part-Time": doluysa kişinin zorunlu/hedef saati owed yerine bu sözleşme
   * saatine göre hesaplanır (haftalık ya da aylık). Fazla mesai = çalışılan − hedef.
   */
  partTime?: { period: 'weekly' | 'monthly'; hours: number };
  linkedUserId?: string;
  joinedViaCode?: boolean;
  /** Employees joining via team code require manager approval before entering the team */
  approvalStatus?: 'approved' | 'pending';
}

export type RequestType = 'nobet' | 'bosluk' | 'yillik_izin' | 'gunduz' | 'rapor';
export type RequestStatus = 'bekliyor' | 'onaylandi' | 'reddedildi';

export interface ShiftRequest {
  id: string;
  teamId: string;
  memberId: string;
  type: RequestType;
  dates: string[]; // Sorted YYYY-MM-DD array (supports single, multi-select, or range!)
  status: RequestStatus;
  note?: string;
  createdAt: string;
}

export interface DayOverride {
  shiftCounts?: Record<string, number>; // shiftId -> count override
  isHoliday?: boolean;
  holidayName?: string;
  isAdminLeave?: boolean;
  /** Number of administrative leave hours for this day (e.g. 8 full day, 3 or 5 partial) */
  adminLeaveHours?: number;
}

export interface TeamRules {
  shiftCount: number; // 1, 2, 3, 4+
  shifts: ShiftDefinition[];
  /** "Haftalık zorunlu çalışma süresi" — weekly mandatory hours (default 40); drives daily owed hours */
  weeklyHours?: number;
  /** Maximum allowed hours spread between active comparable staff (default 16) */
  maxHourGap: number;
  /** Maximum consecutive alternating-day (every-other-day / günaşırı) night shifts allowed in a row (1 = no günaşırı, 2 = N-off-N-off, 3 = N-off-N-off-N-off, etc.) */
  maxConsecutiveAlternateNights: number;
  /** Max consecutive days off allowed including post-call rest day Nİ (0 = unlimited) */
  maxConsecutiveDaysOff: number;
  /** Free buffer days strictly BEFORE an approved annual leave block */
  annualLeaveBufferBefore: number;
  /** Free buffer days strictly AFTER an approved annual leave block */
  annualLeaveBufferAfter: number;
  /** If an employee takes >= 5 consecutive annual leave days, keep preceding weekend free */
  fiveDayLeavePrevWeekendOff: boolean;
  /** If an employee takes >= 5 consecutive annual leave days, keep following weekend free */
  fiveDayLeaveNextWeekendOff: boolean;
  /** Annual leave counts as 8 worked hours per leave day (fixed per requirement) */
  annualLeaveHoursPerDay: number;
  /** Balance weekend/holiday night shifts fairly */
  balanceWeekends: boolean;
  /** Balance Friday night shifts fairly */
  balanceFridays: boolean;
  /** Whether everyone on the team can see incoming leave/shift requests */
  shareRequestsWithTeam: boolean;
  /** Number of distinct work areas the manager oversees (1 = single area) */
  workAreaCount: number;
  /** Named work areas when workAreaCount > 1 */
  workAreas: WorkArea[];
  /** "Vardiya programınız kaç günlük olacak?" (default 1 Ay) */
  periodLength?: 'week' | 'twoWeeks' | 'month' | 'threeMonths';
  /** Kısa Ad / Etiket per shift id and for 'Nİ' / 'B' (empty string = empty cell). Missing = default code. */
  shortNames?: Record<string, string>;
}

export interface ScheduleCell {
  /** ShiftDefinition.id OR special code: '' | 'Nİ' | 'Yİ' | 'R' (rapor) | 'B' */
  code: string;
  /** Assigned work area id when team.rules.workAreas.length > 1 */
  areaId?: string;
  locked?: boolean;
  /** Source hint for UI tooltip */
  source?: 'manual' | 'request' | 'leave_buffer' | 'leave_weekend' | 'post_call' | 'auto';
}

export interface MonthSchedule {
  cells: Record<string, Record<number, ScheduleCell>>; // memberId -> day -> cell (manager draft / live working copy)
  overrides: Record<number, DayOverride>;
  generatedAt?: string;
  published?: boolean;
  publishedAt?: string;
  /** Snapshot visible to employees when published=true */
  publishedCells?: Record<string, Record<number, ScheduleCell>>;
  /**
   * Manager-chosen staff lists for specific days (day -> member ids). On those days the
   * generator only assigns shifts to the listed members; conflicts produce warnings, not locks.
   */
  dayAssignments?: Record<number, string[]>;
  /** Result of the last automatic generation (weekend balance badge + constraint notes) */
  balanceReport?: WeekendBalanceReport;
}

export interface WeekendBalanceRow {
  memberId: string;
  name: string;
  /** Weekend/holiday days the member could work this month (not on leave/report/blank, allowed by day lists) */
  available: number;
  /** Weekend/holiday duty shifts assigned this month */
  duties: number;
  /** Fair share for this month given availability, including carried-in deficit */
  expected: number;
  /** Deficit carried in from previous months (positive = owed duties) */
  carryIn: number;
}

export interface WeekendBalanceReport {
  generatedAt: string;
  /** True when every member is within ±1 of their availability-fair weekend share */
  withinOne: boolean;
  /** Largest |duties - expected| among members */
  spread: number;
  rows: WeekendBalanceRow[];
  zeroNotes: string[];
  assignmentNotes: string[];
  /** Spreads of nöbet / mesai / günaşırı counts between people (same report as Hızlı Liste) */
  balance?: { dutySpread: number; mesaiSpread: number; alternateSpread: number; offViolations: number; overtimeSpread?: number; overtimeRung?: number; overtimeLimit?: number; belowOwed?: number };
  people?: { memberId: string; name: string; duty: number; mesai: number; alternate: number; note?: string }[];
}

/** History-derived balancing input (built from the manager-only tally) */
export interface BalanceHistory {
  /** Positive = member worked fewer weekend duties than their availability-fair share */
  weekendCarry: Record<string, number>;
  /** Number of special days (holidays, 14 Şubat) worked */
  specialCounts: Record<string, number>;
  monthsUsed: number;
}

export interface Team {
  id: string;
  name: string; // Birim / Ekip adı
  code: string; // Unique join code (Oturum Kodu)
  /** Manager-only visible profession field */
  profession: string;
  managerId: string;
  rules: TeamRules;
  members: TeamMember[];
  requests: ShiftRequest[];
  schedules: Record<string, MonthSchedule>; // YYYY-MM -> MonthSchedule
  createdAt: string;
}

export interface AppDatabase {
  users: UserAccount[];
  teams: Team[];
  currentUserId: string | null;
}

export interface CalendarDay {
  day: number;
  dateStr: string;
  weekdayIndex: number; // 0 = Mon ... 6 = Sun
  weekdayShort: string;
  weekdayFull: string;
  isWeekend: boolean;
  isFriday: boolean;
  isHoliday: boolean;
  isHalfDay?: boolean;
  isAdminLeave?: boolean;
  adminLeaveHours?: number;
  holidayName?: string;
  isToday: boolean;
  requiredCounts: Record<string, number>; // shiftId -> count
  hasOverride: boolean;
}

export interface MemberStats {
  memberId: string;
  name: string;
  exemptFromNight: boolean;
  countsByShift: Record<string, number>;
  totalNightShifts: number;
  weekendHolidayNightShifts: number;
  fridayNightShifts: number;
  restDays: number;
  annualLeaveDays: number;
  blankOffDays: number; // Boşluk requested/assigned
  workedHours: number;
  annualLeaveHours: number; // 8h per annual leave day
  /** Sick-leave (rapor) days; credited like annual leave hours */
  reportDays: number;
  reportHours: number;
  totalHours: number; // workedHours + annualLeaveHours + reportHours
  diffFromAverage: number;
  /** Owed hours after izin / rapor (the days' owed hours are taken off), as in Hızlı Liste */
  requiredHours: number;
  /** workedHours − requiredHours (the same "Fazla Mesai" as Hızlı Liste) */
  overtimeHours: number;
  areaCounts?: Record<string, number>;
}

export interface DayCoverage {
  day: number;
  actualByShift: Record<string, number>;
  targetByShift: Record<string, number>;
  isAllOk: boolean;
}

export interface FairnessSummary {
  activeCount: number;
  minHours: number;
  maxHours: number;
  spreadHours: number;
  averageHours: number;
  isGapCompliant: boolean;
  minWeekendShifts: number;
  maxWeekendShifts: number;
  totalRequiredSlots: number;
  totalFilledSlots: number;
  underfilledDays: number[];
  comparisonMemberIds: string[];
  hasBlankOffMembers: boolean;
  workDays: number;
  mandatoryMonthlyHours: number;
}

export type ManagerView = 'schedule' | 'fairness' | 'requests' | 'staff' | 'quick' | 'cetele' | 'messages' | 'settings';
export type EmployeeView = 'schedule' | 'requests';

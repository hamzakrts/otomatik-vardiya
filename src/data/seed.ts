import { AppDatabase, ShiftRequest, Team, TeamMember, UserAccount } from '../types';
import { buildMonthCalendar, getMonthKey } from '../utils/calendar';
import { generateFairSchedule } from '../utils/scheduler';
import { createDefaultRules } from '../utils/shifts';

export function buildInitialDatabase(): AppDatabase {
  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const mk = getMonthKey(year, monthIndex);

  const teamId = 'team-demo-1';
  const managerUserId = 'usr-mgr-1';
  const empUserId = 'usr-emp-1';

  const members: TeamMember[] = [
    { id: 'mb-01', name: 'Ayşe Yılmaz', active: true, exemptFromNight: false, linkedUserId: empUserId, joinedViaCode: true },
    { id: 'mb-02', name: 'Fatma Şahin', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-03', name: 'Mehmet Öztürk', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-04', name: 'Selin Arslan', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-05', name: 'Caner Koç', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-06', name: 'Merve Çelik', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-07', name: 'Emre Yıldız', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-08', name: 'Burcu Aksoy', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-09', name: 'Gökhan Kurt', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-10', name: 'Deniz Erdoğan', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-11', name: 'Hakan Polat', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-12', name: 'Zeynep Aydın', active: true, exemptFromNight: false, joinedViaCode: true },
  ];

  const rules = createDefaultRules(2);
  rules.maxConsecutiveDaysOff = 5;
  // Ensure comfortable full-coverage staffing on 12 staff with günaşırı & buffers
  rules.shifts = rules.shifts.map((s) => {
    if (s.category === 'day') {
      return { ...s, weekdayCount: 3, holidayCount: 0, startTime: '08:00', endTime: '16:00', hours: 8 };
    }
    if (s.category === 'night') {
      return { ...s, weekdayCount: 2, holidayCount: 2, startTime: '16:00', endTime: '08:00', hours: 16 };
    }
    return s;
  });

  const requests: ShiftRequest[] = [
    {
      id: 'req-01',
      teamId,
      memberId: 'mb-02',
      type: 'yillik_izin',
      dates: [`${mk}-07`, `${mk}-08`, `${mk}-09`, `${mk}-10`, `${mk}-11`],
      status: 'onaylandi',
      note: 'Planlı 5 günlük yıllık izin',
      createdAt: `${mk}-01T09:00:00Z`,
    },
    {
      id: 'req-02',
      teamId,
      memberId: 'mb-09',
      type: 'bosluk',
      dates: [`${mk}-15`, `${mk}-16`],
      status: 'onaylandi',
      note: 'Şehir dışı mazeret',
      createdAt: `${mk}-01T11:30:00Z`,
    },
    {
      id: 'req-03',
      teamId,
      memberId: 'mb-01',
      type: 'nobet',
      dates: [`${mk}-18`],
      status: 'bekliyor',
      note: 'Cuma nöbeti tercihi',
      createdAt: `${mk}-02T14:00:00Z`,
    },
  ];

  const calendarDays = buildMonthCalendar(year, monthIndex, rules, {});
  const generated = generateFairSchedule(members, calendarDays, requests, rules, {
    cells: {},
    overrides: {},
  });

  const demoTeam: Team = {
    id: teamId,
    name: 'Acil Servis Ekibi',
    code: 'OTV482',
    profession: 'Hemşire',
    managerId: managerUserId,
    rules,
    members,
    requests,
    schedules: {
      [mk]: {
        cells: generated.cells,
        overrides: {},
        generatedAt: new Date().toISOString(),
        published: true,
        publishedAt: new Date().toISOString(),
        publishedCells: JSON.parse(JSON.stringify(generated.cells)),
      },
    },
    createdAt: new Date().toISOString(),
  };

  const users: UserAccount[] = [
    {
      id: managerUserId,
      name: 'Elif Kaya',
      username: 'yonetici',
      password: 'yonetici123',
      role: 'manager',
      teamId,
    },
    {
      id: empUserId,
      name: 'Ayşe Yılmaz',
      username: 'calisan',
      password: 'calisan123',
      role: 'employee',
      teamId,
      memberId: 'mb-01',
    },
  ];

  return {
    users,
    teams: [demoTeam],
    // Start logged out OR wait—let's check UX:
    // User asked for "uygulamada hesap oluşturma bölümü olsun", so showing the clean Auth/Onboarding screen on first load
    // with one-click demo buttons ("Örnek Yönetici" / "Örnek Çalışan") AND full register/login tabs makes BOTH discovery and testing effortless!
    currentUserId: null,
  };
}

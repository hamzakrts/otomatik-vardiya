import { AppDatabase, ShiftRequest, Team, TeamMember, UserAccount } from '../types';
import { buildMonthCalendar, getMonthKey } from '../utils/calendar';
import { generateFairSchedule } from '../utils/scheduler';
import { createDefaultRules } from '../utils/shifts';
import type { TeamMessage } from '../lib/remoteDb';
import demoTeamPhoto from '../assets/images/demo-ekip-fotografi.jpg';

/** Demo (örnek) hesaplar ve ekip tamamen bu sabit taslaktan belleğe yüklenir;
 *  Supabase'e hiçbir okuma/yazma yapılmaz, F5 veya çıkışta sıfırlanır. */
export const DEMO_TEAM_ID = 'team-demo-1';
export const DEMO_MANAGER_USER_ID = 'usr-mgr-1';
export const DEMO_EMPLOYEE_USER_ID = 'usr-emp-1';

/** Taslak ekipte soyadlar tek harf + nokta; her ekranda aynı biçim kullanılır. */
export const DEMO_MANAGER_NAME = 'Elif K.';
export const DEMO_EMPLOYEE_NAME = 'Ayşe Y.';

export function buildInitialDatabase(): AppDatabase {
  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const mk = getMonthKey(year, monthIndex);

  const teamId = DEMO_TEAM_ID;
  const managerUserId = DEMO_MANAGER_USER_ID;
  const empUserId = DEMO_EMPLOYEE_USER_ID;

  const members: TeamMember[] = [
    { id: 'mb-01', name: 'Ayşe Y.', active: true, exemptFromNight: false, linkedUserId: empUserId, joinedViaCode: true },
    { id: 'mb-02', name: 'Fatma Ş.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-03', name: 'Mehmet Ö.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-04', name: 'Selin A.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-05', name: 'Caner K.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-06', name: 'Merve Ç.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-07', name: 'Emre Y.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-08', name: 'Burcu A.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-09', name: 'Gökhan K.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-10', name: 'Deniz E.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-11', name: 'Hakan P.', active: true, exemptFromNight: false, joinedViaCode: true },
    { id: 'mb-12', name: 'Zeynep A.', active: true, exemptFromNight: false, joinedViaCode: true },
  ];

  const rules = createDefaultRules(2);
  rules.maxConsecutiveDaysOff = 5;
  // 12 kişilik örnek ekip, aylık zorunlu süreyi tamamlayıp ~+8 saat fazla mesai yapacak
  // şekilde kadrolanır: hafta içi 5 gündüz + 3 gece, hafta sonu/tatil 2 gece nöbeti.
  rules.shifts = rules.shifts.map((s) => {
    if (s.category === 'day') {
      return { ...s, weekdayCount: 5, holidayCount: 0, startTime: '08:00', endTime: '16:00', hours: 8 };
    }
    if (s.category === 'night') {
      return { ...s, weekdayCount: 3, holidayCount: 2, startTime: '16:00', endTime: '08:00', hours: 16 };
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
      name: DEMO_MANAGER_NAME,
      username: 'yonetici',
      password: 'yonetici123',
      role: 'manager',
      teamId,
    },
    {
      id: empUserId,
      name: DEMO_EMPLOYEE_NAME,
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
    currentUserId: null,
  };
}

/**
 * Örnek ekip sohbeti: tamamen yerel, sabit taslak mesajlar. Gönderen adları da tek harf
 * soyadlıdır; bir mesajda sabit "örnek fotoğraf" (pakete gömülü görsel) bulunur. Demo
 * oturumunda Supabase'den mesaj okunmaz/yazılmaz.
 */
export function buildDemoMessages(): TeamMessage[] {
  const at = (daysAgo: number, h: number, m: number): string => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  return [
    {
      id: 'demo-msg-01',
      team_id: DEMO_TEAM_ID,
      sender_user_id: DEMO_MANAGER_USER_ID,
      sender_name: DEMO_MANAGER_NAME,
      body: 'Herkese merhaba 👋 Bu ayın vardiya çizelgesini paylaştım, Çizelgem ekranından kontrol edebilirsiniz.',
      created_at: at(2, 9, 15),
    },
    {
      id: 'demo-msg-02',
      team_id: DEMO_TEAM_ID,
      sender_user_id: 'usr-demo-mb-03',
      sender_name: 'Mehmet Ö.',
      body: 'Eline sağlık Elif Hanım, bu ay hafta sonu dağılımı gerçekten dengeli olmuş.',
      created_at: at(2, 9, 41),
    },
    {
      id: 'demo-msg-03',
      team_id: DEMO_TEAM_ID,
      sender_user_id: 'usr-demo-mb-06',
      sender_name: 'Merve Ç.',
      body: '15-16 için verdiğim boşluk talebim işlenmiş mi acaba?',
      created_at: at(2, 10, 6),
    },
    {
      id: 'demo-msg-04',
      team_id: DEMO_TEAM_ID,
      sender_user_id: DEMO_MANAGER_USER_ID,
      sender_name: DEMO_MANAGER_NAME,
      body: 'Evet Merve, onayladım. O iki gün sana nöbet yazılmayacak.',
      created_at: at(2, 10, 13),
    },
    {
      id: 'demo-msg-05',
      team_id: DEMO_TEAM_ID,
      sender_user_id: DEMO_EMPLOYEE_USER_ID,
      sender_name: DEMO_EMPLOYEE_NAME,
      body: 'Teşekkürler 🙏 Cuma nöbeti için talebimi de ilettim, uygunsa sevinirim.',
      created_at: at(1, 14, 30),
    },
    {
      id: 'demo-msg-06',
      team_id: DEMO_TEAM_ID,
      sender_user_id: DEMO_MANAGER_USER_ID,
      sender_name: DEMO_MANAGER_NAME,
      body: 'Önümüzdeki ayın taslağı da hazır, görüşleriniz olursa buraya yazabilirsiniz.',
      created_at: at(1, 18, 2),
      image_url: demoTeamPhoto,
    },
    {
      id: 'demo-msg-07',
      team_id: DEMO_TEAM_ID,
      sender_user_id: 'usr-demo-mb-05',
      sender_name: 'Caner K.',
      body: 'Süper olmuş, benden onay 👍',
      created_at: at(1, 18, 21),
    },
  ];
}

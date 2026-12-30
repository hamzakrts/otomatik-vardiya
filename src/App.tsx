import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Zap,
  Copy,
  Check,
  Download,
  EyeOff,
  Inbox,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Scale,
  Send,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ScheduleCell,
  AppDatabase,
  DayOverride,
  ManagerView,
  MonthSchedule,
  RequestStatus,
  ShiftRequest,
  Team,
  TeamMember,
  TeamRules,
  UserAccount,
} from './types';
import {
  buildMonthCalendar,
  clampMonthKey,
  formatMonthLabel,
  getCalendarBounds,
  getCalendarYears,
  getMonthKey,
  getNextMonthKey,
  getPrevMonthKey,
  MONTH_NAMES_TR,
  parseMonthKey,
} from './utils/calendar';
import {
  applyApprovedRequestsToCells,
  computeScheduleStats,
} from './utils/scheduler';
import { downloadPrintableScheduleHtml, downloadTeamScheduleCsv } from './utils/export';
import { createDefaultRules, generateTeamCode, hourGapLimit, normalizeTeamCode } from './utils/shifts';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  countMembers,
  DEMO_USER_IDS,
  ensureDemoSeed,
  fetchTeams,
  fetchUserById,
  fetchWorkspaceTeams,
  findTeamByCode,
  insertMember,
  insertTeam,
  insertUser,
  isDemoUsername,
  isUsernameTaken,
  loginUser,
  normalizeTeam,
  normalizeUsername,
  pushTeamDiff,
  sanitizeTeamForViewer,
  updateUserTeam,
} from './lib/remoteDb';
import { buildDemoMessages, buildInitialDatabase } from './data/seed';
import {
  applyQuickListImport,
  countQuickImportOverwrites,
  planQuickListImport,
  QUICK_LIST_MOVE_PROMPT_KEY,
  QUICK_LIST_PENDING_KEY,
  quickStore,
  QuickListResult,
  holdsHardLines,
  nextSeed,
} from './utils/quickList';
import type { KuraCandidate } from './components/DayKuraPanel';
import { buildBalanceHistory, canViewCetele } from './utils/cetele';
import { formatPeriodRange, isWeekly, PERIOD_LABEL, weeklyPeriodsInMonth } from './utils/periods';
import { generateTeamRange, generationRanges } from './utils/teamPeriods';
import { PublicSite } from './components/PublicSite';
import { PUBLIC_PAGE_META, PUBLIC_PAGE_PATHS, PublicPageId } from './data/publicContent';
import { applySeo } from './utils/seo';

// Code-splitting: these views never appear on the public marketing/landing path
// (home, blog, guides), so they load as separate chunks on demand instead of
// bloating the initial bundle that gates the home-page LCP. Behaviour is
// unchanged; only module load timing differs (a brief Suspense fallback the
// first time each authenticated/tool view is opened).
const TeamChat = lazy(() => import('./components/TeamChat').then((m) => ({ default: m.TeamChat })));
const QuickListPage = lazy(() => import('./components/QuickListPage').then((m) => ({ default: m.QuickListPage })));
const DayAssignmentPanel = lazy(() => import('./components/DayAssignmentPanel').then((m) => ({ default: m.DayAssignmentPanel })));
const DayKuraPanel = lazy(() => import('./components/DayKuraPanel').then((m) => ({ default: m.DayKuraPanel })));
const BalanceReportCard = lazy(() => import('./components/BalanceReportCard').then((m) => ({ default: m.BalanceReportCard })));
const CeteleView = lazy(() => import('./components/CeteleView').then((m) => ({ default: m.CeteleView })));
const AuthScreen = lazy(() => import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const EmployeePortal = lazy(() => import('./components/EmployeePortal').then((m) => ({ default: m.EmployeePortal })));
const ScheduleGrid = lazy(() => import('./components/ScheduleGrid').then((m) => ({ default: m.ScheduleGrid })));
const FairnessView = lazy(() => import('./components/FairnessView').then((m) => ({ default: m.FairnessView })));
const RequestsView = lazy(() => import('./components/RequestsView').then((m) => ({ default: m.RequestsView })));
const StaffView = lazy(() => import('./components/StaffView').then((m) => ({ default: m.StaffView })));
const ProfileSettingsView = lazy(() => import('./components/ProfileSettingsView').then((m) => ({ default: m.ProfileSettingsView })));
const PrintPreviewModal = lazy(() => import('./components/PrintPreviewModal').then((m) => ({ default: m.PrintPreviewModal })));
const KuraPage = lazy(() => import('./components/KuraPage').then((m) => ({ default: m.KuraPage })));

/** Fallback shown while a lazily-loaded view chunk is fetched. */
const ChunkFallback = ({ full = false }: { full?: boolean }) => (
  <div
    className={`flex items-center justify-center text-sm text-slate-500 ${
      full ? 'min-h-screen bg-[#F6F8FA]' : 'py-16'
    }`}
  >
    Yükleniyor…
  </div>
);
import { PWAInstallButton } from './components/PWAInstallButton';

type PublicRoute = PublicPageId | 'login' | 'register' | 'kura';

const PATH_TO_ROUTE: Record<string, PublicRoute> = {
  '': 'home',
  '/': 'home',
  ...Object.fromEntries(Object.entries(PUBLIC_PAGE_PATHS).map(([id, path]) => [path, id as PublicPageId])),
  '/giris': 'login',
  '/kaydol': 'register',
  '/kura': 'kura',
};

const ROUTE_TO_PATH: Record<PublicRoute, string> = {
  ...PUBLIC_PAGE_PATHS,
  login: '/giris',
  register: '/kaydol',
  kura: '/kura',
};

/**
 * Public pages live on real paths (/rehber, /gizlilik-politikasi …) so search engines
 * and the AdSense crawler can open each one. Old "#/…" links still work: they are read
 * once and the address is rewritten to the matching path.
 */
function readPublicRoute(): PublicRoute {
  const hash = (window.location.hash || '').replace(/^#/, '');
  if (hash.startsWith('/')) {
    const fromHash = PATH_TO_ROUTE[hash.replace(/\/+$/, '') || '/'];
    if (fromHash) {
      window.history.replaceState(null, '', ROUTE_TO_PATH[fromHash] + window.location.search);
      return fromHash;
    }
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_ROUTE[path] ?? 'home';
}

/** Only the logged-in user's id is kept locally; all team data lives in Supabase. */
const SESSION_KEY = 'otomatik_vardiya_session_v1';
const EMPTY_DB: AppDatabase = { users: [], teams: [], currentUserId: null };

/**
 * Deneme (örnek) hesaplar: giriş yapıldığında ekip/çizelge/talep/mesaj/ayar tamamen
 * kod içindeki sabit taslaktan belleğe yüklenir. Supabase'e hiçbir okuma/yazma yapılmaz,
 * oturum kaydedilmez (F5'te ve çıkışta tertemiz taslağa döner). Gerçek hesaplar etkilenmez.
 */
const DEMO_USER_ID_SET = new Set<string>(Object.values(DEMO_USER_IDS));

function readSessionUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSessionUserId(userId: string | null) {
  try {
    if (userId) window.localStorage.setItem(SESSION_KEY, userId);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage issues
  }
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(EMPTY_DB);
  const [booting, setBooting] = useState<boolean>(() => isSupabaseConfigured && Boolean(readSessionUserId()));
  /** Last team state known to match Supabase; local edits are diffed against it. */
  const syncedTeamsRef = useRef<Map<string, Team>>(new Map());
  /** Current viewer for async refreshes (employees receive teams without manager-only data). */
  const viewerRef = useRef<UserAccount | null>(null);
  const [managerView, setManagerView] = useState<ManagerView>('schedule');
  const [employeeTab, setEmployeeTab] = useState<'schedule' | 'messages'>('schedule');
  const [monthKey, setMonthKeyRaw] = useState<string>(() => {
    const now = new Date();
    return getMonthKey(now.getFullYear(), now.getMonth());
  });
  /** Month navigation never leaves the rolling range (… 31 December of next year). */
  const setMonthKey = useCallback((mk: string) => setMonthKeyRaw(clampMonthKey(mk)), []);
  const calendarBounds = getCalendarBounds();
  const yearOptions = getCalendarYears();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [warningsByKey, setWarningsByKey] = useState<Record<string, string[]>>({});
  const [copiedCode, setCopiedCode] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [newTeamModalOpen, setNewTeamModalOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [renameTeamModalOpen, setRenameTeamModalOpen] = useState(false);
  const [renameTeamValue, setRenameTeamValue] = useState('');
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(() => readPublicRoute());
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' | 'warn' } | null>(null);

  useEffect(() => {
    const onLocationChange = () => {
      setPublicRoute(readPublicRoute());
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  const navigatePublic = useCallback((route: PublicRoute) => {
    setPublicRoute(route);
    const nextPath = ROUTE_TO_PATH[route];
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState(null, '', nextPath);
    }
  }, []);

  // Title, description, canonical, Open Graph/Twitter tags and JSON-LD per public page
  // (search results, shared links, rich results).
  useEffect(() => {
    const meta = PUBLIC_PAGE_META[publicRoute as PublicPageId];
    const title = meta
      ? meta.title
      : publicRoute === 'login'
      ? 'Giriş Yap · Otomatik Vardiya'
      : publicRoute === 'register'
      ? 'Ücretsiz Kaydol · Otomatik Vardiya'
      : publicRoute === 'kura'
      ? 'Kura Çekilişi · Otomatik Vardiya'
      : PUBLIC_PAGE_META.home.title;
    const description =
      publicRoute === 'kura'
        ? 'Çarkı çevirerek nöbet, görev ya da izin sırası için kişileri tarafsız biçimde seçin. Ekip listesinden veya elle isim girerek ücretsiz kura çekin.'
        : meta
        ? meta.description
        : PUBLIC_PAGE_META.home.description;
    applySeo({
      title,
      description,
      canonicalPath: ROUTE_TO_PATH[publicRoute],
      pageId: meta ? (publicRoute as PublicPageId) : null,
    });
  }, [publicRoute]);
  const [confirmModal, setConfirmModal] = useState<
    | null
    | {
        title: string;
        description: string;
        confirmLabel: string;
        onConfirm: () => void | Promise<void>;
      }
  >(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'warn' = 'success') => {
      setToast({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const markSynced = useCallback((teams: Team[]) => {
    syncedTeamsRef.current = new Map(teams.map((t) => [t.id, t]));
  }, []);

  /** Replaces the in-memory workspace with data just read from Supabase. */
  const applyWorkspace = useCallback(
    (user: UserAccount, teams: Team[]) => {
      markSynced(teams);
      setDb({ users: [user], teams, currentUserId: user.id });
      writeSessionUserId(user.id);
    },
    [markSynced]
  );

  // Push local team edits to Supabase (only rows that changed).
  useEffect(() => {
    if (!db.currentUserId) return;
    // Demo oturumunda hiçbir ekip değişikliği Supabase'e yazılmaz (tam izolasyon).
    if (DEMO_USER_ID_SET.has(db.currentUserId)) return;
    const synced = syncedTeamsRef.current;
    const changed = db.teams.filter((t) => synced.get(t.id) !== t);
    if (changed.length === 0) return;
    const me = db.users.find((u) => u.id === db.currentUserId);
    const canWriteCore = me?.role === 'manager';
    for (const team of changed) {
      const prev = synced.get(team.id);
      synced.set(team.id, team);
      pushTeamDiff(prev, team, { allowCore: canWriteCore }).catch((err: Error) => {
        showToast(`Kaydedilemedi: ${err.message}`, 'warn');
      });
    }
  }, [db.teams, db.users, db.currentUserId, showToast]);

  // Restore session on load.
  useEffect(() => {
    const userId = readSessionUserId();
    if (!isSupabaseConfigured || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        const user = await fetchUserById(userId);
        if (!user) {
          writeSessionUserId(null);
          return;
        }
        const teams = await fetchWorkspaceTeams(user);
        if (!cancelled) applyWorkspace(user, teams);
      } catch (err) {
        if (!cancelled) showToast((err as Error).message, 'warn');
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyWorkspace, showToast]);

  // Live updates: refetch the visible teams when anyone changes them.
  const teamIdsKey = db.teams.map((t) => t.id).sort().join(',');
  useEffect(() => {
    if (!teamIdsKey) return;
    // Demo oturumu: canlı Supabase aboneliği açılmaz, yerel taslak hiç değişmez.
    if (DEMO_USER_ID_SET.has(db.currentUserId ?? '')) return;
    const ids = teamIdsKey.split(',');
    let timer: number | undefined;
    let cancelled = false;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        try {
          const fresh = await fetchTeams(ids, viewerRef.current);
          if (cancelled) return;
          const byId = new Map(fresh.map((t) => [t.id, t]));
          for (const t of fresh) syncedTeamsRef.current.set(t.id, t);
          setDb((prev) => ({ ...prev, teams: prev.teams.map((t) => byId.get(t.id) ?? t) }));
        } catch {
          // transient network issue; the next event will retry
        }
      }, 400);
    };
    const filter = `team_id=in.(${ids.join(',')})`;
    const channel = supabase
      .channel(`workspace-${teamIdsKey}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ov_teams', filter: `id=in.(${ids.join(',')})` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ov_members', filter }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ov_requests', filter }, refresh)
      .subscribe();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamIdsKey, db.currentUserId]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === db.currentUserId) ?? null,
    [db.users, db.currentUserId]
  );
  viewerRef.current = currentUser;

  const currentTeam = useMemo(
    () => (currentUser ? db.teams.find((t) => t.id === currentUser.teamId) ?? null : null),
    [db.teams, currentUser]
  );

  /** True while an örnek (demo) account is signed in: everything is local, Supabase is never touched. */
  const isDemo = Boolean(currentUser && DEMO_USER_ID_SET.has(currentUser.id));

  /** Fixed local sample chat for the demo session (reset on refresh/logout). */
  const demoMessages = useMemo(() => (isDemo ? buildDemoMessages() : []), [isDemo]);

  const managedTeams = useMemo(() => {
    if (!currentUser || currentUser.role !== 'manager') return [];
    return db.teams.filter(
      (t) => t.managerId === currentUser.id || t.id === currentUser.teamId
    );
  }, [db.teams, currentUser]);

  const { year, monthIndex } = useMemo(() => parseMonthKey(monthKey), [monthKey]);
  const monthLabel = useMemo(() => formatMonthLabel(monthKey), [monthKey]);

  const updateTeam = useCallback((teamId: string, updater: (team: Team) => Team) => {
    setDb((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? updater(t) : t)),
    }));
  }, []);

  // Calendar days & active schedule derived for current team
  const rawMonthSchedule: MonthSchedule = useMemo(
    () => currentTeam?.schedules[monthKey] ?? { cells: {}, overrides: {} },
    [currentTeam, monthKey]
  );

  const calendarDays = useMemo(() => {
    if (!currentTeam) return [];
    return buildMonthCalendar(year, monthIndex, currentTeam.rules, rawMonthSchedule.overrides);
  }, [currentTeam, year, monthIndex, rawMonthSchedule.overrides]);

  const activeSchedule: MonthSchedule = useMemo(() => {
    if (!currentTeam) return { cells: {}, overrides: {} };
    return {
      ...rawMonthSchedule,
      cells: applyApprovedRequestsToCells(
        currentTeam.members,
        calendarDays,
        currentTeam.requests,
        currentTeam.rules,
        rawMonthSchedule.cells
      ),
    };
  }, [currentTeam, rawMonthSchedule, calendarDays]);

  const { memberStats, coverage, summary } = useMemo(() => {
    if (!currentTeam) {
      return {
        memberStats: [],
        coverage: [],
        summary: {
          activeCount: 0,
          minHours: 0,
          maxHours: 0,
          spreadHours: 0,
          averageHours: 0,
          isGapCompliant: true,
          minWeekendShifts: 0,
          maxWeekendShifts: 0,
          totalRequiredSlots: 0,
          totalFilledSlots: 0,
          underfilledDays: [],
          comparisonMemberIds: [],
          hasBlankOffMembers: false,
          workDays: 0,
          mandatoryMonthlyHours: 0,
        },
      };
    }
    return computeScheduleStats(currentTeam.members, calendarDays, activeSchedule, currentTeam.rules);
  }, [currentTeam, calendarDays, activeSchedule]);

  // Draft / Published snapshot state (employees only see the published snapshot)
  const isSchedulePublished = Boolean(rawMonthSchedule.published && rawMonthSchedule.publishedCells);

  const hasUnpublishedChanges = useMemo(() => {
    if (!currentTeam || !isSchedulePublished || !rawMonthSchedule.publishedCells) return false;
    const pub = rawMonthSchedule.publishedCells;
    for (const m of currentTeam.members) {
      if (!m.active) continue;
      for (const d of calendarDays) {
        const curCode = activeSchedule.cells[m.id]?.[d.day]?.code ?? '';
        const pubCode = pub[m.id]?.[d.day]?.code ?? '';
        if (curCode !== pubCode) return true;
      }
    }
    return false;
  }, [currentTeam, isSchedulePublished, rawMonthSchedule.publishedCells, calendarDays, activeSchedule.cells]);

  const employeeSchedule: MonthSchedule = useMemo(() => {
    if (!isSchedulePublished || !rawMonthSchedule.publishedCells) {
      return { cells: {}, overrides: rawMonthSchedule.overrides };
    }
    return {
      ...rawMonthSchedule,
      cells: rawMonthSchedule.publishedCells,
    };
  }, [isSchedulePublished, rawMonthSchedule]);

  const employeeMemberStats = useMemo(() => {
    if (!currentTeam || !isSchedulePublished) return [];
    return computeScheduleStats(currentTeam.members, calendarDays, employeeSchedule, currentTeam.rules)
      .memberStats;
  }, [currentTeam, isSchedulePublished, calendarDays, employeeSchedule]);

  // Auth handlers
  const finishLogin = async (user: UserAccount) => {
    const teams = await fetchWorkspaceTeams(user);
    applyWorkspace(user, teams);
    setManagerView('schedule');
    showToast(`Hoş geldiniz, ${user.name}.`, 'info');
  };

  /**
   * Örnek (demo) oturumu tamamen yerel kurulur: ekip, çizelge, talepler, ayarlar ve mesajlar
   * kod içindeki sabit taslaktan belleğe yüklenir. Supabase'e dokunulmaz ve oturum DİSKE
   * YAZILMAZ; böylece sayfa yenilenince (F5) veya çıkışta her şey tertemiz taslağa döner.
   */
  const loginDemoLocal = (user: UserAccount) => {
    const seed = buildInitialDatabase();
    const teams = seed.teams.map(normalizeTeam).map((t) => sanitizeTeamForViewer(t, user));
    markSynced(teams);
    setDb({ users: [user], teams, currentUserId: user.id });
    // writeSessionUserId çağrılmaz: oturum kaydedilmez (yenilemede sıfırlanır).
    setManagerView('schedule');
    showToast(
      `Örnek ${user.role === 'manager' ? 'yönetici' : 'çalışan'} hesabındasınız · bu moddaki değişiklikler kaydedilmez.`,
      'info'
    );
  };

  /** Returns an error message, or null on success. */
  const handleLoginAttempt = async (username: string, password: string): Promise<string | null> => {
    try {
      // Örnek hesap adıyla ("yonetici" / "calisan") giriş de tamamen yerel çalışır.
      if (isDemoUsername(username)) {
        const seed = buildInitialDatabase();
        const demoUser = seed.users.find(
          (u) => normalizeUsername(u.username) === normalizeUsername(username)
        );
        if (!demoUser || demoUser.password !== password) return 'Kullanıcı adı veya şifre hatalı.';
        loginDemoLocal(demoUser);
        return null;
      }
      const user = await loginUser(username, password);
      if (!user) return 'Kullanıcı adı veya şifre hatalı.';
      await finishLogin(user);
      return null;
    } catch (err) {
      return (err as Error).message;
    }
  };

  const handleDemoLogin = async (kind: 'manager' | 'employee'): Promise<string | null> => {
    const seed = buildInitialDatabase();
    const user = seed.users.find((u) => u.id === DEMO_USER_IDS[kind]);
    if (!user) return 'Örnek hesap bulunamadı.';
    loginDemoLocal(user);
    return null;
  };

  const handleLogout = () => {
    writeSessionUserId(null);
    markSynced([]);
    setDb(EMPTY_DB);
    setMobileMenuOpen(false);
    // Çıkış / Hesap Değiştir: ana sayfa yerine doğrudan Ekip Girişi ekranına dön.
    navigatePublic('login');
  };

  const handleRegisterManager = async (payload: {
    name: string;
    username: string;
    password: string;
    teamName: string;
    teamCode: string;
    profession: string;
    rules: TeamRules;
  }): Promise<string | null> => {
    const teamId = `team-${Date.now()}`;
    const userId = `usr-${Date.now()}`;

    const newUser: UserAccount = {
      id: userId,
      name: payload.name,
      username: payload.username,
      password: '',
      role: 'manager',
      teamId,
    };

    const draftTeam: Team = {
      id: teamId,
      name: payload.teamName,
      code: normalizeTeamCode(payload.teamCode),
      profession: payload.profession,
      managerId: userId,
      rules: payload.rules,
      members: [],
      requests: [],
      schedules: {},
      createdAt: new Date().toISOString(),
    };

    try {
      await insertUser(newUser, payload.password);
      const savedTeam = await insertTeam(draftTeam);
      applyWorkspace(newUser, [savedTeam]);
      setManagerView('staff');
      showToast(`Ekibiniz kuruldu. Oturum kodunuz: ${savedTeam.code}`, 'success');
      return null;
    } catch (err) {
      return (err as Error).message;
    }
  };

  const handleRegisterEmployee = async (payload: {
    name: string;
    username: string;
    password: string;
    teamCode: string;
  }): Promise<string | null> => {
    try {
      const targetTeam = await findTeamByCode(payload.teamCode);
      if (!targetTeam) return 'Geçersiz ekip kodu: bu kodla eşleşen bir ekip bulunamadı.';

      const userId = `usr-${Date.now()}`;
      const memberId = `mb-${Date.now()}`;

      const newUser: UserAccount = {
        id: userId,
        name: payload.name,
        username: payload.username,
        password: '',
        role: 'employee',
        teamId: targetTeam.id,
        memberId,
      };

      const newMember: TeamMember = {
        id: memberId,
        name: payload.name,
        active: false,
        exemptFromNight: false,
        linkedUserId: userId,
        joinedViaCode: true,
        approvalStatus: 'pending',
      };

      await insertUser(newUser, payload.password);
      await insertMember(targetTeam.id, newMember, await countMembers(targetTeam.id));
      await finishLogin(newUser);
      showToast(
        `Başvurunuz ${targetTeam.name} yöneticisine iletildi. Onaylandığında ekibe dahil olacaksınız.`,
        'info'
      );
      return null;
    } catch (err) {
      return (err as Error).message;
    }
  };

  // Multi-team manager handlers
  const handleSwitchTeam = (teamId: string) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, teamId } : u
      ),
    }));
    setMobileMenuOpen(false);
    // Demo oturumu: aktif ekip tercihi Supabase'e yazılmaz.
    if (!isDemo) updateUserTeam(currentUser.id, teamId).catch((err: Error) => showToast(err.message, 'warn'));
    const target = db.teams.find((t) => t.id === teamId);
    if (target) showToast(`${target.name} ekibine geçildi.`, 'info');
  };

  const handleCreateNewTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'manager') return;
    const trimmed = newTeamName.trim();
    if (!trimmed) return;
    const newTeamId = `team-${Date.now()}`;
    const newCode = generateTeamCode(db.teams);
    const baseRules = currentTeam
      ? JSON.parse(JSON.stringify(currentTeam.rules)) as TeamRules
      : createDefaultRules(2);

    const draftTeam: Team = {
      id: newTeamId,
      name: trimmed,
      code: newCode,
      profession: currentTeam?.profession ?? 'Genel',
      managerId: currentUser.id,
      rules: baseRules,
      members: [],
      requests: [],
      schedules: {},
      createdAt: new Date().toISOString(),
    };

    let newTeam: Team;
    if (isDemo) {
      // Demo oturumu: yeni ekip yalnızca bellekte oluşturulur, Supabase'e yazılmaz.
      newTeam = draftTeam;
    } else {
      try {
        newTeam = await insertTeam(draftTeam);
        await updateUserTeam(currentUser.id, newTeamId);
      } catch (err) {
        showToast((err as Error).message, 'warn');
        return;
      }
    }
    syncedTeamsRef.current.set(newTeam.id, newTeam);
    setDb((prev) => ({
      ...prev,
      teams: [...prev.teams, newTeam],
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, teamId: newTeamId } : u
      ),
    }));
    setNewTeamName('');
    setNewTeamModalOpen(false);
    setManagerView('staff');
    setMobileMenuOpen(false);
    showToast(`${trimmed} ekibi kuruldu · Oturum kodu: ${newTeam.code}`, 'success');
  };

  const handleOpenRenameTeam = () => {
    if (!currentTeam) return;
    setRenameTeamValue(currentTeam.name);
    setRenameTeamModalOpen(true);
  };

  const handleConfirmRenameTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam) return;
    const trimmed = renameTeamValue.trim();
    if (!trimmed) return;
    updateTeam(currentTeam.id, (t) => ({ ...t, name: trimmed }));
    setRenameTeamModalOpen(false);
    showToast(`Ekip adı “${trimmed}” olarak güncellendi.`, 'success');
  };

  // Team actions
  const warningKey = currentTeam ? `${currentTeam.id}_${monthKey}` : '';
  const currentWarnings = warningKey ? warningsByKey[warningKey] ?? [] : [];

  const teamPeriodLength = currentTeam?.rules.periodLength ?? 'month';
  const weeklyPeriods = useMemo(
    () => weeklyPeriodsInMonth(teamPeriodLength, monthKey),
    [teamPeriodLength, monthKey]
  );
  const [weeklyStartPick, setWeeklyStartPick] = useState('');
  const selectedWeekly = useMemo(() => {
    if (weeklyPeriods.length === 0) return null;
    const picked = weeklyPeriods.find((p) => p.start === weeklyStartPick);
    if (picked) return picked;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return weeklyPeriods.find((p) => p.start <= today && today <= p.end) ?? weeklyPeriods[0];
  }, [weeklyPeriods, weeklyStartPick]);

  /** Label for the generate buttons, following the team's period length. */
  const generateLabel = isWeekly(teamPeriodLength) && selectedWeekly
    ? `${formatPeriodRange(selectedWeekly)} Dönemini Oluştur`
    : teamPeriodLength === 'threeMonths'
      ? `${monthLabel} ve Sonraki 2 Ayı Oluştur`
      : `${monthLabel} Çizelgesini Oluştur`;

  /**
   * Generates the period(s) the team plans in, starting from the month on screen.
   * Each period's first day keeps last period's final-night workers free (nöbet izni).
   */
  const runPeriodGeneration = (team: Team, rules = team.rules, seed?: number) => {
    const period = rules.periodLength ?? 'month';
    const ranges = generationRanges(period, monthKey, selectedWeekly?.start);
    let working: Team = { ...team, rules };
    const warningsByMonth: Record<string, string[]> = {};
    let spread = 0;
    const carried = new Set<string>();
    for (const r of ranges) {
      const res = generateTeamRange(
        working,
        r.start,
        r.end,
        (mk) => {
          try {
            return buildBalanceHistory(working, currentUser, mk);
          } catch {
            return undefined;
          }
        },
        { seed }
      );
      working = res.team;
      spread = Math.max(spread, res.spreadHours);
      res.carriedNames.forEach((n) => carried.add(n));
      const mk = r.start.slice(0, 7);
      const prefix = ranges.length > 1 ? `${formatMonthLabel(mk)}: ` : isWeekly(period) ? `${formatPeriodRange(r)}: ` : '';
      warningsByMonth[mk] = res.warnings.map((w) => prefix + w);
    }
    const rangeText =
      ranges.length > 1
        ? `${formatMonthLabel(ranges[0].start.slice(0, 7))} – ${formatMonthLabel(ranges[ranges.length - 1].start.slice(0, 7))} çizelgeleri`
        : isWeekly(period)
          ? `${PERIOD_LABEL[period]}lik ${formatPeriodRange(ranges[0])} çizelgesi`
          : `${formatMonthLabel(ranges[0].start.slice(0, 7))} çizelgesi`;
    const carryText =
      carried.size > 0 ? ` · Önceki dönemin son gecesi nöbetten çıkan ${carried.size} kişi ilk gün nöbet izninde.` : '';
    return { team: working, warningsByMonth, spread, rangeText, carryText };
  };

  const applyGeneration = (gen: ReturnType<typeof runPeriodGeneration>, withRules?: TeamRules) => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => ({
      ...t,
      ...(withRules ? { rules: withRules } : {}),
      schedules: { ...t.schedules, ...gen.team.schedules },
    }));
    setWarningsByKey((prev) => {
      const next = { ...prev };
      for (const [mk, w] of Object.entries(gen.warningsByMonth)) next[`${currentTeam.id}_${mk}`] = w;
      return next;
    });
  };

  /** Undo snapshots for the schedule screen: all months' cells and reports plus the warnings. */
  const teamRef = useRef(currentTeam);
  teamRef.current = currentTeam;
  const warningsRef = useRef(warningsByKey);
  warningsRef.current = warningsByKey;
  const scheduleHistory = {
    snapshot: () => ({ schedules: teamRef.current?.schedules ?? {}, warnings: warningsRef.current }),
    restore: (snap: unknown) => {
      const s = snap as { schedules: Team['schedules']; warnings: Record<string, string[]> };
      if (!teamRef.current) return;
      updateTeam(teamRef.current.id, (t) => ({ ...t, schedules: s.schedules }));
      setWarningsByKey(s.warnings);
    },
  };

  /**
   * "Çizelgeyi Yenile": the same period(s) again with another seed, keeping locked cells
   * (manual, izin, rapor, requests) and every hard rule. A version is taken only if it
   * differs from the one shown and holds every hard line that one held.
   */
  const refreshSeed = useRef(0);
  const handleRefreshSchedule = (): { changed: boolean; message: string } => {
    const team = teamRef.current;
    if (!team) return { changed: false, message: '' };
    for (let i = 1; i <= 8; i++) {
      const seed = nextSeed(refreshSeed.current, i);
      const gen = runPeriodGeneration(team, team.rules, seed);
      let changedCells = 0;
      let holds = true;
      for (const mk of Object.keys(gen.warningsByMonth)) {
        const before = team.schedules[mk];
        const after = gen.team.schedules[mk];
        if (!after) continue;
        for (const [id, row] of Object.entries(after.cells)) {
          for (const [d, c] of Object.entries(row)) if ((before?.cells[id]?.[Number(d)]?.code ?? '') !== (c?.code ?? '')) changedCells++;
        }
        const prevWarn = warningsRef.current[`${team.id}_${mk}`] ?? [];
        const prev = { balance: before?.balanceReport?.balance, warnings: prevWarn.length ? prevWarn : gen.warningsByMonth[mk] };
        if (!holdsHardLines(prev, { balance: after.balanceReport?.balance, warnings: gen.warningsByMonth[mk] })) holds = false;
      }
      if (changedCells > 0 && holds) {
        refreshSeed.current = seed;
        applyGeneration(gen);
        return { changed: true, message: `Yeni ihtimal: ${changedCells} hücre değişti; kurallar ve uyarılar güncellendi. Geri Al ile önceki çizelgeye dönebilirsiniz.` };
      }
    }
    return { changed: false, message: 'Kuralları bozmadan farklı bir ihtimal bulunamadı; çizelge aynı kaldı.' };
  };

  const handleAutoGenerate = (switchToSchedule = false) => {
    if (!currentTeam) return;
    const gen = runPeriodGeneration(currentTeam);
    applyGeneration(gen);
    if (switchToSchedule) setManagerView('schedule');

    const draftNote = isSchedulePublished
      ? ' · Çalışanlar değişiklikleri siz paylaşana kadar eski listeyi görür.'
      : ' · Taslak olarak kaydedildi.';

    if (gen.spread <= hourGapLimit(currentTeam.rules)) {
      showToast(`${gen.rangeText} oluşturuldu · Saat farkı: ${gen.spread}s${gen.carryText}${draftNote}`, 'success');
    } else {
      showToast(
        `${gen.rangeText} oluşturuldu · Saat farkı: ${gen.spread}s (uyarıları kontrol edin)${gen.carryText}${draftNote}`,
        'warn'
      );
    }
  };

  const handlePublishSchedule = () => {
    if (!currentTeam) return;
    const snapshot: MonthSchedule['cells'] = JSON.parse(JSON.stringify(activeSchedule.cells));
    updateTeam(currentTeam.id, (t) => {
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      return {
        ...t,
        schedules: {
          ...t.schedules,
          [monthKey]: {
            ...currentMonth,
            cells: activeSchedule.cells,
            published: true,
            publishedAt: new Date().toISOString(),
            publishedCells: snapshot,
          },
        },
      };
    });
    showToast(
      `${monthLabel} çizelgesi çalışanlarla paylaşıldı. İstediğiniz zaman güncelleyip yeniden paylaşabilir veya geri alabilirsiniz.`,
      'success'
    );
  };

  const handleUnpublishSchedule = () => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => {
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      return {
        ...t,
        schedules: {
          ...t.schedules,
          [monthKey]: {
            ...currentMonth,
            published: false,
            publishedAt: undefined,
            publishedCells: undefined,
          },
        },
      };
    });
    showToast(
      `${monthLabel} çizelgesi paylaşımı geri alındı. Liste artık yalnızca size görünür (taslak).`,
      'info'
    );
  };

  const handleClearUnlocked = () => {
    if (!currentTeam) return;
    setConfirmModal({
      title: `${monthLabel} çizelgesini temizle`,
      description:
        'Kilitsiz tüm vardiya atamaları temizlenir. Onaylı talepler, yıllık izin boşlukları ve elle kilitlediğiniz hücreler korunur.',
      confirmLabel: 'Temizle',
      onConfirm: () => {
        const nextCells: MonthSchedule['cells'] = {};
        for (const m of currentTeam.members) {
          nextCells[m.id] = {};
          for (const d of calendarDays) {
            const prev = activeSchedule.cells[m.id]?.[d.day];
            nextCells[m.id][d.day] = prev?.locked ? { ...prev } : { code: '', locked: false };
          }
        }
        updateTeam(currentTeam.id, (t) => ({
          ...t,
          schedules: {
            ...t.schedules,
            [monthKey]: { ...rawMonthSchedule, cells: nextCells },
          },
        }));
        setWarningsByKey((prev) => ({ ...prev, [warningKey]: [] }));
        setConfirmModal(null);
        showToast('Kilitsiz atamalar temizlendi.', 'info');
      },
    });
  };

  const handleUpdateCell = (
    memberId: string,
    day: number,
    code: string,
    locked: boolean,
    areaId?: string
  ) => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => {
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      const merged = applyApprovedRequestsToCells(
        t.members,
        calendarDays,
        t.requests,
        t.rules,
        currentMonth.cells
      );
      if (!merged[memberId]) merged[memberId] = {};
      const isOff = code === '' || code === 'Nİ' || code === 'Yİ' || code === 'R' || code === 'B';
      merged[memberId][day] = {
        code,
        locked,
        source: 'manual',
        areaId: isOff ? undefined : areaId,
      };
      return {
        ...t,
        schedules: {
          ...t.schedules,
          [monthKey]: { ...currentMonth, cells: merged },
        },
      };
    });
  };

  const handleSetCells = (updates: { memberId: string; day: number; cell: ScheduleCell | null }[]) => {
    if (!currentTeam || updates.length === 0) return;
    updateTeam(currentTeam.id, (t) => {
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      const merged = applyApprovedRequestsToCells(t.members, calendarDays, t.requests, t.rules, currentMonth.cells);
      for (const u of updates) {
        if (!merged[u.memberId]) merged[u.memberId] = {};
        merged[u.memberId][u.day] = u.cell ? { ...u.cell } : { code: '', locked: false };
      }
      return { ...t, schedules: { ...t.schedules, [monthKey]: { ...currentMonth, cells: merged } } };
    });
  };

  // Gün bazlı kura: winners → o günün vardiyasına yaz; son uygulamayı geri alabilmek için anlık görüntü.
  const [kuraUndo, setKuraUndo] = useState<{ memberId: string; day: number; cell: ScheduleCell | null }[] | null>(null);
  // Kura, çizelgede satırı olmayan yöneticiyi kazandırırsa onu üye olarak ekler; geri alınca kaldırmak için.
  const [kuraUndoMember, setKuraUndoMember] = useState<string | null>(null);
  // Çizelgede gün başlığına tıklanınca kura panelini o güne açmak için istek.
  const [teamKuraReq, setTeamKuraReq] = useState<{ day: string; nonce: number } | null>(null);
  const handleKuraApply = (dayKey: string, shiftId: string, winnerIds: string[]) => {
    if (!currentTeam || !currentUser) return;
    const day = Number(dayKey);
    // "__manager__" sözde kimliği: yönetici üye değilse onu çizelgeye alabilmek için bir üye yarat.
    const existingMgr = currentTeam.members.find((m) => m.linkedUserId === currentUser.id);
    let newMember: TeamMember | undefined;
    const resolved = winnerIds.map((id) => {
      if (id !== '__manager__') return id;
      if (existingMgr) return existingMgr.id;
      if (!newMember) {
        newMember = {
          id: `mb-mgr-${Date.now()}`,
          name: currentUser.name,
          active: true,
          exemptFromNight: false,
          linkedUserId: currentUser.id,
          joinedViaCode: false,
          approvalStatus: 'approved',
        };
      }
      return newMember.id;
    });
    const snapshot = resolved.map((id) => {
      const prev = activeSchedule.cells[id]?.[day];
      return { memberId: id, day, cell: prev && prev.code ? { ...prev } : null };
    });
    setKuraUndo(snapshot);
    setKuraUndoMember(newMember?.id ?? null);
    updateTeam(currentTeam.id, (t) => {
      const members = newMember ? [...t.members, newMember] : t.members;
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      const merged = applyApprovedRequestsToCells(members, calendarDays, t.requests, t.rules, currentMonth.cells);
      for (const id of resolved) {
        if (!merged[id]) merged[id] = {};
        merged[id][day] = { code: shiftId, locked: true, source: 'manual' };
      }
      return { ...t, members, schedules: { ...t.schedules, [monthKey]: { ...currentMonth, cells: merged } } };
    });
    const dayLabel = `${day} ${monthLabel}`;
    if (newMember) showToast(`${currentUser.name} ekip listesine eklenip ${dayLabel} gününe atandı.`, 'success');
    else showToast(`Kura: ${resolved.length} kişi ${dayLabel} gününe atandı.`, 'success');
  };
  const handleKuraUndo = () => {
    if (!currentTeam || !kuraUndo) return;
    updateTeam(currentTeam.id, (t) => {
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      const merged = applyApprovedRequestsToCells(t.members, calendarDays, t.requests, t.rules, currentMonth.cells);
      for (const u of kuraUndo) {
        if (!merged[u.memberId]) merged[u.memberId] = {};
        merged[u.memberId][u.day] = u.cell ? { ...u.cell } : { code: '', locked: false };
      }
      const members = kuraUndoMember ? t.members.filter((m) => m.id !== kuraUndoMember) : t.members;
      return { ...t, members, schedules: { ...t.schedules, [monthKey]: { ...currentMonth, cells: merged } } };
    });
    setKuraUndo(null);
    setKuraUndoMember(null);
    showToast('Son kura geri alındı.', 'info');
  };

  const handleUpdateDayOverride = (day: number, override: DayOverride | null) => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => {
      const currentMonth = t.schedules[monthKey] ?? { cells: {}, overrides: {} };
      const nextOverrides = { ...currentMonth.overrides };
      if (override === null) delete nextOverrides[day];
      else nextOverrides[day] = override;
      return {
        ...t,
        schedules: {
          ...t.schedules,
          [monthKey]: { ...currentMonth, overrides: nextOverrides },
        },
      };
    });
    showToast(`${day} ${monthLabel} gün ayarı güncellendi.`, 'info');
  };

  const handleAddRequest = (
    req: Omit<ShiftRequest, 'id' | 'teamId' | 'createdAt' | 'status'> & { status?: RequestStatus }
  ) => {
    if (!currentTeam) return;
    const newReq: ShiftRequest = {
      id: `req-${Date.now()}`,
      teamId: currentTeam.id,
      memberId: req.memberId,
      type: req.type,
      dates: [...req.dates].sort(),
      status: req.status ?? 'bekliyor',
      note: req.note,
      createdAt: new Date().toISOString(),
    };
    updateTeam(currentTeam.id, (t) => ({ ...t, requests: [newReq, ...t.requests] }));
    showToast(
      newReq.status === 'onaylandi'
        ? 'Talep onaylanarak çizelge şablonuna eklendi.'
        : 'Talebiniz yönetici onayına gönderildi.',
      'success'
    );
  };

  const handleUpdateRequestStatus = (reqId: string, status: RequestStatus) => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => ({
      ...t,
      requests: t.requests.map((r) => (r.id === reqId ? { ...r, status } : r)),
    }));
    showToast(
      status === 'onaylandi'
        ? 'Talep onaylandı ve çizelge şablonuna işlendi.'
        : status === 'reddedildi'
        ? 'Talep reddedildi.'
        : 'Talep beklemeye alındı.',
      'info'
    );
  };

  const handleDeleteRequest = (reqId: string) => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => ({
      ...t,
      requests: t.requests.filter((r) => r.id !== reqId),
    }));
    showToast('Talep silindi.', 'info');
  };

  /* ---------------- Hızlı Liste → ekip aktarımı (yalnızca onayla) ---------------- */
  const [pendingQuickList, setPendingQuickList] = useState<QuickListResult | null>(() => {
    try {
      const raw = quickStore.get(QUICK_LIST_PENDING_KEY);
      return raw ? (JSON.parse(raw) as QuickListResult) : null;
    } catch {
      return null;
    }
  });

  const clearPendingQuickList = useCallback(() => {
    quickStore.remove(QUICK_LIST_PENDING_KEY);
    setPendingQuickList(null);
  }, []);

  /** Public site: keep the list on this device only, then ask the manager to sign in. */
  const handleStashQuickList = (result: QuickListResult) => {
    // This tab only (sessionStorage): kept through sign-in, gone when the session ends.
    if (!quickStore.set(QUICK_LIST_PENDING_KEY, JSON.stringify(result))) {
      showToast('Liste bu cihazda saklanamadı; tarayıcı depolaması kapalı olabilir.', 'warn');
      return;
    }
    setPendingQuickList(result);
    try {
      // After sign-in the transfer dialog opens by itself, once (see the effect below).
      sessionStorage.setItem(QUICK_LIST_MOVE_PROMPT_KEY, '1');
    } catch {
      // the banner in the team area still offers it
    }
    navigatePublic('login');
    showToast('Liste bu cihazda bekletiliyor. Yönetici hesabınızla girince ekibin taslağına aktarmak için onayınız istenecek.', 'info');
  };

  /** Manager session: shows what will change and writes only after confirmation. */
  const requestQuickListImport = (result: QuickListResult) => {
    if (!currentTeam || currentUser?.role !== 'manager' || currentTeam.managerId !== currentUser.id) {
      showToast('Listeyi ekibe yalnızca ekibin yöneticisi aktarabilir.', 'warn');
      return;
    }
    const plan = planQuickListImport(result, currentTeam);
    const matched = result.settings.names.length - plan.newMembers.length;
    const lines = [
      `${result.dates.length} gün, ${plan.monthKeys.map(formatMonthLabel).join(', ')} çizelgesine yazılacak.`,
      `${matched} kişi ekipteki adla eşleşti${plan.newMembers.length ? `, ${plan.newMembers.length} yeni kişi ekip listesine eklenecek (${plan.newMembers.map((m) => m.name).join(', ')})` : ''}.`,
      'Bu kişilerin o günlerdeki mevcut hücreleri değiştirilir; diğer kişiler ve günler olduğu gibi kalır. Değişiklik, siz paylaşana kadar çalışanlara görünmez.',
      ...plan.typeNotes,
    ];
    setConfirmModal({
      title: 'Hızlı listeyi ekibe aktar',
      description: lines.join(' '),
      confirmLabel: 'Ekibe aktar',
      onConfirm: () => {
        const teamId = currentTeam.id;
        updateTeam(teamId, (t) => applyQuickListImport(result, t, planQuickListImport(result, t)));
        clearPendingQuickList();
        setMonthKey(result.dates[0].slice(0, 7));
        setManagerView('schedule');
        showToast('Hızlı liste ekibin çizelgesine aktarıldı.', 'success');
      },
    });
  };

  // "Bu Listeyi Ekibe Taşı" on the public site, then sign-in: the names, labels, dates and
  // rules go into the team in one step, before anything else is shown. The team's member
  // list (the list every check reads) has them at once, and the waiting copy is removed
  // so nothing can be added twice. Only when the import would replace cells already
  // filled in for people of this team is the confirmation still asked.
  useEffect(() => {
    if (!pendingQuickList || !currentTeam || !canViewCetele(currentTeam, currentUser)) return;
    let wanted = false;
    try {
      wanted = sessionStorage.getItem(QUICK_LIST_MOVE_PROMPT_KEY) === '1';
      if (wanted) sessionStorage.removeItem(QUICK_LIST_MOVE_PROMPT_KEY);
    } catch {
      wanted = false;
    }
    if (!wanted) return;
    const result = pendingQuickList;
    if (countQuickImportOverwrites(result, currentTeam, planQuickListImport(result, currentTeam)) > 0) {
      requestQuickListImport(result);
      return;
    }
    // The plan is made again inside the update from the latest team, so names already
    // in the team are matched, never added a second time.
    updateTeam(currentTeam.id, (t) => applyQuickListImport(result, t, planQuickListImport(result, t)));
    clearPendingQuickList();
    setMonthKey(result.dates[0].slice(0, 7));
    setManagerView('schedule');
    showToast(`Hızlı liste ekibe taşındı: ${result.settings.names.length} kişi ve çizelgesi eklendi.`, 'success');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuickList, currentTeam?.id, currentUser?.id]);

  const handleAddMember = (name: string, exemptFromNight: boolean) => {
    if (!currentTeam) return;
    const m: TeamMember = {
      id: `mb-${Date.now()}`,
      name,
      active: true,
      exemptFromNight,
      joinedViaCode: false,
    };
    updateTeam(currentTeam.id, (t) => ({ ...t, members: [...t.members, m] }));
    showToast(`${name} ekibe eklendi.`, 'success');
  };

  const handleUpdateMember = (memberId: string, patch: Partial<TeamMember>) => {
    if (!currentTeam) return;
    updateTeam(currentTeam.id, (t) => ({
      ...t,
      members: t.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
    }));
  };

  const handleApproveMember = (memberId: string) => {
    if (!currentTeam) return;
    const target = currentTeam.members.find((m) => m.id === memberId);
    if (!target) return;
    updateTeam(currentTeam.id, (t) => ({
      ...t,
      members: t.members.map((m) =>
        m.id === memberId ? { ...m, approvalStatus: 'approved', active: true } : m
      ),
    }));
    showToast(`${target.name} ekibe kabul edildi.`, 'success');
  };

  const handleRejectMember = (memberId: string) => {
    if (!currentTeam) return;
    const target = currentTeam.members.find((m) => m.id === memberId);
    if (!target) return;
    setConfirmModal({
      title: 'Katılım başvurusunu reddet',
      description: `${target.name} adlı kişinin ekibe katılım başvurusu reddedilip kaldırılsın mı?`,
      confirmLabel: 'Reddet',
      onConfirm: () => {
        updateTeam(currentTeam.id, (t) => ({
          ...t,
          members: t.members.filter((m) => m.id !== memberId),
        }));
        setConfirmModal(null);
        showToast(`${target.name} katılım başvurusu reddedildi.`, 'info');
      },
    });
  };

  const handleDeleteMember = (memberId: string) => {
    if (!currentTeam) return;
    const target = currentTeam.members.find((m) => m.id === memberId);
    if (!target) return;
    setConfirmModal({
      title: 'Çalışanı ekipten çıkar',
      description: `${target.name} ekip listesinden ve ilgili taleplerden kaldırılsın mı?`,
      confirmLabel: 'Çıkar',
      onConfirm: () => {
        updateTeam(currentTeam.id, (t) => ({
          ...t,
          members: t.members.filter((m) => m.id !== memberId),
          requests: t.requests.filter((r) => r.memberId !== memberId),
        }));
        setConfirmModal(null);
        showToast(`${target.name} ekipten çıkarıldı.`, 'info');
      },
    });
  };

  const handleDeleteMembersBulk = (memberIds: string[]) => {
    if (!currentTeam || memberIds.length === 0) return;
    const idSet = new Set(memberIds);
    setConfirmModal({
      title: `${memberIds.length} çalışanı ekipten çıkar`,
      description: `Seçili ${memberIds.length} kişi ekip listesinden ve ilgili taleplerden kalıcı olarak kaldırılsın mı?`,
      confirmLabel: 'Hepsini Çıkar',
      onConfirm: () => {
        updateTeam(currentTeam.id, (t) => ({
          ...t,
          members: t.members.filter((m) => !idSet.has(m.id)),
          requests: t.requests.filter((r) => !idSet.has(r.memberId)),
        }));
        setConfirmModal(null);
        showToast(`${memberIds.length} çalışan ekipten çıkarıldı.`, 'info');
      },
    });
  };

  const handleResetAllData = () => {
    setConfirmModal({
      title: 'Örnek verileri geri yükle',
      description: isDemo
        ? 'Örnek ekip, çizelge, talepler ve ayarlar başlangıç taslağına döndürülür. Bu mod tamamen yereldir; hiçbir veri buluta kaydedilmez.'
        : 'Örnek Acil Servis ekibi (kod OTV482) Supabase üzerinde baştan kurulacak; bu ekibin çizelge, talep ve mesajları silinir. Diğer ekipler etkilenmez.',
      confirmLabel: 'Sıfırla',
      onConfirm: async () => {
        setConfirmModal(null);
        // Demo oturumu: sıfırlama yalnızca belleği yeniden kurar, Supabase'e dokunmaz.
        if (isDemo && currentUser) {
          loginDemoLocal(currentUser);
          showToast('Örnek veriler başlangıç taslağına döndürüldü.', 'success');
          return;
        }
        try {
          await ensureDemoSeed(true);
          if (currentUser) {
            const user = (await fetchUserById(currentUser.id)) ?? currentUser;
            applyWorkspace(user, await fetchWorkspaceTeams(user));
          }
          showToast('Örnek veriler yüklendi.', 'success');
        } catch (err) {
          showToast((err as Error).message, 'warn');
        }
      },
    });
  };

  const handleCopyHeaderCode = () => {
    if (!currentTeam) return;
    navigator.clipboard?.writeText(currentTeam.code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
    showToast(`Oturum kodu kopyalandı: ${currentTeam.code}`, 'info');
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FA] p-6">
        <div className="max-w-md bg-white border border-rose-200 rounded-2xl p-6 text-sm text-slate-700 space-y-2">
          <h1 className="text-base font-semibold text-rose-800">Supabase ayarı eksik</h1>
          <p>
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> tanımlı değil. Proje klasöründeki{' '}
            <code className="font-mono">.env.local</code> dosyasına anon anahtarını ekleyip uygulamayı yeniden başlatın.
          </p>
        </div>
      </div>
    );
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FA] text-sm text-slate-500">
        Çalışma alanınız yükleniyor…
      </div>
    );
  }

  // Kura çarkı: oturum açık olsun olmasın (ekip havuzu ya da elle giriş) çalışır.
  if (publicRoute === 'kura') {
    return (
      <Suspense fallback={<ChunkFallback full />}>
        <KuraPage
          team={currentTeam}
          user={currentUser}
          onNavigateHome={() => navigatePublic('home')}
          onOpenLogin={() => navigatePublic('login')}
        />
      </Suspense>
    );
  }

  // If no active account session, show PublicSite or AuthScreen
  if (!currentUser || !currentTeam) {
    if (publicRoute === 'login' || publicRoute === 'register') {
      return (
        <>
          <Suspense fallback={<ChunkFallback full />}>
            <AuthScreen
              key={publicRoute}
              initialMode={publicRoute}
              onBackToHome={() => navigatePublic('home')}
              onLogin={handleLoginAttempt}
              onDemoLogin={handleDemoLogin}
              onRegisterManager={handleRegisterManager}
              onRegisterEmployee={handleRegisterEmployee}
            />
          </Suspense>
          {toast && (
            <div
              role="status"
              className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 px-4 py-2.5 rounded-lg border shadow-lg text-xs font-medium bg-slate-900 text-white border-slate-700"
            >
              {toast.message}
            </div>
          )}
        </>
      );
    }

    return (
      <>
        <PublicSite
          page={publicRoute}
          onNavigate={(p) => navigatePublic(p)}
          onOpenAuth={(mode) => navigatePublic(mode)}
          onOpenKura={() => navigatePublic('kura')}
          quickListSlot={
            <Suspense fallback={<ChunkFallback />}>
              <QuickListPage
                showAdSlots
                onExportToTeam={handleStashQuickList}
                exportHint="Liste yalnızca bu cihazda bekletilir. Yönetici hesabınızla girdiğinizde onayınızla ekibin çizelgesine aktarılır."
              />
            </Suspense>
          }
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 px-4 py-2.5 rounded-lg border shadow-lg text-xs font-medium bg-slate-900 text-white border-slate-700"
          >
            {toast.message}
          </div>
        )}
      </>
    );
  }

  const pendingReqCount = currentTeam.requests.filter((r) => r.status === 'bekliyor').length;
  const pendingMemberCount = currentTeam.members.filter(
    (m) => m.approvalStatus === 'pending'
  ).length;

  // Shared Month Picker element
  const monthPicker = (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setMonthKey(getPrevMonthKey(monthKey))}
        disabled={monthKey <= calendarBounds.minMonthKey}
        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-30 disabled:pointer-events-none"
        aria-label="Önceki ay"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <div className="flex items-center gap-0.5">
        <select
          value={monthIndex}
          onChange={(e) => setMonthKey(getMonthKey(year, Number(e.target.value)))}
          className="bg-transparent hover:bg-slate-100 px-2 py-1 rounded-md text-sm font-semibold text-slate-900 focus:outline-none cursor-pointer"
        >
          {MONTH_NAMES_TR.map((nm, idx) => (
            <option key={nm} value={idx}>
              {nm}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => setMonthKey(getMonthKey(Number(e.target.value), monthIndex))}
          className="bg-transparent hover:bg-slate-100 px-1.5 py-1 rounded-md text-sm font-mono font-semibold text-slate-900 focus:outline-none cursor-pointer"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={() => setMonthKey(getNextMonthKey(monthKey))}
        disabled={monthKey >= calendarBounds.maxMonthKey}
        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-30 disabled:pointer-events-none"
        aria-label="Sonraki ay"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );

  // EMPLOYEE VIEW
  if (currentUser.role === 'employee') {
    const myMemberRecord = currentTeam.members.find(
      (m) => m.id === currentUser.memberId || m.linkedUserId === currentUser.id
    );

    // Block access until manager approves (or if removed from the team)
    if (!myMemberRecord || myMemberRecord.approvalStatus === 'pending') {
      const isPending = myMemberRecord?.approvalStatus === 'pending';
      return (
        <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A] flex flex-col">
          <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Otomatik <span className="text-teal-700">Vardiya</span>
            </span>
            <div className="flex items-center gap-2">
              <PWAInstallButton variant="outline" label="Uygulamayı İndir" />
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıkış</span>
              </button>
            </div>
          </header>

          <main className="flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
              <div
                className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center ${
                  isPending ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {isPending ? <Clock className="w-6 h-6" /> : <Users className="w-6 h-6" />}
              </div>
              <h1 className="text-lg font-bold text-slate-900">
                {isPending ? 'Yönetici Onayı Bekleniyor' : 'Ekipte Yer Almıyorsunuz'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isPending ? (
                  <>
                    <strong>{currentTeam.name}</strong> ekibine (<span className="font-mono font-semibold">{currentTeam.code}</span>) katılım başvurunuz iletildi. Yönetici onayladığında çizelge ve talep ekranları otomatik açılacaktır.
                  </>
                ) : (
                  <>
                    <strong>{currentTeam.name}</strong> ekibinden çıkarıldınız veya başvurunuz reddedildi. Tekrar katılmak için yöneticinizle iletişime geçebilirsiniz.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Çıkış Yap
              </button>
            </div>
          </main>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A] flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Otomatik <span className="text-teal-700">Vardiya</span>
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
            <div className="hidden sm:block">{monthPicker}</div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton variant="outline" label="Uygulamayı İndir" className="hidden sm:inline-flex" />
            <span className="hidden md:inline text-xs text-slate-600 truncate max-w-[160px]">
              {currentUser.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="sm:hidden">Çıkış</span>
              <span className="hidden sm:inline">Çıkış / Hesap Değiştir</span>
            </button>
          </div>
        </header>

        <div className="sm:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
          {monthPicker}
          <PWAInstallButton variant="outline" label="İndir" />
        </div>

        <nav className="bg-white border-b border-slate-200 px-3 lg:px-6 sticky top-16 z-20" aria-label="Çalışan sekmeleri">
          <div className="max-w-[1440px] mx-auto flex gap-1">
            {(
              [
                ['schedule', 'Çizelgem', Calendar],
                ['messages', 'Ekip Mesajları', MessageSquare],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setEmployeeTab(id)}
                aria-current={employeeTab === id ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  employeeTab === id
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </nav>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          <Suspense fallback={<ChunkFallback />}>
          {employeeTab === 'messages' ? (
            <TeamChat key={currentTeam.id} team={currentTeam} user={currentUser} variant="page" demo={isDemo} demoMessages={demoMessages} />
          ) : (
          <EmployeePortal
            user={currentUser}
            team={currentTeam}
            monthKey={monthKey}
            monthLabel={monthLabel}
            calendarDays={calendarDays}
            schedule={employeeSchedule}
            memberStats={employeeMemberStats}
            isSchedulePublished={isSchedulePublished}
            publishedAt={rawMonthSchedule.publishedAt}
            onSubmitRequest={handleAddRequest}
            onDeleteRequest={handleDeleteRequest}
          />
          )}
          </Suspense>
        </main>

        {toast && (
          <div
            role="status"
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 px-4 py-2.5 rounded-lg border shadow-lg text-xs font-medium bg-emerald-950 text-emerald-50 border-emerald-800"
          >
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  // MANAGER VIEW
  const navItems: {
    id: ManagerView;
    label: string;
    icon: React.FC<{ className?: string }>;
    meta?: string;
  }[] = [
    { id: 'schedule', label: 'Çizelge', icon: Calendar },
    { id: 'fairness', label: 'Adalet Analizi', icon: Scale },
    {
      id: 'requests',
      label: 'Gelen Talepler',
      icon: Inbox,
      meta: pendingReqCount > 0 ? String(pendingReqCount) : undefined,
    },
    {
      id: 'staff',
      label: 'Ekip Listesi',
      icon: Users,
      meta:
        pendingMemberCount > 0
          ? `${pendingMemberCount} onay`
          : String(
              currentTeam.members.filter(
                (m) => m.active && m.approvalStatus !== 'pending'
              ).length
            ),
    },
    ...(canViewCetele(currentTeam, currentUser)
      ? [
          { id: 'quick' as const, label: 'Hızlı Liste', icon: Zap },
          { id: 'cetele' as const, label: 'Çetele', icon: ClipboardList },
        ]
      : []),
    { id: 'messages', label: 'Ekip Mesajları', icon: MessageSquare },
    { id: 'settings', label: 'Profil ve Ayarlar', icon: SlidersHorizontal },
  ];

  const isMonthEmpty = summary.totalFilledSlots === 0 && summary.totalRequiredSlots > 0;

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] text-[#0F172A]">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Manager Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[240px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setManagerView('schedule')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            Otomatik <span className="text-teal-700">Vardiya</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = managerView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setManagerView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.meta && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      item.id === 'requests' && pendingReqCount > 0
                        ? 'text-amber-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Multi-Team Switcher, Create New Team & Join Code */}
        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium text-slate-500 truncate">
                Yönetilen Ekip ({managedTeams.length})
              </span>
              <button
                type="button"
                onClick={handleOpenRenameTeam}
                className="p-1 text-slate-400 hover:text-teal-800 rounded transition-colors"
                title="Ekip adını değiştir"
                aria-label="Ekip adını değiştir"
              >
                <Pencil className="w-3 h-3" />
              </button>
            </div>

            {managedTeams.length > 1 ? (
              <select
                value={currentTeam.id}
                onChange={(e) => handleSwitchTeam(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              >
                {managedTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="text-xs font-semibold text-slate-900 truncate">
                {currentTeam.name}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setNewTeamName('');
                setNewTeamModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200/80 rounded-md transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Yeni Ekip Kur
            </button>

            <button
              type="button"
              onClick={handleCopyHeaderCode}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md bg-slate-50 border border-slate-200 hover:border-teal-300 text-xs transition-colors"
              title="Oturum kodunu kopyala"
            >
              <span className="text-slate-500">Kod</span>
              <span className="font-mono font-bold tracking-wider text-teal-900 inline-flex items-center gap-1.5">
                {currentTeam.code}
                {copiedCode ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3 text-slate-400" />}
              </span>
            </button>
          </div>

          <PWAInstallButton variant="menu" label="Uygulamayı İndir" />

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Çıkış / Hesap Değiştir</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 shrink-0 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-lg shrink-0"
              aria-label="Menüyü aç"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">{monthPicker}</div>
            <span className="sm:hidden text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
              Otomatik <span className="text-teal-700">Vardiya</span>
            </span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">/</span>
            <span className="hidden md:inline text-sm text-slate-500 truncate whitespace-nowrap">
              {navItems.find((n) => n.id === managerView)?.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {managerView === 'schedule' && (
              <>
                <button
                  type="button"
                  onClick={handleClearUnlocked}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Temizle</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTeamScheduleCsv(
                      currentTeam,
                      monthKey,
                      calendarDays,
                      activeSchedule,
                      memberStats
                    );
                    showToast(`${monthLabel} çizelgesi CSV olarak indirildi.`, 'success');
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV İndir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(true)}
                  aria-label="Yazdır"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Yazdır</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => handleAutoGenerate(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="sm:hidden">Dağıt</span>
              <span className="hidden sm:inline">Otomatik Dağıt</span>
            </button>
          </div>
        </header>

        <div className="sm:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center justify-between gap-2 no-print">
          {monthPicker}
          {managerView === 'schedule' && (
            <button
              type="button"
              onClick={() => {
                downloadTeamScheduleCsv(
                  currentTeam,
                  monthKey,
                  calendarDays,
                  activeSchedule,
                  memberStats
                );
                showToast(`${monthLabel} çizelgesi CSV olarak indirildi.`, 'success');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              <span>CSV</span>
            </button>
          )}
        </div>

        <Suspense fallback={<ChunkFallback />}>
        <main
          className={`flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto ${
            showPrintPreview ? 'no-print' : ''
          }`}
        >
          {managerView === 'schedule' && currentTeam.members.length > 0 && !isMonthEmpty && (
            <div
              className={`mb-4 rounded-lg border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print ${
                !isSchedulePublished
                  ? 'bg-amber-50/70 border-amber-200'
                  : hasUnpublishedChanges
                  ? 'bg-sky-50/70 border-sky-200'
                  : 'bg-emerald-50/60 border-emerald-200'
              }`}
            >
              <div className="text-xs text-slate-800">
                {!isSchedulePublished ? (
                  <>
                    <strong className="font-semibold text-amber-900">Taslak:</strong>{' '}
                    Bu çizelge henüz yalnızca size görünüyor. Memnun olduğunuzda çalışanlarla paylaşabilirsiniz.
                  </>
                ) : hasUnpublishedChanges ? (
                  <>
                    <strong className="font-semibold text-sky-900">Paylaşılmamış değişiklik var:</strong>{' '}
                    Çalışanlar hâlâ önceki paylaştığınız listeyi görüyor.
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-emerald-900">Çalışanlarla paylaşıldı</strong>
                    {rawMonthSchedule.publishedAt && (
                      <span className="text-emerald-800">
                        {' '}
                        ·{' '}
                        {new Date(rawMonthSchedule.publishedAt).toLocaleString('tr-TR', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    )}
                    <span className="text-slate-600">
                      {' '}
                      · Değişiklik yaparsanız tekrar paylaşana kadar eski liste görünür.
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                {isSchedulePublished && (
                  <button
                    type="button"
                    onClick={handleUnpublishSchedule}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Paylaşımı Geri Al</span>
                  </button>
                )}
                {(!isSchedulePublished || hasUnpublishedChanges) && (
                  <button
                    type="button"
                    onClick={handlePublishSchedule}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {hasUnpublishedChanges ? 'Değişiklikleri Paylaş' : 'Çalışanlarla Paylaş'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {managerView === 'schedule' && isMonthEmpty && currentTeam.members.length > 0 && (
            <div className="mb-4 bg-teal-50/80 border border-teal-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="text-xs text-teal-900">
                <strong>{monthLabel}</strong> takvimi hazır. Onaylı talepler ve vardiya kurallarınızla taslak çizelge oluşturabilirsiniz.
              </div>
              <button
                type="button"
                onClick={() => handleAutoGenerate()}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap"
              >
                {generateLabel}
              </button>
            </div>
          )}

          {managerView === 'schedule' && teamPeriodLength !== 'month' && (
            <div
              className="mb-4 bg-white border border-slate-200 rounded-lg px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 no-print"
              data-testid="team-period-bar"
            >
              <div className="text-xs text-slate-700 min-w-0">
                <span className="font-semibold text-slate-900">Vardiya programı: {PERIOD_LABEL[teamPeriodLength]}</span>
                {isWeekly(teamPeriodLength)
                  ? ' · Liste Pazartesi başlar, Pazar biter. Önceki dönemin Pazar gecesi nöbet tutan Pazartesi boş kalır.'
                  : ' · Otomatik dağıt bu ayı ve sonraki iki ayı art arda oluşturur; ay geçişlerinde son gece nöbet tutan ilk gün boş kalır.'}
              </div>
              {isWeekly(teamPeriodLength) && selectedWeekly && (
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  <label className="text-xs text-slate-600" htmlFor="team-period-select">
                    Dönem
                  </label>
                  <select
                    id="team-period-select"
                    value={selectedWeekly.start}
                    onChange={(e) => setWeeklyStartPick(e.target.value)}
                    className="px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white"
                  >
                    {weeklyPeriods.map((p) => (
                      <option key={p.start} value={p.start}>
                        {formatPeriodRange(p)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerate()}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap"
                  >
                    Bu dönemi oluştur
                  </button>
                </div>
              )}
            </div>
          )}

          {managerView === 'schedule' && (
            <div className="space-y-3 mb-4">
              {rawMonthSchedule.balanceReport && <BalanceReportCard report={rawMonthSchedule.balanceReport} />}
              <DayAssignmentPanel
                calendarDays={calendarDays}
                members={currentTeam.members}
                assignments={rawMonthSchedule.dayAssignments ?? {}}
                onChange={(next) =>
                  updateTeam(currentTeam.id, (t) => ({
                    ...t,
                    schedules: {
                      ...t.schedules,
                      [monthKey]: {
                        ...(t.schedules[monthKey] ?? { cells: {}, overrides: {} }),
                        dayAssignments: next,
                      },
                    },
                  }))
                }
              />
              <DayKuraPanel
                firstWeekday={calendarDays[0]?.weekdayIndex ?? 0}
                days={calendarDays.map((d) => ({ key: String(d.day), label: String(d.day), weekendLike: d.isWeekend || d.isHoliday }))}
                shifts={currentTeam.rules.shifts.map((s) => ({ id: s.id, label: s.name || s.code }))}
                candidatesForDay={(dayKey) => {
                  const day = Number(dayKey);
                  const shiftLabel = (id?: string) => {
                    const s = currentTeam.rules.shifts.find((x) => x.id === id);
                    return s ? s.name || s.code : id ?? '';
                  };
                  const list = currentTeam.members
                    .filter((m) => m.active && m.approvalStatus !== 'pending')
                    .map<KuraCandidate>((m) => {
                      const cell = activeSchedule.cells[m.id]?.[day];
                      const onLeave = Boolean(cell?.locked && ['Yİ', 'R', 'Nİ', 'B'].includes(cell.code));
                      const notes: string[] = [];
                      if (onLeave) notes.push(cell!.code === 'Yİ' ? 'yıllık izin' : cell!.code === 'R' ? 'rapor' : cell!.code === 'Nİ' ? 'nöbet izni' : 'boşluk');
                      else if (cell?.code) notes.push(`atanmış: ${cell.code}`);
                      if (m.shiftRestriction) notes.push(`sadece ${shiftLabel(m.shiftRestriction)}`);
                      if (m.partTime) notes.push('part-time');
                      return { id: m.id, name: m.name, note: notes.join(' · ') || undefined, disabled: onLeave };
                    });
                  // Yönetici bir üye değilse de kuraya katılabilsin (kazanırsa ekip listesine eklenir).
                  const mgrIsMember = currentTeam.members.some(
                    (m) => m.linkedUserId === currentUser?.id && m.active && m.approvalStatus !== 'pending'
                  );
                  if (currentUser?.role === 'manager' && !mgrIsMember) {
                    list.unshift({ id: '__manager__', name: currentUser.name, note: 'yönetici' });
                  }
                  return list;
                }}
                applyWinners={handleKuraApply}
                undoLast={handleKuraUndo}
                canUndo={kuraUndo !== null}
                request={teamKuraReq}
              />
            </div>
          )}

          {managerView === 'schedule' && (
            <ScheduleGrid
              team={currentTeam}
              monthLabel={monthLabel}
              calendarDays={calendarDays}
              schedule={activeSchedule}
              memberStats={memberStats}
              coverage={coverage}
              summary={summary}
              warnings={currentWarnings}
              onDismissWarnings={() =>
                setWarningsByKey((prev) => ({ ...prev, [warningKey]: [] }))
              }
              onUpdateCell={handleUpdateCell}
              onKuraDay={(day) => setTeamKuraReq({ day: String(day), nonce: Date.now() })}
              onSetCells={handleSetCells}
              history={scheduleHistory}
              onRefreshSchedule={rawMonthSchedule.generatedAt ? handleRefreshSchedule : undefined}
              onUpdateDayOverride={handleUpdateDayOverride}
              onNavigateView={(v) => setManagerView(v)}
            />
          )}

          {managerView === 'fairness' && (
            <FairnessView
              team={currentTeam}
              monthLabel={monthLabel}
              memberStats={memberStats}
              summary={summary}
              onNavigateSettings={() => setManagerView('settings')}
            />
          )}

          {managerView === 'requests' && (
            <RequestsView
              team={currentTeam}
              monthKey={monthKey}
              monthLabel={monthLabel}
              onAddRequest={handleAddRequest}
              onUpdateStatus={handleUpdateRequestStatus}
              onDeleteRequest={handleDeleteRequest}
            />
          )}

          {managerView === 'staff' && (
            <StaffView
              team={currentTeam}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onApproveMember={handleApproveMember}
              onRejectMember={handleRejectMember}
              onDeleteMember={handleDeleteMember}
              onDeleteMembersBulk={handleDeleteMembersBulk}
            />
          )}

          {pendingQuickList && canViewCetele(currentTeam, currentUser) && (
            <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 no-print">
              <div className="flex-1 text-sm text-teal-950">
                <span className="font-semibold">Aktarılmayı bekleyen hızlı liste var:</span>{' '}
                {pendingQuickList.settings.names.length} kişi, {pendingQuickList.dates.length} gün (
                {pendingQuickList.dates[0].split('-').reverse().join('.')} –{' '}
                {pendingQuickList.dates[pendingQuickList.dates.length - 1].split('-').reverse().join('.')}). Onaylamadan ekip tablosuna yazılmaz.
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => requestQuickListImport(pendingQuickList)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                >
                  Ekibe aktar
                </button>
                <button
                  type="button"
                  onClick={clearPendingQuickList}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
                >
                  Vazgeç
                </button>
              </div>
            </div>
          )}

          {managerView === 'quick' && canViewCetele(currentTeam, currentUser) && (
            <div className="-mx-4 lg:-mx-6 -mt-4 lg:-mt-6">
              <QuickListPage
                onExportToTeam={requestQuickListImport}
                exportHint={`Onayınızdan sonra "${currentTeam.name}" ekibinin çizelgesine yazılır; siz paylaşana kadar çalışanlar görmez.`}
              />
            </div>
          )}

          {managerView === 'cetele' && canViewCetele(currentTeam, currentUser) && (
            <CeteleView team={currentTeam} viewer={currentUser} monthKey={monthKey} />
          )}

          {managerView === 'messages' && (
            <TeamChat key={currentTeam.id} team={currentTeam} user={currentUser} variant="page" demo={isDemo} demoMessages={demoMessages} />
          )}

          {managerView === 'settings' && (
            <ProfileSettingsView
              team={currentTeam}
              managerName={currentUser.name}
              monthLabel={monthLabel}
              onUpdateTeamMeta={(patch) => updateTeam(currentTeam.id, (t) => ({ ...t, ...patch }))}
              onSaveRules={(newRules, regenerateAfter) => {
                if (regenerateAfter) {
                  const gen = runPeriodGeneration(currentTeam, newRules);
                  applyGeneration(gen, newRules);
                  setManagerView('schedule');
                  showToast(
                    `Ayarlar güncellendi ve ${gen.rangeText} yeniden oluşturuldu.${gen.carryText}`,
                    gen.spread <= hourGapLimit(newRules) ? 'success' : 'warn'
                  );
                } else {
                  updateTeam(currentTeam.id, (t) => ({ ...t, rules: newRules }));
                  showToast(
                    'Ayarlar güncellendi. Sonraki tüm listeler bu kurallara göre oluşturulacak.',
                    'success'
                  );
                }
              }}
              onRegenerateNow={() => handleAutoGenerate(true)}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
        </Suspense>
      </div>

      {/* Create New Team Modal */}
      {newTeamModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print"
          onClick={() => setNewTeamModalOpen(false)}
        >
          <form
            onSubmit={handleCreateNewTeam}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Yeni Ekip Kur</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Aynı yönetici hesabıyla birden çok ekip yönetebilirsiniz. Yeni ekibe özel bir oturum kodu oluşturulacaktır.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewTeamModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Yeni Ekip Adı</span>
              <input
                type="text"
                autoFocus
                required
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Örn. Yoğun Bakım 2. Ekip"
                className="mt-1.5 w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setNewTeamModalOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
              >
                Ekibi Oluştur
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Team Modal */}
      {renameTeamModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print"
          onClick={() => setRenameTeamModalOpen(false)}
        >
          <form
            onSubmit={handleConfirmRenameTeam}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">Ekip Adını Değiştir</h3>
              <button
                type="button"
                onClick={() => setRenameTeamModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Ekip Adı</span>
              <input
                type="text"
                autoFocus
                required
                value={renameTeamValue}
                onChange={(e) => setRenameTeamValue(e.target.value)}
                className="mt-1.5 w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRenameTeamModalOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
              >
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print"
          onClick={() => setConfirmModal(null)}
        >
          <div
            className="w-full max-w-sm bg-white border border-slate-200 rounded-lg shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">{confirmModal.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{confirmModal.description}</p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 text-xs font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg"
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Preview Modal */}
      {showPrintPreview && (
        <Suspense fallback={null}>
        <PrintPreviewModal
          team={currentTeam}
          monthLabel={monthLabel}
          calendarDays={calendarDays}
          schedule={activeSchedule}
          memberStats={memberStats}
          summary={summary}
          onDownloadHtml={() => {
            downloadPrintableScheduleHtml(
              currentTeam,
              monthKey,
              calendarDays,
              activeSchedule,
              memberStats,
              summary
            );
            showToast(
              `${monthLabel} yazdırılabilir dosyası (.html) indirildi. Açıp PDF veya yazıcıya gönderebilirsiniz.`,
              'success'
            );
          }}
          onDownloadCsv={() => {
            downloadTeamScheduleCsv(
              currentTeam,
              monthKey,
              calendarDays,
              activeSchedule,
              memberStats
            );
            showToast(`${monthLabel} çizelgesi CSV olarak indirildi.`, 'success');
          }}
          onClose={() => setShowPrintPreview(false)}
        />
        </Suspense>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 px-4 py-2.5 rounded-lg border shadow-lg text-xs font-medium no-print ${
            toast.tone === 'success'
              ? 'bg-emerald-950 text-emerald-50 border-emerald-800'
              : toast.tone === 'warn'
              ? 'bg-amber-950 text-amber-50 border-amber-800'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

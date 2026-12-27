import { isSchedulePeriod } from '../utils/periods';
import { supabase } from './supabase';
import { ShiftRequest, Team, TeamMember, UserAccount, UserRole } from '../types';
import { buildInitialDatabase } from '../data/seed';
import { generateTeamCode, normalizeTeamCode } from '../utils/shifts';

/* ------------------------------------------------------------------ */
/* Row shapes                                                          */
/* ------------------------------------------------------------------ */

interface UserRow {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  team_id: string | null;
  member_id: string | null;
}

interface TeamRow {
  id: string;
  code: string;
  name: string;
  manager_id: string;
  data: Omit<Team, 'id' | 'code' | 'name' | 'managerId' | 'members' | 'requests'>;
}

interface MemberRow {
  id: string;
  team_id: string;
  position: number;
  data: TeamMember;
}

interface RequestRow {
  id: string;
  team_id: string;
  created_at: string;
  data: ShiftRequest;
}

export interface TeamMessage {
  id: string;
  team_id: string;
  sender_user_id: string;
  sender_name: string;
  body: string;
  created_at: string;
  /** Storage path of an attached photo (`<TEAM_CODE>/...`), if any */
  image_path?: string | null;
  /** Local-only direct image URL (demo/örnek mesajlar); never read from or written to Supabase. */
  image_url?: string | null;
}

const USER_COLUMNS = 'id,name,username,role,team_id,member_id';

/** Supabase/network messages arrive in English; the UI shows them in Turkish. */
const ERROR_TRANSLATIONS: [RegExp, string][] = [
  [/bucket not found/i, 'fotoğraf deposu bulunamadı (Supabase Storage ayarı eksik)'],
  [/object not found|not found/i, 'kayıt bulunamadı'],
  [/row-level security|violates.*policy|permission denied|not authorized|unauthorized/i, 'bu işlem için yetkiniz yok'],
  [/duplicate key|already exists/i, 'bu kayıt zaten var'],
  [/violates foreign key/i, 'bağlı kayıt bulunamadı'],
  [/violates check constraint/i, 'girilen bilgi kurallara uymuyor'],
  [/violates not-null|null value in column/i, 'zorunlu bir alan boş bırakıldı'],
  [/payload too large|exceeded the maximum allowed size|too large/i, 'dosya boyutu sınırı aşıldı'],
  [/mime type .* is not supported|invalid mime/i, 'bu dosya türü desteklenmiyor'],
  [/failed to fetch|networkerror|network request failed|load failed/i, 'bağlantı kurulamadı, internetinizi kontrol edin'],
  [/timeout|timed out/i, 'sunucu zamanında yanıt vermedi'],
  [/jwt|invalid api key|apikey/i, 'sunucu anahtarı geçersiz'],
  [/does not exist/i, 'veritabanı güncellemesi eksik'],
];

export function translateError(message: string | undefined): string {
  if (!message) return 'bilinmeyen hata';
  for (const [re, tr] of ERROR_TRANSLATIONS) if (re.test(message)) return tr;
  // Already Turkish (our own messages) or unknown: keep, but never show raw English sentences.
  return /[çğıöşüÇĞİÖŞÜ]/.test(message) ? message : 'beklenmeyen bir sunucu hatası oluştu';
}

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${translateError(error?.message)}`);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function normalizeUsername(username: string): string {
  return username.trim().toLocaleLowerCase('tr');
}

/** SHA-256(username:password). Not a substitute for real auth; see supabase/schema.sql. */
export async function hashPassword(username: string, password: string): Promise<string> {
  const input = new TextEncoder().encode(`ov:${normalizeUsername(username)}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function rowToUser(row: UserRow): UserAccount {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    password: '',
    role: row.role,
    teamId: row.team_id ?? '',
    memberId: row.member_id ?? undefined,
  };
}

/** Fills rule fields that older saved teams may lack. */
export function normalizeTeam(t: Team): Team {
  return {
    ...t,
    code: normalizeTeamCode(t.code),
    members: t.members ?? [],
    requests: t.requests ?? [],
    schedules: t.schedules ?? {},
    rules: {
      ...t.rules,
      maxConsecutiveAlternateNights:
        typeof t.rules.maxConsecutiveAlternateNights === 'number'
          ? t.rules.maxConsecutiveAlternateNights
          : 2,
      maxConsecutiveDaysOff:
        typeof t.rules.maxConsecutiveDaysOff === 'number' ? t.rules.maxConsecutiveDaysOff : 3,
      annualLeaveBufferBefore: 0,
      annualLeaveBufferAfter: 0,
      shareRequestsWithTeam:
        typeof t.rules.shareRequestsWithTeam === 'boolean' ? t.rules.shareRequestsWithTeam : true,
      workAreaCount: typeof t.rules.workAreaCount === 'number' ? t.rules.workAreaCount : 1,
      workAreas: Array.isArray(t.rules.workAreas) ? t.rules.workAreas : [],
      periodLength: isSchedulePeriod(t.rules.periodLength) ? t.rules.periodLength : 'month',
    },
  };
}

function teamToRow(team: Team): TeamRow {
  const { id, code, name, managerId, members: _m, requests: _r, ...data } = team;
  return { id, code: normalizeTeamCode(code), name, manager_id: managerId, data };
}

function memberToRow(teamId: string, member: TeamMember, position: number): MemberRow {
  return { id: member.id, team_id: teamId, position, data: member };
}

function requestToRow(teamId: string, req: ShiftRequest): RequestRow {
  return { id: req.id, team_id: teamId, created_at: req.createdAt, data: { ...req, teamId } };
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export async function isUsernameTaken(username: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('ov_users')
    .select('id')
    .eq('username', normalizeUsername(username))
    .limit(1);
  if (error) fail('Kullanıcı adı kontrol edilemedi', error);
  return (data ?? []).length > 0;
}

export async function loginUser(username: string, password: string): Promise<UserAccount | null> {
  const hash = await hashPassword(username, password);
  const { data, error } = await supabase.rpc('ov_login', {
    p_username: normalizeUsername(username),
    p_password_hash: hash,
  });
  if (error) fail('Giriş yapılamadı', error);
  const row = (Array.isArray(data) ? data[0] : data) as UserRow | undefined;
  return row ? rowToUser(row) : null;
}

export async function fetchUserById(userId: string): Promise<UserAccount | null> {
  const { data, error } = await supabase
    .from('ov_users')
    .select(USER_COLUMNS)
    .eq('id', userId)
    .maybeSingle();
  if (error) fail('Kullanıcı okunamadı', error);
  return data ? rowToUser(data as UserRow) : null;
}

export async function insertUser(user: UserAccount, password: string): Promise<void> {
  const { error } = await supabase.from('ov_users').insert({
    id: user.id,
    name: user.name,
    username: normalizeUsername(user.username),
    password_hash: await hashPassword(user.username, password),
    role: user.role,
    team_id: user.teamId || null,
    member_id: user.memberId ?? null,
  });
  if (error) {
    if (error.code === '23505') throw new Error('Bu kullanıcı adı zaten kayıtlı.');
    fail('Hesap oluşturulamadı', error);
  }
}

export async function updateUserTeam(userId: string, teamId: string): Promise<void> {
  const { error } = await supabase.from('ov_users').update({ team_id: teamId }).eq('id', userId);
  if (error) fail('Aktif ekip kaydedilemedi', error);
}

/* ------------------------------------------------------------------ */
/* Teams                                                               */
/* ------------------------------------------------------------------ */

/** Looks a team up by its join code (code is trimmed and upper-cased first). */
/**
 * The team a new employee joins with this code: only a real team whose code matches
 * exactly. The shared sample team (Acil Servis, OTV482) is never joinable; its code is
 * only for the demo sign-in buttons.
 */
export async function findTeamByCode(code: string): Promise<{ id: string; name: string; code: string } | null> {
  const clean = normalizeTeamCode(code);
  if (!clean) return null;
  const { data, error } = await supabase
    .from('ov_teams')
    .select('id,name,code')
    .eq('code', clean)
    .neq('id', DEMO_TEAM_ID)
    .maybeSingle();
  if (error) fail('Ekip aranamadı', error);
  return data ?? null;
}

/**
 * Strips manager-only data before a team reaches an employee session: unpublished draft
 * cells, selected-day staff lists and generation reports (which feed the manager's tally).
 * Employees still get published schedules, rules, members and requests.
 */
export function sanitizeTeamForViewer(team: Team, viewer?: UserAccount | null): Team {
  if (!viewer || viewer.role === 'manager') return team;
  const schedules: Team['schedules'] = {};
  for (const [mk, s] of Object.entries(team.schedules ?? {})) {
    const { dayAssignments: _d, balanceReport: _b, ...rest } = s;
    schedules[mk] = { ...rest, cells: {} };
  }
  return { ...team, schedules };
}

/** Loads full teams (with members and requests) by id; pass the viewer to apply role filtering. */
export async function fetchTeams(teamIds: string[], viewer?: UserAccount | null): Promise<Team[]> {
  const ids = [...new Set(teamIds.filter(Boolean))];
  if (ids.length === 0) return [];
  const [teamsRes, membersRes, requestsRes] = await Promise.all([
    supabase.from('ov_teams').select('id,code,name,manager_id,data').in('id', ids),
    supabase.from('ov_members').select('id,team_id,position,data').in('team_id', ids).order('position'),
    supabase
      .from('ov_requests')
      .select('id,team_id,created_at,data')
      .in('team_id', ids)
      .order('created_at', { ascending: false }),
  ]);
  if (teamsRes.error) fail('Ekipler okunamadı', teamsRes.error);
  if (membersRes.error) fail('Ekip üyeleri okunamadı', membersRes.error);
  if (requestsRes.error) fail('Talepler okunamadı', requestsRes.error);

  const members = (membersRes.data ?? []) as MemberRow[];
  const requests = (requestsRes.data ?? []) as RequestRow[];
  return ((teamsRes.data ?? []) as TeamRow[]).map((row) =>
    sanitizeTeamForViewer(normalizeTeam({
      ...(row.data as Team),
      id: row.id,
      code: row.code,
      name: row.name,
      managerId: row.manager_id,
      members: members.filter((m) => m.team_id === row.id).map((m) => m.data),
      requests: requests.filter((r) => r.team_id === row.id).map((r) => r.data),
    }), viewer)
  );
}

/** Every team the user should see: managers get their managed teams, employees their own. */
export async function fetchWorkspaceTeams(user: UserAccount): Promise<Team[]> {
  if (user.role !== 'manager') return fetchTeams([user.teamId], user);
  const { data, error } = await supabase.from('ov_teams').select('id').eq('manager_id', user.id);
  if (error) fail('Ekipler okunamadı', error);
  return fetchTeams([user.teamId, ...(data ?? []).map((r) => r.id as string)], user);
}

/**
 * Inserts a brand-new team with all members and requests. If the join code
 * is already taken, a fresh one is generated; the stored team is returned.
 */
export async function insertTeam(team: Team): Promise<Team> {
  let candidate = { ...team, code: normalizeTeamCode(team.code) };
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await supabase.from('ov_teams').insert(teamToRow(candidate));
    if (!error) {
      await pushTeamDiff(undefined, candidate);
      return candidate;
    }
    if (error.code !== '23505') fail('Ekip oluşturulamadı', error);
    candidate = { ...candidate, code: generateTeamCode([]) };
  }
  throw new Error('Benzersiz bir oturum kodu üretilemedi, tekrar deneyin.');
}

export async function insertMember(teamId: string, member: TeamMember, position: number): Promise<void> {
  const { error } = await supabase.from('ov_members').insert(memberToRow(teamId, member, position));
  if (error) fail('Ekibe katılım kaydedilemedi', error);
}

export async function countMembers(teamId: string): Promise<number> {
  const { count, error } = await supabase
    .from('ov_members')
    .select('id', { count: 'exact', head: true })
    .eq('team_id', teamId);
  if (error) fail('Ekip üyeleri sayılamadı', error);
  return count ?? 0;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Writes only what changed between two versions of a team: the team row,
 * individual member rows and individual request rows. `prev` undefined means
 * every member and request is new.
 */
export async function pushTeamDiff(
  prev: Team | undefined,
  next: Team,
  opts: { allowCore?: boolean } = {}
): Promise<void> {
  // Employee sessions hold a filtered copy of the team; they must never overwrite rules/schedules.
  if (prev && opts.allowCore !== false) {
    const { members: _pm, requests: _pr, ...prevCore } = prev;
    const { members: _nm, requests: _nr, ...nextCore } = next;
    if (!same(prevCore, nextCore)) {
      const { error } = await supabase.from('ov_teams').upsert(teamToRow(next));
      if (error) fail('Ekip kaydedilemedi', error);
    }
  }

  const prevMembers = new Map((prev?.members ?? []).map((m, i) => [m.id, { m, i }]));
  const memberUpserts = next.members
    .map((m, i) => ({ m, i }))
    .filter(({ m, i }) => {
      const old = prevMembers.get(m.id);
      return !old || old.i !== i || !same(old.m, m);
    })
    .map(({ m, i }) => memberToRow(next.id, m, i));
  const nextMemberIds = new Set(next.members.map((m) => m.id));
  const memberDeletes = [...prevMembers.keys()].filter((id) => !nextMemberIds.has(id));

  const prevRequests = new Map((prev?.requests ?? []).map((r) => [r.id, r]));
  const requestUpserts = next.requests
    .filter((r) => !same(prevRequests.get(r.id), r))
    .map((r) => requestToRow(next.id, r));
  const nextRequestIds = new Set(next.requests.map((r) => r.id));
  const requestDeletes = [...prevRequests.keys()].filter((id) => !nextRequestIds.has(id));

  const ops: PromiseLike<{ error: { message: string } | null }>[] = [];
  if (memberUpserts.length) ops.push(supabase.from('ov_members').upsert(memberUpserts));
  if (memberDeletes.length) ops.push(supabase.from('ov_members').delete().in('id', memberDeletes));
  if (requestUpserts.length) ops.push(supabase.from('ov_requests').upsert(requestUpserts));
  if (requestDeletes.length) ops.push(supabase.from('ov_requests').delete().in('id', requestDeletes));
  const results = await Promise.all(ops);
  const failed = results.find((r) => r.error);
  if (failed) fail('Değişiklikler kaydedilemedi', failed.error);
}

/* ------------------------------------------------------------------ */
/* Demo data                                                           */
/* ------------------------------------------------------------------ */

export const DEMO_TEAM_ID = 'team-demo-1';
export const DEMO_USER_IDS = { manager: 'usr-mgr-1', employee: 'usr-emp-1' } as const;
const DEMO_USERNAMES = new Set(['yonetici', 'calisan']);

export function isDemoUsername(username: string): boolean {
  return DEMO_USERNAMES.has(normalizeUsername(username));
}

/** Creates the sample team and accounts if missing; `reset` rebuilds the team from scratch. */
export async function ensureDemoSeed(reset = false): Promise<void> {
  if (!reset) {
    const { data, error } = await supabase.from('ov_teams').select('id').eq('id', DEMO_TEAM_ID).maybeSingle();
    if (error) fail('Örnek veri kontrol edilemedi', error);
    if (data) return;
  }
  const seed = buildInitialDatabase();
  const team = normalizeTeam(seed.teams[0]);

  const del = await supabase.from('ov_teams').delete().eq('id', DEMO_TEAM_ID); // cascades members/requests/messages
  if (del.error) fail('Örnek veri sıfırlanamadı', del.error);
  const ins = await supabase.from('ov_teams').insert(teamToRow(team));
  if (ins.error) fail('Örnek ekip yüklenemedi', ins.error);
  await pushTeamDiff(undefined, team);

  for (const u of seed.users) {
    const exists = await fetchUserById(u.id);
    if (exists) {
      await updateUserTeam(u.id, DEMO_TEAM_ID);
    } else {
      await insertUser(u, u.password);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Team messages                                                       */
/* ------------------------------------------------------------------ */

export const TEAM_PHOTO_BUCKET = 'team-photos';
const MESSAGE_COLUMNS = 'id,team_id,sender_user_id,sender_name,body,created_at';
const MESSAGE_COLUMNS_WITH_IMAGE = `${MESSAGE_COLUMNS},image_path`;

/** True when the database has not been migrated for photos yet (image_path column missing). */
function isMissingImageColumn(error: { message?: string; code?: string } | null): boolean {
  return Boolean(error && (error.code === '42703' || error.code === 'PGRST204' || /image_path/.test(error.message ?? '')));
}

export async function fetchTeamMessages(teamId: string, limit = 100): Promise<TeamMessage[]> {
  const query = (cols: string) =>
    supabase
      .from('team_messages')
      .select(cols)
      .eq('team_id', teamId)
      .order('created_at', { ascending: false })
      .limit(limit);
  let { data, error } = await query(MESSAGE_COLUMNS_WITH_IMAGE);
  if (isMissingImageColumn(error)) ({ data, error } = await query(MESSAGE_COLUMNS));
  if (error) fail('Mesajlar okunamadı', error);
  return ((data ?? []) as unknown as TeamMessage[]).reverse();
}

/** Shrinks a phone photo to at most `maxSide` px and re-encodes it as JPEG (keeps GIFs as-is). */
async function prepareImage(file: File, maxSide = 1600): Promise<{ blob: Blob; ext: string; type: string }> {
  if (file.type === 'image/gif') return { blob: file, ext: 'gif', type: file.type };
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
    if (blob) return { blob, ext: 'jpg', type: 'image/jpeg' };
  } catch {
    // fall through to the original file (e.g. formats the browser cannot decode)
  }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  return { blob: file, ext, type: file.type || 'image/jpeg' };
}

/**
 * Uploads a photo into the team's folder (`<TEAM_CODE>/...`). Storage policies only accept
 * paths whose first folder is an existing team code.
 */
export async function uploadTeamPhoto(team: Pick<Team, 'code'>, file: File): Promise<string> {
  const teamCode = normalizeTeamCode(team.code);
  if (!teamCode) throw new Error('Fotoğraf yüklenemedi: aktif ekibin oturum kodu bulunamadı.');
  if (!file.type.startsWith('image/')) throw new Error('Yalnızca fotoğraf (resim) dosyası gönderilebilir.');
  const { blob, ext, type } = await prepareImage(file);
  if (blob.size > 5 * 1024 * 1024) throw new Error('Fotoğraf 5 MB sınırını aşıyor.');
  const path = `${teamCode}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(TEAM_PHOTO_BUCKET).upload(path, blob, {
    contentType: type,
    upsert: false,
  });
  if (error) fail('Fotoğraf yüklenemedi', error);
  return path;
}

/** Short-lived URL for showing a team photo (requires the read policy for the team folder). */
export async function getTeamPhotoUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(TEAM_PHOTO_BUCKET).createSignedUrl(path, 60 * 60);
  if (error || !data?.signedUrl) fail('Fotoğraf açılamadı', error);
  return data!.signedUrl;
}

/** Downloads a team photo as a Blob (for saving it as a file without exposing the storage link). */
export async function downloadTeamPhoto(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from(TEAM_PHOTO_BUCKET).download(path);
  if (error || !data) fail('Fotoğraf indirilemedi', error);
  return data!;
}

/** Saves a message for the active team; team_code (required by the table) is the team's join code. */
export async function sendTeamMessage(
  team: Pick<Team, 'id' | 'code'>,
  sender: UserAccount,
  body: string,
  imagePath?: string
): Promise<TeamMessage> {
  const teamCode = normalizeTeamCode(team.code);
  if (!teamCode) throw new Error('Mesaj gönderilemedi: aktif ekibin oturum kodu bulunamadı.');
  const row: Record<string, unknown> = {
    team_id: team.id,
    team_code: teamCode,
    sender_user_id: sender.id,
    sender_name: sender.name,
    body: body.trim(),
  };
  if (imagePath) row.image_path = imagePath;
  const { data, error } = await supabase
    .from('team_messages')
    .insert(row)
    .select(imagePath ? MESSAGE_COLUMNS_WITH_IMAGE : MESSAGE_COLUMNS)
    .single();
  if (error) {
    if (imagePath && isMissingImageColumn(error)) {
      throw new Error('Fotoğraf gönderimi için veritabanı güncellemesi (migration_002) henüz çalıştırılmamış.');
    }
    fail('Mesaj gönderilemedi', error);
  }
  return data as unknown as TeamMessage;
}

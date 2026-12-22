import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { TeamRules, UserRole } from '../types';
import { createDefaultRules, generateTeamCode, normalizeTeamCode, PROFESSION_OPTIONS } from '../utils/shifts';
import { findTeamByCode, isUsernameTaken } from '../lib/remoteDb';
import { HERO_IMAGE } from '../data/publicContent';
import { ShiftRulesEditor } from './ShiftRulesEditor';
import { PWAInstallButton } from './PWAInstallButton';

/** Async handlers resolve to an error message, or null on success. */
type AsyncResult = Promise<string | null>;

interface AuthScreenProps {
  initialMode?: 'login' | 'register';
  onBackToHome?: () => void;
  onLogin: (username: string, password: string) => AsyncResult;
  onDemoLogin: (kind: 'manager' | 'employee') => AsyncResult;
  onRegisterManager: (payload: {
    name: string;
    username: string;
    password: string;
    teamName: string;
    teamCode: string;
    profession: string;
    rules: TeamRules;
  }) => AsyncResult;
  onRegisterEmployee: (payload: {
    name: string;
    username: string;
    password: string;
    teamCode: string;
  }) => AsyncResult;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  initialMode = 'login',
  onBackToHome,
  onLogin,
  onDemoLogin,
  onRegisterManager,
  onRegisterEmployee,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<UserRole>('manager');
  const [managerStep, setManagerStep] = useState<1 | 2>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(true);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Login fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Shared register fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [registerError, setRegisterError] = useState('');

  // Manager-specific register fields
  const [teamName, setTeamName] = useState('');
  const [profession, setProfession] = useState(PROFESSION_OPTIONS[0]);
  const [customProfession, setCustomProfession] = useState('');
  const [generatedCode] = useState(() => generateTeamCode([]));
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [rules, setRules] = useState<TeamRules>(() => createDefaultRules(2));

  // Employee-specific register fields
  const [joinCode, setJoinCode] = useState('');

  // Live lookup of the join code in Supabase (debounced)
  const [matchedTeam, setMatchedTeam] = useState<{ id: string; name: string; code: string } | null>(null);
  const [codeLookupDone, setCodeLookupDone] = useState(false);
  useEffect(() => {
    const clean = normalizeTeamCode(joinCode);
    setMatchedTeam(null);
    setCodeLookupDone(false);
    if (!clean) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      findTeamByCode(clean)
        .then((team) => {
          if (!cancelled) setMatchedTeam(team);
        })
        .catch(() => {
          if (!cancelled) setMatchedTeam(null);
        })
        .finally(() => {
          if (!cancelled) setCodeLookupDone(true);
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [joinCode]);

  const demoManager = { name: 'Elif Kaya' };
  const demoEmployee = { name: 'Ayşe Yılmaz' };

  const runDemoLogin = async (kind: 'manager' | 'employee') => {
    if (busy) return;
    setBusy(true);
    setLoginError('');
    const err = await onDemoLogin(kind);
    setBusy(false);
    if (err) setLoginError(err);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(generatedCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setManagerStep(1);
    setRegisterError('');
    setLoginError('');
    setShowPassword(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setLoginError('');
    if (!loginUsername.trim() || !loginPassword) {
      setLoginError('Kullanıcı adı veya şifre hatalı.');
      return;
    }
    setBusy(true);
    const err = await onLogin(loginUsername.trim(), loginPassword);
    setBusy(false);
    if (err) setLoginError(err);
  };

  const checkUsernameFree = async (): Promise<boolean> => {
    try {
      if (await isUsernameTaken(username)) {
        setRegisterError('Bu kullanıcı adı zaten kayıtlı.');
        return false;
      }
      return true;
    } catch (err) {
      setRegisterError((err as Error).message);
      return false;
    }
  };

  const handleManagerNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setRegisterError('');
    if (!name.trim()) return setRegisterError('Lütfen ad soyad girin.');
    if (!username.trim()) return setRegisterError('Lütfen kullanıcı adı girin.');
    if (password.length < 8) return setRegisterError('Şifre en az 8 karakter olmalıdır.');
    if (!teamName.trim()) return setRegisterError('Lütfen birim veya ekip adı girin.');
    if (profession === 'Diğer' && !customProfession.trim()) {
      return setRegisterError('Lütfen meslek adını yazın.');
    }
    setBusy(true);
    const free = await checkUsernameFree();
    setBusy(false);
    if (free) setManagerStep(2);
  };

  const handleManagerFinish = async () => {
    if (busy) return;
    setRegisterError('');
    const finalProfession = profession === 'Diğer' ? customProfession.trim() : profession;
    setBusy(true);
    const err = await onRegisterManager({
      name: name.trim(),
      username: username.trim(),
      password,
      teamName: teamName.trim(),
      teamCode: normalizeTeamCode(generatedCode),
      profession: finalProfession,
      rules,
    });
    setBusy(false);
    if (err) setRegisterError(err);
  };

  const handleEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setRegisterError('');
    if (!name.trim()) return setRegisterError('Lütfen ad soyad girin.');
    if (!username.trim()) return setRegisterError('Lütfen kullanıcı adı girin.');
    if (password.length < 8) return setRegisterError('Şifre en az 8 karakter olmalıdır.');
    if (!normalizeTeamCode(joinCode)) {
      return setRegisterError('Geçersiz ekip kodu: bu kodla eşleşen bir ekip bulunamadı.');
    }
    setBusy(true);
    const free = await checkUsernameFree();
    if (!free) {
      setBusy(false);
      return;
    }
    const err = await onRegisterEmployee({
      name: name.trim(),
      username: username.trim(),
      password,
      teamCode: normalizeTeamCode(joinCode),
    });
    setBusy(false);
    if (err) setRegisterError(err);
  };

  const isWideStep = mode === 'register' && role === 'manager' && managerStep === 2;

  // Manager Step 2 uses a wide focused stage for configuring 1-6 shifts comfortably on desktop & mobile
  if (isWideStep) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A] flex flex-col">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToHome}
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
            >
              Otomatik <span className="text-teal-700">Vardiya</span>
            </button>
            <button
              type="button"
              onClick={() => setManagerStep(1)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Bilgilere Dön
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-semibold text-teal-800">
                  Kurulum · Adım 2 / 2
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                  {teamName} — Vardiya ve Nöbet Kuralları
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Oturum Kodu:{' '}
                  <span className="font-mono font-bold text-teal-800">{generatedCode}</span> · Bu
                  ayarları daha sonra profil ayarlarından güncelleyebilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedCode ? 'Kopyalandı' : 'Kodu Kopyala'}
              </button>
            </div>

            <ShiftRulesEditor rules={rules} onChange={setRules} compact />

            {registerError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {registerError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setManagerStep(1)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Geri Dön
              </button>
              <button
                type="button"
                onClick={handleManagerFinish}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Ekibi Kur ve Başla
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A] flex flex-col">
      {/* Subtle Top Navigation Bar */}
      <header className="w-full bg-white/90 backdrop-blur-sm border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            Otomatik <span className="text-teal-700">Vardiya</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="outline" label="Uygulamayı İndir" />
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ana Sayfa</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Facebook-Style Side-by-Side Split Layout */}
      <main className="flex-1 flex items-start lg:items-center">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-center">
            {/* LEFT BRAND COLUMN — Desktop Prominent, Mobile Compact Header Above Card */}
            <div className="lg:col-span-7 space-y-5 lg:space-y-7">
              <div className="space-y-3 text-center lg:text-left">
                <div className="text-xs font-semibold text-teal-800">
                  Tamamen ücretsiz · Vardiyalı çalışan tüm işyerleri için
                </div>

                <h1
                  className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-slate-900 leading-[1.08]"
                  style={{ textWrap: 'balance' }}
                >
                  Otomatik <span className="text-teal-700">Vardiya</span> ile adil çizelgeler hazırlayın.
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed max-w-[46ch] mx-auto lg:mx-0">
                  Ekibinizi tek bir oturum kodunda toplayın; izin taleplerini görün, adil ve dengeli
                  aylık nöbet listesini dakikalar içinde hazırlayıp paylaşın.
                </p>
              </div>

              {/* Desktop-only Visual Showcase + Editorial Trust Rows */}
              <div className="hidden lg:block space-y-6 pt-1">
                {!heroImgFailed && (
                  <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                    <img
                      src={HERO_IMAGE}
                      alt="Aylık vardiya çizelgesini planlayan ekip yöneticileri"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-56 xl:h-64 object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-5 pt-1 border-t border-slate-200">
                  <div className="pt-4">
                    <div className="text-sm font-bold text-slate-900">0 TL · Ücretsiz</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Kart, abonelik veya ekip limiti olmadan kullanın.
                    </p>
                  </div>
                  <div className="pt-4">
                    <div className="text-sm font-bold text-slate-900">50+ Sektör</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Sağlıktan güvenliğe, fabrikadan havacılığa uyumlu.
                    </p>
                  </div>
                  <div className="pt-4">
                    <div className="text-sm font-bold text-slate-900">Esnek Saat Farkı</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      En az–en çok saat farkını siz belirlersiniz; liste ona göre hazırlanır.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT AUTH CARD COLUMN — Anchored to the side like Facebook */}
            <div className="lg:col-span-5 w-full max-w-[440px] mx-auto lg:mx-0 lg:ml-auto">
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-900/[0.06] overflow-hidden">
                {/* Subtle accent top edge */}
                <div className="h-1 w-full bg-teal-700" />

                <div className="p-5 sm:p-7 space-y-5">
                  {/* LOGIN MODE */}
                  {mode === 'login' && (
                    <>
                      <div className="space-y-1">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900">
                          Giriş Yap
                        </h2>
                        <p className="text-xs text-slate-500">
                          Çalışma alanınıza ve ekip çizelgenize erişin.
                        </p>
                      </div>

                      <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                        <label className="block">
                          <span className="text-xs font-medium text-slate-700">
                            Kullanıcı Adı
                          </span>
                          <input
                            type="text"
                            autoComplete="username"
                            value={loginUsername}
                            onChange={(e) => setLoginUsername(e.target.value)}
                            placeholder="Örn: ayse.yilmaz"
                            className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 transition-colors"
                          />
                        </label>

                        <label className="block">
                          <span className="text-xs font-medium text-slate-700">Şifre</span>
                          <div className="relative mt-1.5">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="current-password"
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="En az 8 karakter"
                              className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 transition-colors"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((s) => !s)}
                              aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </label>

                        {loginError && (
                          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                            {loginError}
                          </div>
                        )}

                        <button
                          type="submit"
                          className="w-full py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors shadow-sm"
                        >
                          Giriş Yap
                        </button>
                      </form>

                      <div className="relative flex items-center py-0.5">
                        <div className="flex-1 border-t border-slate-200" />
                        <span className="px-3 text-[11px] font-medium text-slate-400">veya</span>
                        <div className="flex-1 border-t border-slate-200" />
                      </div>

                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="w-full py-2.5 text-sm font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200/80 rounded-xl transition-colors"
                      >
                        Ücretsiz Hesap Oluştur
                      </button>

                      {(demoManager || demoEmployee) && (
                        <div className="pt-3 border-t border-slate-100 space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowDemoAccounts((v) => !v)}
                            className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                          >
                            <span>Hızlı Deneme Hesapları</span>
                            <span>{showDemoAccounts ? 'Gizle' : 'Göster'}</span>
                          </button>

                          {showDemoAccounts && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {demoManager && (
                                <button
                                  type="button"
                                  onClick={() => void runDemoLogin('manager')}
                                  className="text-left px-3 py-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-slate-900">
                                    Yönetici Paneli
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    Kod: <span className="font-mono font-semibold">OTV482</span>
                                  </div>
                                </button>
                              )}
                              {demoEmployee && (
                                <button
                                  type="button"
                                  onClick={() => void runDemoLogin('employee')}
                                  className="text-left px-3 py-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-slate-900">
                                    Çalışan Paneli
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {demoEmployee.name}
                                  </div>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* REGISTER MODE */}
                  {mode === 'register' && (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h2 className="text-xl font-bold tracking-tight text-slate-900">
                            Hesap Oluştur
                          </h2>
                          <p className="text-xs text-slate-500">
                            Yönetici olarak ekip kurun veya kodla katılın.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className="text-xs font-semibold text-teal-800 hover:text-teal-950 whitespace-nowrap pt-1"
                        >
                          Giriş Yap
                        </button>
                      </div>

                      {/* Role Selection */}
                      <div>
                        <span className="text-xs font-medium text-slate-700 block mb-1.5">
                          Hesap Türü
                        </span>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRole('manager');
                              setRegisterError('');
                            }}
                            className={`p-3 rounded-xl border text-left transition-colors ${
                              role === 'manager'
                                ? 'border-teal-600 bg-teal-50/60 text-teal-950'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold">
                              <ShieldCheck
                                className={`w-4 h-4 shrink-0 ${
                                  role === 'manager' ? 'text-teal-700' : 'text-slate-400'
                                }`}
                              />
                              Yönetici
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                              Ekip kurar, oturum kodu alır.
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setRole('employee');
                              setRegisterError('');
                            }}
                            className={`p-3 rounded-xl border text-left transition-colors ${
                              role === 'employee'
                                ? 'border-teal-600 bg-teal-50/60 text-teal-950'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold">
                              <Users
                                className={`w-4 h-4 shrink-0 ${
                                  role === 'employee' ? 'text-teal-700' : 'text-slate-400'
                                }`}
                              />
                              Çalışan
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                              Oturum koduyla ekibe katılır.
                            </p>
                          </button>
                        </div>
                      </div>

                      {/* MANAGER STEP 1 */}
                      {role === 'manager' && (
                        <form onSubmit={handleManagerNext} className="space-y-3">
                          <label className="block">
                            <span className="text-xs font-medium text-slate-700">Ad Soyad</span>
                            <input
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Örn. Selim Yılmaz"
                              className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                            />
                          </label>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="block">
                              <span className="text-xs font-medium text-slate-700">
                                Kullanıcı Adı
                              </span>
                              <input
                                type="text"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="selim.yilmaz"
                                className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                              />
                            </label>
                            <label className="block">
                              <span className="text-xs font-medium text-slate-700">Şifre</span>
                              <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                minLength={8}
                                placeholder="En az 8 karakter"
                                className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                              />
                            </label>
                          </div>

                          <label className="block">
                            <span className="text-xs font-medium text-slate-700">
                              Birim / Ekip Adı
                            </span>
                            <input
                              type="text"
                              value={teamName}
                              onChange={(e) => setTeamName(e.target.value)}
                              placeholder="Örn. Yoğun Bakım Servisi"
                              className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-medium text-slate-700">
                              Meslek Seçimi
                            </span>
                            <select
                              value={profession}
                              onChange={(e) => setProfession(e.target.value)}
                              className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                            >
                              {PROFESSION_OPTIONS.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                            <span className="text-[11px] text-slate-500 mt-1 block">
                              Yalnızca yöneticinin profil ayarlarında görünür.
                            </span>
                          </label>

                          {profession === 'Diğer' && (
                            <label className="block">
                              <span className="text-xs font-medium text-slate-700">Meslek Adı</span>
                              <input
                                type="text"
                                value={customProfession}
                                onChange={(e) => setCustomProfession(e.target.value)}
                                placeholder="Meslek adını yazın"
                                className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                              />
                            </label>
                          )}

                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <label className="block">
                              <span className="text-xs font-medium text-slate-800 block">
                                En fazla fazla mesai farkı (saat)
                              </span>
                              <div className="mt-1.5 flex items-center gap-2">
                                <div className="relative flex-1">
                                  <input
                                    type="number"
                                    min={0}
                                    max={72}
                                    value={rules.maxHourGap > 0 ? rules.maxHourGap : ''}
                                    placeholder="Otomatik"
                                    data-testid="setup-max-ot-gap"
                                    aria-label="En fazla fazla mesai farkı (saat)"
                                    onChange={(e) => {
                                      const val = Math.max(0, Math.min(200, Number(e.target.value) || 0));
                                      setRules((prev) => ({ ...prev, maxHourGap: val }));
                                    }}
                                    className="w-full px-3 py-2 text-sm font-mono font-bold text-teal-900 tabular-nums bg-white border border-teal-300 rounded-lg pr-12 focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                                  />
                                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-teal-700">
                                    saat
                                  </span>
                                </div>
                              </div>
                            </label>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {[0, 8, 12, 16, 24].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setRules((prev) => ({ ...prev, maxHourGap: preset }))}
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
                            <span className="text-[11px] text-slate-500 block leading-snug">
                              Fazla mesai = çalışılan − zorunlu saat (izin ve rapor düşülür). Dağıtım farkı bu sınıra çekmeye çalışır; tutmazsa nedeni yazılır. Boş ya da 0 = otomatik (esnek).
                            </span>
                          </div>

                          <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200/80 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-[11px] font-medium text-teal-900/70">
                                Ekip Oturum Kodunuz
                              </div>
                              <div className="text-lg font-mono font-bold tracking-widest text-teal-900">
                                {generatedCode}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleCopyCode}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-900 bg-white border border-teal-200 hover:bg-teal-50 rounded-lg transition-colors"
                            >
                              {copiedCode ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {copiedCode ? 'Kopyalandı' : 'Kopyala'}
                            </button>
                          </div>

                          {registerError && (
                            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                              {registerError}
                            </div>
                          )}

                          <button
                            type="submit"
                            className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
                          >
                            <span>Vardiya Ayarlarına Geç</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </form>
                      )}

                      {/* EMPLOYEE REGISTRATION */}
                      {role === 'employee' && (
                        <form onSubmit={handleEmployeeSubmit} className="space-y-3">
                          <label className="block">
                            <span className="text-xs font-medium text-slate-700">
                              Yönetici Oturum Kodu
                            </span>
                            <input
                              type="text"
                              value={joinCode}
                              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                              placeholder="Örn. 0A1B2C"
                              className="mt-1 w-full px-3.5 py-2 text-sm font-mono font-semibold tracking-widest uppercase bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                            />
                            {joinCode.trim() && codeLookupDone && (
                              <span
                                className={`mt-1 block text-xs font-medium ${
                                  matchedTeam ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {matchedTeam
                                  ? `Ekip bulundu: ${matchedTeam.name} (Yönetici onayından sonra ekibe dahil olursunuz)`
                                  : 'Geçersiz ekip kodu: bu kodla eşleşen bir ekip bulunamadı.'}
                              </span>
                            )}
                          </label>

                          <label className="block">
                            <span className="text-xs font-medium text-slate-700">Ad Soyad</span>
                            <input
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Örn. Hasan Demir"
                              className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                            />
                          </label>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="block">
                              <span className="text-xs font-medium text-slate-700">
                                Kullanıcı Adı
                              </span>
                              <input
                                type="text"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="hasan.demir"
                                className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                              />
                            </label>
                            <label className="block">
                              <span className="text-xs font-medium text-slate-700">Şifre</span>
                              <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                minLength={8}
                                placeholder="En az 8 karakter"
                                className="mt-1 w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                              />
                            </label>
                          </div>

                          {registerError && (
                            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                              {registerError}
                            </div>
                          )}

                          <button
                            type="submit"
                            className="w-full py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
                          >
                            Ekibe Katıl ve Hesap Oluştur
                          </button>
                        </form>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Mobile-only compact trust strip beneath card */}
              <div className="lg:hidden mt-6 grid grid-cols-3 gap-3 text-center px-1">
                <div>
                  <div className="text-sm font-mono font-bold text-slate-900">0 TL</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Ücretsiz</div>
                </div>
                <div>
                  <div className="text-sm font-mono font-bold text-slate-900">50+</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">İş kolu</div>
                </div>
                <div>
                  <div className="text-sm font-mono font-bold text-slate-900">Özel</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Saat farkı sınırı</div>
                </div>
              </div>

              <p className="mt-4 text-center text-[11px] text-slate-500 leading-relaxed px-2">
                Otomatik Vardiya tarayıcınızda çalışır ve ücretsizdir. Örnek verilerle giriş yapmadan da
                Hızlı Deneme butonlarıyla inceleyebilirsiniz.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Quiet Footer */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 Otomatik Vardiya · Vardiyalı tüm ekipler için ücretsiz</span>
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="hover:text-teal-800 transition-colors"
            >
              Tanıtım ve Bilgi Sayfaları
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Copy, Check, RefreshCw, RotateCcw, Shuffle, Users, Plus, X } from 'lucide-react';
import type { Team, UserAccount } from '../types';

interface KuraPageProps {
  /** Aktif ekip oturumu varsa ekip; yoksa null (elle giriş modu). */
  team: Team | null;
  /** Oturum açan kullanıcı (yönetici adını rozet olarak eklemek için). */
  user: UserAccount | null;
  onNavigateHome: () => void;
  onOpenLogin: () => void;
}

/** Segment renkleri — site paletiyle (teal / slate) uyumlu, dönüşümlü kullanılır. */
const WHEEL_COLORS = [
  '#0f766e', '#0e7490', '#115e59', '#155e75', '#047857',
  '#0369a1', '#1e7d74', '#0d9488', '#1d4ed8', '#0891b2',
];

/** "Saat 12" tepesinden saat yönünde ölçülen açı için çember üzerindeki nokta. */
function pointOnCircle(cx: number, cy: number, r: number, angleDeg: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

/** Virgül veya satır sonuyla ayrılan metni benzersiz, temiz adaylara böler. */
/** Elle yazılan "kaç kişi" değerini 1..havuz aralığına kıstırır (boş/geçersiz = 1). */
function clampCount(raw: string, poolSize: number): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, Math.max(1, poolSize || 1));
}

function parseNames(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const piece of raw.split(/[\n,]+/)) {
    const name = piece.trim().replace(/\s+/g, ' ');
    if (!name) continue;
    const key = name.toLocaleLowerCase('tr');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

interface Candidate {
  name: string;
  isManager: boolean;
}

export const KuraPage: React.FC<KuraPageProps> = ({ team, user, onNavigateHome, onOpenLogin }) => {
  const hasTeam = Boolean(team);

  /** Ekip adayları: aktif ve onaylı çalışanlar + (biliniyorsa) yönetici adı. */
  const teamCandidates = useMemo<Candidate[]>(() => {
    if (!team) return [];
    const managerName = user?.role === 'manager' ? user.name.trim() : '';
    const seen = new Set<string>();
    const list: Candidate[] = [];
    if (managerName) {
      seen.add(managerName.toLocaleLowerCase('tr'));
      list.push({ name: managerName, isManager: true });
    }
    for (const m of team.members) {
      if (!m.active || m.approvalStatus === 'pending') continue;
      const name = m.name.trim();
      if (!name) continue;
      const key = name.toLocaleLowerCase('tr');
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ name, isManager: false });
    }
    return list;
  }, [team, user]);

  // ---- Aday havuzu kaynakları ----
  // Ekip modunda tıklanarak seçilen isimler + elle eklenenler; oturumsuzda textarea.
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [manualNames, setManualNames] = useState<string[]>([]);
  const [manualInput, setManualInput] = useState('');
  const [rawText, setRawText] = useState('');

  const pool = useMemo<string[]>(() => {
    if (hasTeam) {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const c of teamCandidates) {
        if (!picked.has(c.name)) continue;
        const key = c.name.toLocaleLowerCase('tr');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(c.name);
      }
      for (const n of manualNames) {
        const key = n.toLocaleLowerCase('tr');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(n);
      }
      return out;
    }
    return parseNames(rawText);
  }, [hasTeam, teamCandidates, picked, manualNames, rawText]);

  // ---- Çekiliş durumu ----
  // Elle yazmaya izin vermek için ham metin; sınır (1..havuz) yalnız blur/çekiliş anında uygulanır.
  const [countRaw, setCountRaw] = useState('1');
  const [winners, setWinners] = useState<string[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [copied, setCopied] = useState(false);
  const pendingWinner = useRef<string | null>(null);

  const remaining = useMemo(() => pool.filter((n) => !winners.includes(n)), [pool, winners]);

  // Havuz değişince çekilişi tazele (eski kazananlar artık havuzda olmayabilir).
  const poolKey = pool.join('\u0001');
  useEffect(() => {
    setWinners([]);
    pendingWinner.current = null;
    setSpinning(false);
  }, [poolKey]);

  const target = clampCount(countRaw, pool.length);
  const done = pool.length > 0 && winners.length >= target;

  const spin = () => {
    if (spinning || remaining.length === 0 || winners.length >= target) return;
    // Çekiliş anında ham değeri sınıra çek (kullanıcı blur etmemiş olabilir).
    if (String(target) !== countRaw) setCountRaw(String(target));
    const idx = Math.floor(Math.random() * remaining.length);
    const winner = remaining[idx];
    const seg = 360 / remaining.length;
    const center = idx * seg + seg / 2; // tepeye getirilecek dilim merkezi
    const base = ((360 - center) % 360 + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    const delta = (base - current + 360) % 360;
    pendingWinner.current = winner;
    setSpinning(true);
    setRotation((r) => r + 360 * 5 + delta);
  };

  const onSpinEnd = () => {
    if (!spinning) return;
    const w = pendingWinner.current;
    pendingWinner.current = null;
    setSpinning(false);
    if (w) setWinners((prev) => (prev.includes(w) ? prev : [...prev, w]));
  };

  const reDraw = () => {
    if (spinning) return;
    setWinners([]);
    pendingWinner.current = null;
  };

  const resetAll = () => {
    if (spinning) return;
    setWinners([]);
    pendingWinner.current = null;
    setPicked(new Set());
    setManualNames([]);
    setManualInput('');
    setRawText('');
    setCountRaw('1');
    setRotation(0);
  };

  const copyResults = () => {
    if (winners.length === 0) return;
    const text = winners.map((w, i) => `${i + 1}. ${w}`).join('\n');
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => {}
    );
  };

  const togglePick = (name: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const selectAll = () => setPicked(new Set(teamCandidates.map((c) => c.name)));
  const clearPicks = () => setPicked(new Set());

  const addManual = () => {
    const names = parseNames(manualInput);
    if (names.length === 0) return;
    setManualNames((prev) => {
      const seen = new Set(prev.map((n) => n.toLocaleLowerCase('tr')));
      // Ekip çalışan/yönetici adlarıyla da çakışmayı önle.
      for (const c of teamCandidates) seen.add(c.name.toLocaleLowerCase('tr'));
      const merged = [...prev];
      for (const n of names) {
        const key = n.toLocaleLowerCase('tr');
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(n);
      }
      return merged;
    });
    setManualInput('');
  };

  const removeManual = (name: string) =>
    setManualNames((prev) => prev.filter((n) => n !== name));

  // Çark görseli
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 6;
  const wheelNames = remaining.length > 0 ? remaining : pool;
  const seg = wheelNames.length > 0 ? 360 / wheelNames.length : 360;
  const labelFontSize = wheelNames.length > 16 ? 9 : wheelNames.length > 10 ? 11 : 13;

  const canSpin = pool.length >= 1 && !done && remaining.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      {/* Üst bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1100px] mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigateHome();
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Otomatik <span className="text-teal-700">Vardiya</span>
          </a>
          <a
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigateHome();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden />
            Ana Sayfa
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-4 md:px-6 py-7 sm:py-10 space-y-6 sm:space-y-8">
        <header className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Kura Çekilişi
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Çarkı çevirin, nöbet, görev veya izin sırası için kişileri tarafsız biçimde seçin.
            {hasTeam
              ? ' Ekibinizdeki kişileri tek tıkla havuza ekleyebilir, dilerseniz elle yeni isim de girebilirsiniz.'
              : ' İsimleri virgül veya alt satırla ayırarak yazın; her ad ayrı bir adaya dönüşür.'}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
          {/* SOL: aday girişi */}
          <section className="space-y-5">
            {hasTeam ? (
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Users className="w-4 h-4 text-teal-700" aria-hidden />
                    {team?.name ? `${team.name} ekibi` : 'Ekip listesi'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={selectAll}
                      className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200/80 rounded-md transition-colors"
                    >
                      Tümünü Seç
                    </button>
                    <button
                      type="button"
                      onClick={clearPicks}
                      className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors"
                    >
                      Temizle
                    </button>
                  </div>
                </div>

                {teamCandidates.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Ekipte henüz havuza eklenebilecek aktif kişi yok. Aşağıdan elle isim ekleyebilirsiniz.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {teamCandidates.map((c) => {
                      const on = picked.has(c.name);
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => togglePick(c.name)}
                          aria-pressed={on}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                            on
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
                          }`}
                        >
                          {on && <Check className="w-3.5 h-3.5" aria-hidden />}
                          <span>{c.name}</span>
                          {c.isManager && (
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                on ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              yönetici
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Elle isim ekleme */}
                <div className="pt-1 space-y-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Elle isim ekle (virgülle birden fazla eklenebilir)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addManual();
                        }
                      }}
                      placeholder="Örn. Ahmet Yılmaz"
                      className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                    />
                    <button
                      type="button"
                      onClick={addManual}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden />
                      Ekle
                    </button>
                  </div>
                  {manualNames.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {manualNames.map((n) => (
                        <span
                          key={n}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border bg-sky-50 text-sky-900 border-sky-200"
                        >
                          {n}
                          <button
                            type="button"
                            onClick={() => removeManual(n)}
                            aria-label={`${n} kaldır`}
                            className="text-sky-500 hover:text-sky-800"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                <label htmlFor="kura-names" className="block text-sm font-semibold text-slate-900">
                  Katılımcılar
                </label>
                <textarea
                  id="kura-names"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={8}
                  placeholder={'Her satıra ya da virgülle bir isim:\nAhmet\nMehmet, Ayşe\nFatma'}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 resize-y leading-relaxed"
                />
                <p className="text-xs text-slate-500">
                  Ekibinizi tıklayarak seçmek ister misiniz?{' '}
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
                  >
                    Ekip Girişi
                  </button>{' '}
                  yapın.
                </p>
              </div>
            )}

            {/* Sayaç + aday özeti */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="kura-count" className="text-sm font-medium text-slate-700">
                  Kaç kişi seçilecek?
                </label>
                <input
                  id="kura-count"
                  type="number"
                  min={1}
                  max={Math.max(1, pool.length)}
                  value={countRaw}
                  onChange={(e) => setCountRaw(e.target.value)}
                  onBlur={() => setCountRaw(String(clampCount(countRaw, pool.length)))}
                  className="w-20 px-3 py-2 text-sm text-center font-mono font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>
              <div className="text-xs text-slate-500">
                Havuzda <span className="font-semibold text-slate-800">{pool.length}</span> aday var.
                {pool.length > 0 && (
                  <>
                    {' '}Seçilen:{' '}
                    <span className="font-semibold text-teal-800">
                      {winners.length}/{target}
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* SAĞ: çark + sonuçlar */}
          <section className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col items-center gap-5">
              <div className="relative" style={{ width: size, maxWidth: '100%' }}>
                {/* Tepedeki ibre */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 -top-1 z-10"
                  style={{
                    width: 0,
                    height: 0,
                    borderLeft: '12px solid transparent',
                    borderRight: '12px solid transparent',
                    borderTop: '20px solid #0f172a',
                  }}
                  aria-hidden
                />
                <svg
                  viewBox={`0 0 ${size} ${size}`}
                  width="100%"
                  role="img"
                  aria-label="Kura çarkı"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning ? 'transform 4s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
                  }}
                  onTransitionEnd={onSpinEnd}
                >
                  <circle cx={cx} cy={cy} r={r} fill="#e2e8f0" />
                  {wheelNames.length === 0 && (
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={14}
                      fill="#64748b"
                    >
                      Aday ekleyin
                    </text>
                  )}
                  {wheelNames.map((name, i) => {
                    const start = i * seg;
                    const end = start + seg;
                    const p0 = pointOnCircle(cx, cy, r, start);
                    const p1 = pointOnCircle(cx, cy, r, end);
                    const largeArc = seg > 180 ? 1 : 0;
                    const mid = start + seg / 2;
                    const lp = pointOnCircle(cx, cy, r * 0.62, mid);
                    const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
                    const label = name.length > 14 ? `${name.slice(0, 13)}…` : name;
                    const path =
                      wheelNames.length === 1
                        ? `M ${cx} ${cy} m ${-r} 0 a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0`
                        : `M ${cx} ${cy} L ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`;
                    return (
                      <g key={name}>
                        <path d={path} fill={color} stroke="#ffffff" strokeWidth={1.5} />
                        <text
                          x={lp.x}
                          y={lp.y}
                          transform={`rotate(${mid} ${lp.x} ${lp.y})`}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize={labelFontSize}
                          fontWeight={600}
                          fill="#ffffff"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx={cx} cy={cy} r={16} fill="#ffffff" stroke="#cbd5e1" strokeWidth={2} />
                </svg>
              </div>

              <button
                type="button"
                onClick={spin}
                disabled={!canSpin || spinning}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
              >
                <Shuffle className="w-4 h-4" aria-hidden />
                {spinning ? 'Çevriliyor…' : done ? 'Çekiliş tamamlandı' : 'Çarkı Çevir'}
              </button>
            </div>

            {/* Sonuçlar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">Seçilenler</h2>
                {winners.length > 0 && (
                  <span className="text-xs text-slate-500">{winners.length} kişi</span>
                )}
              </div>
              {winners.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Henüz seçim yapılmadı. Çarkı çevirerek başlayın.
                </p>
              ) : (
                <ol className="flex flex-wrap gap-2">
                  {winners.map((w, i) => (
                    <li
                      key={w}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200"
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 text-[11px] font-bold text-white bg-emerald-600 rounded-full">
                        {i + 1}
                      </span>
                      {w}
                    </li>
                  ))}
                </ol>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={reDraw}
                  disabled={spinning || winners.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden />
                  Tekrar Çek
                </button>
                <button
                  type="button"
                  onClick={copyResults}
                  disabled={winners.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden /> : <Copy className="w-3.5 h-3.5" aria-hidden />}
                  {copied ? 'Kopyalandı' : 'Sonuçları Kopyala'}
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  disabled={spinning}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden />
                  Sıfırla
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

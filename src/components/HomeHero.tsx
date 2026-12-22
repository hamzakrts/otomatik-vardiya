import React from 'react';
import { ArrowRight, CalendarCheck2, MoonStar, Printer, Scale, Zap } from 'lucide-react';

/**
 * Home page hero: what the site is, four points, a compact schedule preview, and one
 * small box that opens the Hızlı Liste form ("Listeyi Oluştur").
 */

const POINTS: { icon: React.ElementType; title: string; text: string }[] = [
  { icon: MoonStar, title: 'Gece sonrası izin', text: 'Nöbetten sonraki gün otomatik boş kalır.' },
  { icon: CalendarCheck2, title: 'Günaşırı denge', text: 'Art arda yük birikmez, sınırı siz belirlersiniz.' },
  { icon: Scale, title: 'Fazla mesai eşitliği', text: 'İzin ve rapor düşülür, fark kişiler arasında eşitlenir.' },
  { icon: Printer, title: 'Sade yazdırma', text: 'Yalnız Zorunlu · Çalışılan · Fazla Mesai sütunları.' },
];

export const HomeHero: React.FC<{ onStart: () => void }> = ({ onStart }) => (
  <section className="bg-white border-b border-slate-200" data-testid="home-hero">
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 sm:py-12 grid gap-8 lg:grid-cols-12 lg:gap-10 items-center">
      <div className="lg:col-span-6 space-y-5">
        <div className="text-xs font-semibold text-teal-800">Ücretsiz · Hesap gerekmez · Tarayıcınızda çalışır</div>
        <h1
          className="font-bold tracking-tight text-slate-900 leading-[1.12]"
          style={{ fontSize: 'clamp(1.8rem, 3.6vw, 3rem)', textWrap: 'balance' }}
        >
          Adil vardiya ve nöbet listesi, birkaç dakikada.
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-[56ch]">
          Kişileri ve dönemi yazın; Otomatik Vardiya kurallarınıza uyan listeyi kendisi doldurur. Beğenmediğiniz hücreyi değiştirin,
          yazdırın ya da ekibinize taşıyın.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Öne çıkanlar">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-2.5">
              <Icon className="w-4 h-4 mt-0.5 shrink-0 text-teal-700" aria-hidden />
              <span className="text-sm">
                <span className="font-semibold text-slate-900">{title}</span>
                <span className="block text-slate-600">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* The one quick-start box */}
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 flex flex-col sm:flex-row sm:items-center gap-3 max-w-xl" data-testid="quick-start">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-teal-700" aria-hidden /> Hemen Vardiya Listesi Oluştur
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">Üyelik yok. İsimleri ve dönemi girin, liste kurallarla dolsun.</p>
          </div>
          <button
            type="button"
            onClick={onStart}
            data-testid="quick-start-button"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            Listeyi Oluştur <ArrowRight className="w-4 h-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="lg:col-span-6">
        <SchedulePreview />
      </div>
    </div>
  </section>
);

/* ---------- compact schedule preview (plain SVG, no images) ---------- */

const NAMES = ['Ayşe', 'Mehmet', 'Selin', 'Caner', 'Merve'];
const DAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
// G = gündüz, N = gece, Nİ = gece sonrası izin, İ = yıllık izin, '' = boş
const ROWS: string[][] = [
  ['G', 'N', 'Nİ', 'G', '', 'G', 'N'],
  ['N', 'Nİ', 'G', '', 'G', 'N', 'Nİ'],
  ['', 'G', 'N', 'Nİ', 'G', '', 'G'],
  ['G', '', 'G', 'N', 'Nİ', 'İ', 'İ'],
  ['Nİ', 'G', '', 'G', 'N', 'Nİ', 'G'],
];
const OT = ['+8', '+8', '0', '0', '+8'];
const CELL: Record<string, { fill: string; text: string }> = {
  G: { fill: '#e0f2f1', text: '#115e59' },
  N: { fill: '#e0e7ff', text: '#3730a3' },
  'Nİ': { fill: '#f1f5f9', text: '#64748b' },
  'İ': { fill: '#fef3c7', text: '#78350f' },
  '': { fill: '#ffffff', text: '#94a3b8' },
};

const SchedulePreview: React.FC = () => {
  const nameW = 64;
  const cw = 38;
  const ch = 30;
  const head = 28;
  const otW = 56;
  const w = nameW + DAYS.length * cw + otW;
  const h = head + NAMES.length * ch;
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4" data-testid="home-preview">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto"
        role="img"
        aria-label="Örnek haftalık vardiya listesi: gündüz, gece, gece sonrası izin ve fazla mesai sütunu"
        style={{ fontFamily: 'IBM Plex Mono, ui-monospace, monospace' }}
      >
        {DAYS.map((d, i) => (
          <text key={d} x={nameW + i * cw + cw / 2} y={18} textAnchor="middle" fontSize={11} fill={i >= 5 ? '#b45309' : '#64748b'}>
            {d}
          </text>
        ))}
        <text x={nameW + DAYS.length * cw + otW / 2} y={18} textAnchor="middle" fontSize={10} fill="#64748b">
          F. Mesai
        </text>
        {NAMES.map((n, r) => (
          <g key={n} transform={`translate(0 ${head + r * ch})`}>
            <text x={2} y={ch / 2 + 4} fontSize={11} fill="#0f172a" style={{ fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif' }}>
              {n}
            </text>
            {ROWS[r].map((c, i) => (
              <g key={i}>
                <rect x={nameW + i * cw + 2} y={3} width={cw - 4} height={ch - 6} rx={5} fill={CELL[c].fill} stroke="#e2e8f0" strokeWidth={c ? 0 : 1} />
                <text x={nameW + i * cw + cw / 2} y={ch / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={CELL[c].text}>
                  {c}
                </text>
              </g>
            ))}
            <text
              x={nameW + DAYS.length * cw + otW / 2}
              y={ch / 2 + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              fill={OT[r] === '0' ? '#047857' : '#92400e'}
            >
              {OT[r]}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
        <span><b className="text-teal-800">G</b> gündüz</span>
        <span><b className="text-indigo-800">N</b> gece</span>
        <span><b className="text-slate-600">Nİ</b> gece sonrası izin</span>
        <span><b className="text-amber-800">İ</b> yıllık izin</span>
      </figcaption>
    </figure>
  );
};

import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'outline' | 'menu';
  label?: string;
  className?: string;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'outline',
  label = 'Uygulamayı İndir',
  className = '',
  onAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Already running as an installed standalone phone app — hide button
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    onAction?.();
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? `inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap ${className}`
      : variant === 'menu'
      ? `w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-teal-900 bg-teal-50/70 hover:bg-teal-100/80 rounded-lg transition-colors whitespace-nowrap ${className}`
      : `inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap ${className}`;

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Otomatik Vardiya ikonu"
                  className="w-11 h-11 rounded-xl border border-slate-200 shrink-0"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Telefonunuza Uygulama Olarak Ekleyin
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Adres çubuğu olmadan tam ekran ve direkt hesabınızla açılır.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-teal-800 shrink-0">1.</span>
                  <span>
                    Safari alt menüsündeki <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 text-teal-700" /> Paylaş</strong> simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-teal-800 shrink-0">2.</span>
                  <span>
                    Listeyi kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-teal-800 shrink-0">3.</span>
                  <span>
                    Sağ üstteki <strong>Ekle</strong> butonuna dokunun; uygulama ikonu ana ekranınıza eklenir.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-teal-800 shrink-0">1.</span>
                  <span>
                    Tarayıcınızın sağ üst köşesindeki <strong>⋮ Menü</strong> simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-teal-800 shrink-0">2.</span>
                  <span>
                    <strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğini seçin.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-teal-800 shrink-0">3.</span>
                  <span className="inline-flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    İkondan açtığınızda direkt kendi hesabınızla, tam ekran görünür.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </>
  );
};

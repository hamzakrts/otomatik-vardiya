import React, { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';

/** 'all' = reklam ve ölçüm çerezleri dahil · 'necessary' = yalnızca zorunlu çerezler */
export type ConsentChoice = 'all' | 'necessary';

const CONSENT_KEY = 'ov_consent_v1';
const OPEN_EVENT = 'ov:open-consent';
export const CONSENT_CHANGED_EVENT = 'ov:consent-changed';

export function getConsent(): ConsentChoice | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'all' || v === 'necessary' ? v : null;
  } catch {
    return null;
  }
}

/** Opens the banner again (footer "Çerez Tercihleri"). */
export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Visible cookie and advertising consent. Nothing that sets advertising cookies loads
 * before a choice is made; "Yalnızca Gerekli" keeps ads (if enabled) non-personalised.
 */
export const ConsentBanner: React.FC<{ onOpenPrivacy: () => void }> = ({ onOpenPrivacy }) => {
  const [open, setOpen] = useState(() => getConsent() === null);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  const choose = (c: ConsentChoice) => {
    try {
      localStorage.setItem(CONSENT_KEY, c);
    } catch {
      // storage disabled: the choice holds for this visit only
    }
    window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
    setOpen(false);
  };

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Çerez tercihleri"
      data-testid="consent-banner"
      className="fixed inset-x-0 bottom-0 z-[60] p-3 sm:p-4 pointer-events-none"
    >
      <div className="pointer-events-auto max-w-[900px] mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
        <div className="flex gap-3 min-w-0">
          <Cookie className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden />
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            Sitenin çalışması için zorunlu çerezleri kullanıyoruz. İzin verirseniz reklam ve ölçüm çerezleri de kullanılabilir; bu
            tercihi alt bilgideki “Çerez Tercihleri” bağlantısından istediğiniz zaman değiştirebilirsiniz. Ayrıntılar:{' '}
            <button type="button" onClick={onOpenPrivacy} className="font-semibold text-teal-800 underline underline-offset-2">
              Gizlilik Politikası
            </button>
            .
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => choose('necessary')}
            className="flex-1 md:flex-none px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            Yalnızca Gerekli
          </button>
          <button
            type="button"
            onClick={() => choose('all')}
            className="flex-1 md:flex-none px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
          >
            Tümünü Kabul Et
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { CONSENT_CHANGED_EVENT, getConsent } from './ConsentBanner';

/**
 * Ad placement for text and guide blocks only (never inside or next to the schedule
 * or its buttons). Renders nothing until VITE_ADSENSE_CLIENT (ca-pub-…) and
 * VITE_ADSENSE_SLOT are set at build time and the visitor has made a consent choice.
 */
const CLIENT = (import.meta.env.VITE_ADSENSE_CLIENT as string | undefined)?.trim() ?? '';
const SLOT = (import.meta.env.VITE_ADSENSE_SLOT as string | undefined)?.trim() ?? '';
const ENABLED = /^ca-pub-\d{10,20}$/.test(CLIENT) && /^\d{5,20}$/.test(SLOT);

type AdsQueue = Array<Record<string, unknown>> & { requestNonPersonalizedAds?: number };
declare global {
  interface Window {
    adsbygoogle?: AdsQueue;
  }
}

let scriptAdded = false;
function ensureScript(personalised: boolean) {
  window.adsbygoogle = window.adsbygoogle || ([] as unknown as AdsQueue);
  window.adsbygoogle.requestNonPersonalizedAds = personalised ? 0 : 1;
  if (scriptAdded) return;
  scriptAdded = true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(CLIENT)}`;
  document.head.appendChild(s);
}

export const AdSlot: React.FC<{ slotName: string }> = ({ slotName }) => {
  const [consent, setConsent] = useState(getConsent);
  const pushed = useRef(false);

  useEffect(() => {
    const update = () => setConsent(getConsent());
    window.addEventListener(CONSENT_CHANGED_EVENT, update);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, update);
  }, []);

  useEffect(() => {
    if (!ENABLED || !consent || pushed.current) return;
    ensureScript(consent === 'all');
    try {
      (window.adsbygoogle as AdsQueue).push({});
      pushed.current = true;
    } catch {
      // ad blocked or script failed: the page works without it
    }
  }, [consent]);

  if (!ENABLED || !consent) return null;
  return (
    <aside aria-label="Reklam" className="my-8 border-t border-slate-200 pt-3" data-ad-placement={slotName}>
      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Reklam</div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={CLIENT}
        data-ad-slot={SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
};

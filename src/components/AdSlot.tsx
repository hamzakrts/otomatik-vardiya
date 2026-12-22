import React from 'react';

/**
 * Reserved space for a future ad. No ad script, ad code or network request lives here:
 * the component only draws an empty, labelled box so the page keeps its layout once an
 * ad network is connected later.
 *
 * Off by default. It shows only when the build sets VITE_AD_SLOTS=on (for example in
 * the Cloudflare build variables); otherwise it renders nothing and takes no space.
 *
 * Allowed placements (nowhere else, never next to buttons, dialogs or action rows):
 *  - 'liste-alti'   below the generated list (Hızlı Liste output)
 *  - 'form-alti'    the gap below the form / rules, before the schedule
 *  - 'footer-ustu'  just above the footer
 *
 * The box has a fixed minimum height so it cannot shift the content around it (CLS).
 */
export type AdPlacement = 'liste-alti' | 'form-alti' | 'footer-ustu';

export const AD_SLOTS_ENABLED = String(import.meta.env.VITE_AD_SLOTS ?? '').trim().toLowerCase() === 'on';

/** Fixed height of the reserved box (a common 300×250 / responsive display size). */
export const AD_SLOT_MIN_HEIGHT = 250;

export const AdSlot: React.FC<{ placement: AdPlacement; className?: string }> = ({ placement, className }) => {
  if (!AD_SLOTS_ENABLED) return null;
  return (
    <aside
      aria-label="Reklam alanı"
      data-ad-placement={placement}
      className={`w-full max-w-[1200px] mx-auto my-8 px-3 sm:px-6 ${className ?? ''}`}
    >
      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Reklam</div>
      <div
        className="w-full rounded-lg border border-dashed border-slate-200 bg-slate-50/60"
        style={{ minHeight: AD_SLOT_MIN_HEIGHT }}
      />
    </aside>
  );
};

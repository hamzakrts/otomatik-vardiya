import React from 'react';

/**
 * Reserved space for a future ad. No ad script, ad code or network request lives here:
 * the component only keeps room on the page so the layout stays the same once an ad
 * network is connected later.
 *
 * Off by default: without VITE_AD_SLOTS=on (for example in the Cloudflare build
 * variables) it renders nothing and takes no space. With it, the slot stays invisible:
 * no frame, grey box or label, only reserved empty space.
 *
 * Allowed placements (nowhere else, never next to buttons, dialogs or action rows):
 *  - 'liste-alti'   below the generated list (Hızlı Liste output)
 *  - 'form-alti'    the gap below the form / rules, before the schedule
 *  - 'footer-ustu'  just above the footer
 *  - 'blog-arasi'   between rows of blog cards on the home page's "Bloglar" section
 *
 * The box has a fixed minimum height so it cannot shift the content around it (CLS).
 */
export type AdPlacement = 'liste-alti' | 'form-alti' | 'footer-ustu' | 'blog-arasi';

export const AD_SLOTS_ENABLED = String(import.meta.env.VITE_AD_SLOTS ?? '').trim().toLowerCase() === 'on';

/** Fixed height of the reserved box (a common 300×250 / responsive display size). */
export const AD_SLOT_MIN_HEIGHT = 250;

export const AdSlot: React.FC<{ placement: AdPlacement; className?: string }> = ({ placement, className }) => {
  if (!AD_SLOTS_ENABLED) return null;
  // Passive: no ad is connected, so nothing is drawn (no frame, grey box or label).
  // Only the space is kept, invisibly, so a later ad cannot shift the page.
  return (
    <div
      aria-hidden="true"
      data-ad-placement={placement}
      className={`w-full max-w-[1200px] mx-auto my-8 ${className ?? ''}`}
      style={{ minHeight: AD_SLOT_MIN_HEIGHT }}
    />
  );
};

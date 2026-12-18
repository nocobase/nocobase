import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import {
  BRAND_MARK_PATH,
  BRAND_MARK_TRANSLATE,
  BRAND_MARK_VIEW_BOX,
} from './brand-mark-geometry';

const PLACE =
  'pointer-events-none absolute top-0 right-4 w-48 select-none sm:right-8 sm:w-64';

/**
 * Decorative brand geometry, or an image of the application's own given by `src`; kept outside page content and hidden
 * from assistive technology. An image keeps its own colors, fits a square at a low opacity and is left out when it
 * does not load.
 */
export function BrandWatermark({
  className,
  src,
}: {
  readonly className?: string;
  /** The image's address as the browser loads it; left out, the NocoBase geometry. */
  readonly src?: string;
}): ReactElement | null {
  // The address that failed to load, so another address is tried afresh.
  const [failed, setFailed] = useState<string>();
  if (src !== undefined) {
    if (failed === src) return null;
    return (
      <img
        src={src}
        alt=''
        aria-hidden='true'
        draggable={false}
        data-watermark='image'
        onError={() => setFailed(src)}
        className={cn(
          PLACE,
          'h-48 object-contain object-right-top opacity-[0.08] sm:h-64',
          className,
        )}
      />
    );
  }
  return (
    <svg
      aria-hidden='true'
      focusable='false'
      viewBox={BRAND_MARK_VIEW_BOX}
      data-watermark='builtin'
      className={cn(PLACE, 'text-primary opacity-[0.045]', className)}
      fill='currentColor'
    >
      <g transform={BRAND_MARK_TRANSLATE}>
        <path d={BRAND_MARK_PATH} />
      </g>
    </svg>
  );
}

/** The NocoBase geometry the Default template's shell draws as its built-in watermark (`BrandWatermark`). */
import { cn } from 'cn';
import type { ReactElement } from 'react';

import {
  BRAND_MARK_PATH,
  BRAND_MARK_TRANSLATE,
  BRAND_MARK_VIEW_BOX,
} from '#components/brand-mark-geometry';

export function BrandMark({
  className,
}: {
  readonly className?: string;
}): ReactElement {
  return (
    <svg
      aria-hidden='true'
      focusable='false'
      viewBox={BRAND_MARK_VIEW_BOX}
      fill='currentColor'
      className={cn('shrink-0', className)}
    >
      <g transform={BRAND_MARK_TRANSLATE}>
        <path d={BRAND_MARK_PATH} />
      </g>
    </svg>
  );
}

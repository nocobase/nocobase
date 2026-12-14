import { useClientApplication } from '@nocobase/app-client';
import { configFormRegistryToken } from '@nocobase/app-client/config';
import { pageAccess } from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { SlidersHorizontal } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from './ui/button.js';

const CONFIG_PAGE = pageAccess('settings.config');

/**
 * Where System settings › Application configuration shows a section, for a caller who may open that page; `undefined`
 * when the application configuration plugin is not installed or the caller may not open it.
 */
export function useConfigSectionHref(section: string): string | undefined {
  const app = useClientApplication();
  const installed = app.services.has(configFormRegistryToken);
  const { can } = useCan(CONFIG_PAGE, { enabled: installed });
  return installed && can
    ? `/settings/config?section=${encodeURIComponent(section)}`
    : undefined;
}

/** A button into a section of Application configuration, or nothing for a caller who cannot open it. */
export function ConfigSectionLink({
  section,
  children,
  variant = 'outline',
}: {
  readonly section: string;
  readonly children: ReactNode;
  readonly variant?: 'default' | 'outline';
}): ReactElement | null {
  const href = useConfigSectionHref(section);
  if (!href) return null;
  return (
    <Button
      nativeButton={false}
      render={<Link to={href} />}
      variant={variant}
      data-config-section-link={section}
    >
      <SlidersHorizontal aria-hidden='true' className='size-4' />
      {children}
    </Button>
  );
}

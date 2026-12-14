import { useClientApplication } from '@nocobase/app-client';
import { configFormRegistryToken } from '@nocobase/app-client/config';
import { pageAccess } from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { SlidersHorizontal } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from './ui/button.js';

const CONFIG_PAGE = pageAccess('settings.config');

type RenderHref = (href: string | undefined) => ReactNode;

function PermittedHref({
  section,
  children,
}: {
  readonly section: string;
  readonly children: RenderHref;
}): ReactNode {
  const { can } = useCan(CONFIG_PAGE);
  return children(
    can ? `/settings/config?section=${encodeURIComponent(section)}` : undefined,
  );
}

/**
 * Renders `children` with where System settings › Application configuration shows a section, or `undefined` when the
 * application configuration plugin is not installed or the caller may not open that page. Without the plugin no
 * permission is asked for.
 */
export function ConfigSectionHref({
  section,
  children,
}: {
  readonly section: string;
  readonly children: RenderHref;
}): ReactNode {
  const app = useClientApplication();
  return app.services.has(configFormRegistryToken) ? (
    <PermittedHref section={section}>{children}</PermittedHref>
  ) : (
    children(undefined)
  );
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
}): ReactElement {
  return (
    <ConfigSectionHref section={section}>
      {(href) =>
        href ? (
          <Button
            nativeButton={false}
            render={<Link to={href} />}
            role='link'
            variant={variant}
            data-config-section-link={section}
          >
            <SlidersHorizontal aria-hidden='true' className='size-4' />
            {children}
          </Button>
        ) : null
      }
    </ConfigSectionHref>
  );
}

import { ClientApplicationContext } from '@nocobase/app-client';
import { configFormRegistryToken } from '@nocobase/app-client/config';
import { actionAccess, pageAccess } from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { SlidersHorizontal } from 'lucide-react';
import { useContext, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from './ui/button.js';

// What Application configuration requires: its page, and reading the settings item its list is behind.
const CONFIG_PAGE = pageAccess('settings.config');
const CONFIG_READ = actionAccess('config.application', 'read');
const CONFIG_MANAGE = actionAccess('config.application', 'manage');

/** Where a section of Application configuration is, and whether the caller may change it there. */
export interface ConfigSectionAccess {
  readonly href: string;
  readonly canManage: boolean;
}

type RenderAccess = (access: ConfigSectionAccess | undefined) => ReactNode;

function PermittedAccess({
  section,
  children,
}: {
  readonly section: string;
  readonly children: RenderAccess;
}): ReactNode {
  // Each check on its own: an array would pass when either one does.
  const page = useCan(CONFIG_PAGE);
  const read = useCan(CONFIG_READ);
  const manage = useCan(CONFIG_MANAGE);
  return children(
    page.can && read.can
      ? {
          href: `/settings/config?section=${encodeURIComponent(section)}`,
          canManage: manage.can,
        }
      : undefined,
  );
}

/**
 * Renders `children` with where System settings › Application configuration shows a section, or `undefined` when the
 * application configuration plugin is not installed, the caller may not open its page or read its settings, or no
 * application surrounds the component, as on a UI Library demo. Without the plugin no permission is asked for.
 */
export function ConfigSectionHref({
  section,
  children,
}: {
  readonly section: string;
  readonly children: RenderAccess;
}): ReactNode {
  const app = useContext(ClientApplicationContext);
  return app?.services.has(configFormRegistryToken) ? (
    <PermittedAccess section={section}>{children}</PermittedAccess>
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
      {(access) =>
        access ? (
          <Button
            nativeButton={false}
            render={<Link to={access.href} />}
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

import type { AppClientUserMenuItemProps } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { TerminalIcon } from 'lucide-react';
import { lazy, Suspense, type ReactElement } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { DropdownMenuItem } from '../components/ui/dropdown-menu.js';
import {
  openCliDialog,
  useCliDialogOpen,
  useCliInfo,
} from '../shell/cli-entry-store.js';

const LazyCliInstallDialog = lazy(() => import('./cli-install-dialog.js'));

/**
 * Signed-in account menu entry ("Use <App> in agent"). Uses Base UI `DropdownMenuItem` so it participates in the
 * account dropdown's roving keyboard navigation; clicking it opens the lazily loaded onboarding dialog mounted by
 * `CliUserMenuOverlay`.
 */
export function CliUserMenuItem({
  closeMenu,
}: AppClientUserMenuItemProps): ReactElement | null {
  const { info } = useCliInfo();
  const { t } = useTranslation(ACCESS_NAMESPACE);

  if (!info || !info.allowed || (!info.available && !info.canManage)) {
    return null;
  }

  return (
    <DropdownMenuItem
      data-testid='agents-use-in-agent-menu-item'
      className='cursor-pointer gap-2'
      onClick={() => {
        closeMenu();
        openCliDialog();
      }}
    >
      <TerminalIcon className='size-4 text-muted-foreground' />
      <span className='truncate'>
        {t('cli.menuLabel', { appName: info.displayName })}
      </span>
    </DropdownMenuItem>
  );
}

/** Mounted outside the account dropdown so the onboarding dialog stays open after the dropdown closes. */
export function CliUserMenuOverlay(): ReactElement | null {
  const open = useCliDialogOpen();
  const { session } = useAuthentication();
  if (!open || !session?.user?.id) return null;
  return (
    <Suspense fallback={null}>
      <LazyCliInstallDialog />
    </Suspense>
  );
}

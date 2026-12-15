import type { AppClientUserMenuItemProps } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { TerminalIcon } from 'lucide-react';
import { lazy, Suspense, type ReactElement } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import {
  openCliDialog,
  useCliDialogOpen,
  useCliInfo,
} from '../shell/cli-entry-store.js';

const LazyCliInstallDialog = lazy(() => import('./cli-install-dialog.js'));

/**
 * Signed-in account menu entry ("Use <App> in agent"). Stays tiny on the first screen; clicking it opens the lazily
 * loaded onboarding dialog mounted by `CliUserMenuOverlay`.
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
    <button
      type='button'
      role='menuitem'
      data-testid='agents-use-in-agent-menu-item'
      className='flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground'
      onClick={() => {
        closeMenu();
        openCliDialog();
      }}
    >
      <TerminalIcon className='size-4 text-muted-foreground' />
      <span className='truncate'>
        {t('cli.menuLabel', { appName: info.displayName })}
      </span>
    </button>
  );
}

/** Mounted outside the account dropdown so the onboarding dialog stays open after the dropdown closes. */
export function CliUserMenuOverlay(): ReactElement | null {
  const open = useCliDialogOpen();
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <LazyCliInstallDialog />
    </Suspense>
  );
}

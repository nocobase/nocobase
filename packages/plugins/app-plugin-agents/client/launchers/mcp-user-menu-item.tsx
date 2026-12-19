import type { AppClientUserMenuItemProps } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { PlugIcon } from 'lucide-react';
import { lazy, Suspense, type ReactElement } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { DropdownMenuItem } from '../components/ui/dropdown-menu.js';
import {
  offersMcp,
  setMcpDialogOpen,
  useMcpDialogOpen,
  useMcpInfo,
} from '../shell/mcp-entry-store.js';

const LazyMcpConnectDialog = lazy(async () => ({
  default: (await import('./mcp-connect-dialog.js')).McpConnectDialog,
}));

/** Account menu entry "Use in MCP client"; the dialog is mounted by `McpUserMenuOverlay`. */
export function McpUserMenuItem({
  closeMenu,
}: AppClientUserMenuItemProps): ReactElement | null {
  const { info } = useMcpInfo();
  const { t } = useTranslation(ACCESS_NAMESPACE);
  if (!offersMcp(info)) return null;
  return (
    <DropdownMenuItem
      data-testid='agents-use-in-mcp-menu-item'
      className='cursor-pointer gap-2'
      onClick={() => {
        closeMenu();
        setMcpDialogOpen(true);
      }}
    >
      <PlugIcon className='size-4 text-muted-foreground' />
      <span className='truncate'>{t('mcp.dialog.menuLabel')}</span>
    </DropdownMenuItem>
  );
}

/** Mounted outside the account dropdown so the dialog stays open after the dropdown closes. */
export function McpUserMenuOverlay(): ReactElement | null {
  const open = useMcpDialogOpen();
  const { info } = useMcpInfo();
  if (!open || !offersMcp(info)) return null;
  return (
    <Suspense fallback={null}>
      <LazyMcpConnectDialog
        info={info}
        open={open}
        onOpenChange={setMcpDialogOpen}
      />
    </Suspense>
  );
}

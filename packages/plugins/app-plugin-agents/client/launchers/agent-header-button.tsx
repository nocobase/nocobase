/**
 * The header's Agent button: opens and closes the panel (⌘J / Ctrl+J does the same, its tooltip says so). It has the
 * shape of the header's other buttons and shows itself pressed while the panel is open, or while a full-page
 * conversation is showing, where it goes to that page's message box instead of opening a second chat; on a shared
 * conversation's read-only snapshot, which has no message box, it is disabled and says why. Eager and small
 * on purpose — it never imports the panel; hovering or focusing it starts loading the panel's code and data.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useContext, type ComponentProps, type ReactElement } from 'react';
import { cn } from 'cn';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { modifierKeyLabel } from '../chat/panel-state.js';
import { CHAT_PANEL_ID, useChatPanel } from '../chat/provider.js';
import { Button } from '../components/ui/button.js';
import { Kbd } from '../components/ui/kbd.js';
import { useChatPanelPreload } from '../shell/panel-preload.js';
import { AgentsOptionsContext } from '../shell/options.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../components/ui/tooltip.js';

export type AgentHeaderButtonProps = Omit<
  ComponentProps<typeof Button>,
  'onClick' | 'children'
>;

/** Renders nothing where the viewer may not chat (`useChatPanel().available`). */
export function AgentHeaderButton({
  className,
  ...props
}: AgentHeaderButtonProps): ReactElement | null {
  const panel = useChatPanel();
  const preload = useChatPanelPreload();
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const { icon: Icon } = useContext(AgentsOptionsContext);
  if (!panel.available) return null;
  const onPage = panel.onChatPage === true;
  const readOnly = onPage && panel.chatPageReadOnly === true;
  const active = panel.open || onPage;
  const label = readOnly
    ? t('chat.pageReadOnly', {
        defaultValue: 'This shared conversation is read-only',
      })
    : onPage
      ? t('chat.focusPageComposer', { defaultValue: 'Go to the message box' })
      : panel.open
        ? t('chat.closeLauncher', { defaultValue: 'Close chat' })
        : t('chat.launcher', { defaultValue: 'Open chat' });
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            aria-label={label}
            aria-expanded={onPage ? undefined : panel.open}
            aria-controls={onPage ? undefined : CHAT_PANEL_ID}
            aria-keyshortcuts='Meta+J Control+J'
            data-testid='agent-header-button'
            data-active={active ? '' : undefined}
            // Disabled but focusable, so its tooltip still says why.
            aria-disabled={readOnly || undefined}
            className={cn(
              'size-10 rounded-xl border-border bg-background/60 text-foreground',
              active &&
                'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary dark:bg-primary/20',
              readOnly && 'cursor-not-allowed opacity-50',
              className,
            )}
            {...props}
            onPointerEnter={(event) => {
              if (!onPage) preload();
              props.onPointerEnter?.(event);
            }}
            onFocus={(event) => {
              if (!onPage) preload();
              props.onFocus?.(event);
            }}
            onClick={() => {
              if (!readOnly) panel.toggleChat();
            }}
          />
        }
      >
        <Icon />
      </TooltipTrigger>
      <TooltipContent side='bottom'>
        {label}
        {readOnly ? null : (
          <Kbd className='ml-1.5'>{`${modifierKeyLabel()} J`}</Kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

/** Message-local controls; the conversation owns editing and resend admission. */
import { copyText } from '@nocobase/app-client';

import { CopyIcon, RefreshCwIcon, SquarePenIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Button } from '../components/ui/button.js';
import { Textarea } from '../components/ui/textarea.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../components/ui/tooltip.js';
import { useChatTranslation } from './chat-i18n.js';

function ActionButton({
  label,
  disabled,
  onClick,
  children,
}: {
  readonly label: string;
  readonly disabled?: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon-xs'
            // An 0.875rem icon in the variant's target, in the time's grey beside it: quiet beside the message.
            className='text-muted-foreground/70 hover:bg-muted hover:text-foreground'
            disabled={disabled}
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function MessageActions({
  text,
  disabled,
  onEdit,
  onRefresh,
  children,
}: {
  readonly text: string;
  readonly disabled?: boolean;
  readonly onEdit?: () => void;
  readonly onRefresh?: () => void;
  /** After the built-in actions, such as what applications add (`messageActions`). */
  readonly children?: ReactNode;
}): ReactElement {
  const { t } = useChatTranslation();
  const [copyError, setCopyError] = useState(false);
  const copy = async () => {
    setCopyError(!(await copyText(text)));
  };
  return (
    <div
      className='flex flex-wrap items-center gap-0.5'
      data-chat-message-actions
    >
      <ActionButton
        label={t('chat.copyMessage')}
        disabled={!text.trim()}
        onClick={() => void copy()}
      >
        <CopyIcon aria-hidden='true' className='size-3.5' strokeWidth={1.75} />
      </ActionButton>
      {onEdit ? (
        <ActionButton
          label={t('chat.editMessage')}
          disabled={disabled}
          onClick={onEdit}
        >
          <SquarePenIcon
            aria-hidden='true'
            className='size-3.5'
            strokeWidth={1.75}
          />
        </ActionButton>
      ) : null}
      {onRefresh ? (
        <ActionButton
          label={t('chat.refreshReply')}
          disabled={disabled}
          onClick={onRefresh}
        >
          <RefreshCwIcon
            aria-hidden='true'
            className='size-3.5'
            strokeWidth={1.75}
          />
        </ActionButton>
      ) : null}
      {children ?? null}
      {copyError ? (
        <span role='status' className='text-xs text-destructive'>
          {t('chat.copyFailed')}
        </span>
      ) : null}
    </div>
  );
}

export function MessageEditor({
  text,
  disabled,
  hasFiles,
  onChange,
  onCancel,
  onSend,
}: {
  readonly text: string;
  readonly disabled: boolean;
  readonly hasFiles: boolean;
  readonly onChange: (text: string) => void;
  readonly onCancel: () => void;
  readonly onSend: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <div className='flex min-w-0 flex-col gap-2.5' data-chat-message-editor>
      <Textarea
        className='min-h-20 resize-none bg-background px-3.5 py-3 leading-relaxed shadow-none focus-visible:ring-2 focus-visible:ring-ring/20 dark:bg-background'
        aria-label={t('chat.editMessage')}
        value={text}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
      />
      <div className='flex justify-end gap-2'>
        <Button
          variant='ghost'
          size='sm'
          disabled={disabled}
          onClick={onCancel}
        >
          {t('chat.cancel')}
        </Button>
        <Button
          size='sm'
          disabled={
            disabled ||
            (!text.trim() && !hasFiles) ||
            Array.from(text).length > 50_000
          }
          onClick={onSend}
        >
          {t('chat.composer.send')}
        </Button>
      </div>
    </div>
  );
}

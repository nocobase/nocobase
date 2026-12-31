import { Download, Paperclip, X } from 'lucide-react';
import type { ReactElement } from 'react';

import { formatBytes } from '../lib/mail-composer-state.js';
import { Button } from './ui/button.js';

/**
 * One attachment in a wrapping `<ul>`, drawn the same while composing and reading: with `onRemove` a chip with a remove
 * button, with `onDownload` a button that downloads the file, and otherwise the file's name and size alone.
 */
export function MailAttachmentItem({
  fileName,
  size,
  disabled,
  downloadLabel,
  removeLabel,
  onDownload,
  onRemove,
}: {
  readonly fileName: string;
  readonly size: number;
  readonly disabled?: boolean;
  readonly downloadLabel?: string;
  readonly removeLabel?: string;
  readonly onDownload?: () => void;
  readonly onRemove?: () => void;
}): ReactElement {
  const Icon = onDownload ? Download : Paperclip;
  const content = (
    <>
      <Icon
        aria-hidden='true'
        className='size-3.5 shrink-0 text-muted-foreground'
      />
      <span className='min-w-0 truncate'>{fileName}</span>
      <span className='shrink-0 text-xs font-normal text-muted-foreground tabular-nums'>
        {formatBytes(size)}
      </span>
    </>
  );
  return (
    <li className='flex max-w-full min-w-0'>
      {onDownload ? (
        <Button
          aria-label={downloadLabel}
          className='max-w-full min-w-0 shrink rounded-md font-normal'
          disabled={disabled}
          onClick={onDownload}
          type='button'
          variant='outline'
        >
          {content}
        </Button>
      ) : (
        <span className='inline-flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded-md border bg-background pr-1 pl-2.5 text-sm dark:border-input dark:bg-input/30'>
          {content}
          {onRemove ? (
            <Button
              aria-label={removeLabel}
              className='text-muted-foreground'
              disabled={disabled}
              onClick={onRemove}
              size='icon-xs'
              type='button'
              variant='ghost'
            >
              <X aria-hidden='true' />
            </Button>
          ) : null}
        </span>
      )}
    </li>
  );
}

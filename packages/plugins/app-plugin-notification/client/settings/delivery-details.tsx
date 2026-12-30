import { copyText, useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import { CopyIcon, XIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from '../components/ui/button.js';
import { useNotificationText } from '../text.js';
import type { NotificationDeliveryLogEntry } from './api.js';

/** The sender's record of a delivery or a send. */
export type SourceFields = Pick<
  NotificationDeliveryLogEntry,
  'sourceLabel' | 'sourcePath' | 'sourceType' | 'sourceReferenceId'
>;

/** The type and ID of a source record, such as `purchaseOrder: order-5`. */
function sourceId(entry: SourceFields): string {
  return [entry.sourceType, entry.sourceReferenceId].filter(Boolean).join(': ');
}

/**
 * The source record's name, or its type and ID when the sender named none, linked to its page when the sender gave
 * one.
 */
export function SourceLabel({
  entry,
  className,
}: {
  readonly entry: SourceFields;
  readonly className?: string;
}): ReactElement {
  const title = sourceId(entry);
  const text = entry.sourceLabel ?? title;
  return entry.sourcePath ? (
    <Link
      to={entry.sourcePath}
      title={title}
      className={cn(
        'break-all text-primary underline-offset-4 hover:underline',
        className,
      )}
      onClick={(event) => event.stopPropagation()}
    >
      {text}
    </Link>
  ) : (
    <span title={title} className={cn('break-all', className)}>
      {text}
    </span>
  );
}

export function CopyValue({ value }: { readonly value: string }): ReactElement {
  const { t } = useNotificationText();
  const toaster = useToaster();
  return (
    <span className='flex min-w-0 items-center gap-1'>
      <code className='min-w-0 text-xs break-all'>{value}</code>
      <Button
        variant='ghost'
        size='icon-xs'
        aria-label={t('deliveries.copy', { value })}
        onClick={() => {
          void copyText(value).then((copied) =>
            toaster.show(
              copied
                ? { type: 'success', title: t('deliveries.copied') }
                : { type: 'error', title: t('channels.manualCopy') },
            ),
          );
        }}
      >
        <CopyIcon />
      </Button>
    </span>
  );
}

export function DetailRow({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='contents'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='min-w-0'>{children}</dd>
    </div>
  );
}

/** Where a delivery or a send came from: the record's name with its type and ID, linked when it has a page. */
export function SourceRow({
  entry,
}: {
  readonly entry: SourceFields;
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <DetailRow label={t('deliveries.source')}>
      {entry.sourceLabel ? (
        <SourceLabel entry={entry} className='block' />
      ) : null}
      {entry.sourcePath && !entry.sourceLabel ? (
        // Without a name, the type and ID themselves link to the record.
        <SourceLabel entry={entry} className='font-mono text-xs' />
      ) : (
        <code
          className={cn(
            'text-xs break-all',
            entry.sourceLabel && 'text-muted-foreground',
          )}
        >
          {sourceId(entry)}
        </code>
      )}
    </DetailRow>
  );
}

/** The close button in the corner of a log drawer. */
export function CloseDrawer({
  onClose,
}: {
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <Button
      variant='ghost'
      size='icon-sm'
      className='absolute top-3 right-3'
      aria-label={t('common.close')}
      onClick={onClose}
    >
      <XIcon />
    </Button>
  );
}

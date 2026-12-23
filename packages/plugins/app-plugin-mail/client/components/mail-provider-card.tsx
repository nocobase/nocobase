import { PlugZap } from 'lucide-react';
import type { ReactElement } from 'react';

import { useTranslation } from '@nocobase/i18n/client';

import { mailProviderKnownName } from '../lib/mail-provider-label.js';
import type { MailProviderView } from '../mail-client.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { StatusBadge } from './status-badge.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import { Card } from './ui/card.js';

export interface MailProviderCardProps {
  readonly provider: MailProviderView;
  readonly connectedAccounts: number;
  readonly connectLabel: string;
  readonly connectedLabel: string;
  readonly capabilityLabel: (capability: string) => string;
  readonly connecting?: boolean;
  readonly onConnect: (provider: MailProviderView) => void;
}

export function MailProviderCard({
  provider,
  connectedAccounts,
  connectLabel,
  connectedLabel,
  capabilityLabel,
  connecting = false,
  onConnect,
}: MailProviderCardProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const knownName = mailProviderKnownName(provider, t);
  const capabilities = Object.entries(provider.capabilities)
    .filter(([, enabled]) => enabled)
    .map(([name]) => name);

  return (
    <Card className='flex h-full flex-col p-5'>
      <div className='flex items-start justify-between gap-4'>
        <div className='flex min-w-0 items-center gap-3'>
          <span className='grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary'>
            <PlugZap aria-hidden='true' className='size-5' />
          </span>
          <div className='min-w-0'>
            <h3 className='truncate font-semibold'>
              {knownName ?? provider.label}
            </h3>
            <p className='truncate text-xs text-muted-foreground'>
              {knownName ? provider.label : provider.name}
            </p>
          </div>
        </div>
        {connectedAccounts > 0 ? (
          <StatusBadge tone='info'>{connectedLabel}</StatusBadge>
        ) : null}
      </div>
      <div className='mt-4 flex flex-wrap gap-1.5'>
        {capabilities.map((capability) => (
          <Badge key={capability} variant='secondary'>
            {capabilityLabel(capability)}
          </Badge>
        ))}
      </div>
      <Button
        className='mt-5'
        disabled={connecting}
        onClick={() => onConnect(provider)}
        variant='outline'
      >
        {connectLabel}
      </Button>
    </Card>
  );
}

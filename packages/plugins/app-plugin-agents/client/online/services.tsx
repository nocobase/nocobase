/**
 * `ModelServicesPage`: the Models page, read-only. The configuration defines model services (`agents.modelServices` in
 * config.yml, `docs/agents-config.md`); one an earlier version stored is still listed, marked so, until it is exported
 * there. A table of the services the application calls models of (chat, a knowledge base's embeddings, reranking),
 * one row per service with its name, base URL host, provider type with how many chat, embedding and rerank models it
 * offers, where it is defined and its status. Clicking a row opens it (`service-editor.tsx`): who manages services
 * tests it there and copies it as configuration.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { BrainCircuitIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  ModelProviderOption,
  ModelServiceView,
} from '../../shared/models.js';
import { useModelProviders } from './use-model-providers.js';
import { agentsKeys } from '../api/keys.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../components/ag-states.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { Badge } from '../components/ui/badge.js';
import { AgTag } from '../components/ag-tag.js';
import { Button } from '../components/ui/button.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { useText } from '../hooks/use-vocabulary.js';
import {
  hostOf,
  kindCounts,
  serviceStatus,
  sortServices,
  type ServiceStatus,
} from './model.js';
import { ServiceDialog } from './service-editor.js';

const STATUS_BADGE: Record<
  ServiceStatus,
  'secondary' | 'outline' | 'destructive'
> = {
  on: 'secondary',
  off: 'outline',
  noKey: 'destructive',
  noModels: 'destructive',
};

export function ModelServicesPage(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canManage = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  }).can;
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const providers = useModelProviders();
  // The dialog's service, kept while it closes so its content does not change as it fades out.
  const [editor, setEditor] = useState<{
    readonly open: boolean;
    readonly name: string | null;
  }>({ open: false, name: null });
  const openEditor = (name: string) => setEditor({ open: true, name });

  let content: ReactElement;
  if (services.isError && !services.data)
    content = (
      <AgLoadError
        title={t('services.loadFailed')}
        error={services.error}
        onRetry={() => void services.refetch()}
      />
    );
  else if (!services.data) content = <AgListSkeleton rows={2} />;
  else if (services.data.length === 0)
    content = (
      <AgEmpty
        icon={<BrainCircuitIcon />}
        title={t('services.empty.title')}
        description={t('services.readOnly.empty')}
      />
    );
  else
    content = (
      <div className='rounded-lg border'>
        <Table aria-label={t('services.list')}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('services.columns.name')}</TableHead>
              <TableHead className='w-48'>
                {t('services.columns.provider')}
              </TableHead>
              <TableHead className='w-40'>
                {t('agents.config.source')}
              </TableHead>
              <TableHead className='w-32'>
                {t('services.columns.status')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortServices(services.data, providers).map((service) => (
              <ServiceRow
                key={service.name}
                service={service}
                providers={providers}
                onEdit={() => openEditor(service.name)}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t('models.title')}
        description={t('models.description')}
      />
      <p
        role='note'
        className='text-sm text-muted-foreground'
        data-testid='services-read-only'
      >
        {t('services.readOnly.page')}
      </p>
      {content}
      {services.data ? (
        <ServiceDialog
          open={editor.open}
          service={
            services.data.find((service) => service.name === editor.name) ??
            null
          }
          canTest={canManage}
          onOpenChange={(open) =>
            setEditor((current) => ({ ...current, open }))
          }
        />
      ) : null}
    </PageContainer>
  );
}

/** One service: its name, host, provider, where it is defined and status; clicking it opens it. */
function ServiceRow({
  service,
  providers,
  onEdit,
}: {
  readonly service: ModelServiceView;
  readonly providers: readonly ModelProviderOption[];
  readonly onEdit: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const status = serviceStatus(service, providers);
  const host = hostOf(service, providers);
  const title = text(service.titleText, service.title);
  return (
    <TableRow
      aria-label={title}
      className='cursor-pointer'
      onClick={onEdit}
      data-testid={`service-${service.name}`}
    >
      <TableCell>
        <div className='min-w-0'>
          <Button
            variant='link'
            className='h-auto max-w-full justify-start px-0 text-left whitespace-normal text-foreground'
            aria-label={t('services.readOnly.view', { title })}
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
            }}
          >
            {title}
          </Button>
          <div className='truncate font-mono text-xs text-muted-foreground'>
            {host ?? t('services.service.defaultHost')}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div>{providerTitle(service, providers)}</div>
        <div className='text-xs text-muted-foreground'>
          {kindCounts(service.models)
            .map(({ kind, count }) =>
              t(`services.models.counts.${kind}`, { count }),
            )
            .join(' · ')}
        </div>
      </TableCell>
      <TableCell>
        <AgTag tone={service.source === 'config' ? 'blue' : 'slate'}>
          {service.source === 'config'
            ? t('agents.config.fromConfig')
            : t('agents.config.fromDatabase')}
        </AgTag>
      </TableCell>
      <TableCell>
        <Badge variant={STATUS_BADGE[status]}>
          {t(`services.status.${status}`)}
        </Badge>
      </TableCell>
    </TableRow>
  );
}

const providerTitle = (
  service: ModelServiceView,
  providers: readonly ModelProviderOption[],
): string =>
  providers.find((provider) => provider.name === service.provider)?.title ??
  service.provider;

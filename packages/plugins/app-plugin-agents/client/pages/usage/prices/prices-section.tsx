/**
 * The model prices, in the Usage page's Prices tab. Model services: each service's models, chat, embedding and
 * reranking alike, priced by (service, model); a service that is turned off or deleted is listed apart, after the
 * others, so the usage it served can still be priced. Coding Agents: each coding tool, priced by (tool, model), with its
 * subscription switch (`tool-panel.tsx`). Shown to who reads `agents.prices`, changed in the price dialog by who
 * manages it.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRightIcon, ServerIcon, TerminalIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  OnlinePricedModel,
  PricesAnswer,
} from '../../../../shared/reports.js';
import { Badge } from '../../../components/ui/badge.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../components/ui/collapsible.js';
import { Item, ItemGroup } from '../../../components/ui/item.js';
import { Separator } from '../../../components/ui/separator.js';
import { useNotify } from '../../../hooks/use-notify.js';
import {
  AGENT_TOOLS,
  assertUnchanged,
  exactPrice,
  onlineKey,
  pricedByOutput,
  pricedServices,
  withoutPrice,
  withPrice,
  type PricedService,
} from './model.js';
import { PriceRow, PriceTable } from './price-cells.js';
import { PriceDialog } from './price-dialog.js';
import { ToolPanel } from './tool-panel.js';
import {
  usePriceFailure,
  useSavePrices,
  type PriceSaver,
} from './use-save-prices.js';

export function PricesSection({
  prices,
  canEdit,
}: {
  readonly prices: PricesAnswer;
  readonly canEdit: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const saver = useSavePrices();
  const services = pricedServices(prices.online);
  const active = services.filter((service) => service.status === 'enabled');
  const inactive = services.filter((service) => service.status !== 'enabled');
  return (
    <div className='flex flex-col gap-6'>
      <section
        className='flex flex-col gap-3'
        aria-labelledby='ag-prices-online'
      >
        <div>
          <h3 id='ag-prices-online' className='text-sm font-medium'>
            {t('prices.section.online')}
          </h3>
          <p className='text-sm text-muted-foreground'>
            {t('prices.section.onlineHint')}
          </p>
        </div>
        {services.length === 0 ? (
          <p className='rounded-lg border border-dashed p-4 text-sm text-muted-foreground'>
            {t('prices.section.noOnline')}
          </p>
        ) : (
          <ItemGroup className='gap-2' aria-label={t('prices.section.online')}>
            {active.map((service) => (
              <ServicePrices
                key={service.name}
                service={service}
                prices={prices}
                canEdit={canEdit}
                saver={saver}
                open
              />
            ))}
            {inactive.length > 0 ? (
              <p className='pt-2 text-xs font-medium text-muted-foreground'>
                {t('prices.section.inactive')}
              </p>
            ) : null}
            {inactive.map((service) => (
              <ServicePrices
                key={service.name}
                service={service}
                prices={prices}
                canEdit={canEdit}
                saver={saver}
                open={false}
              />
            ))}
          </ItemGroup>
        )}
      </section>
      <Separator />
      <section
        className='flex flex-col gap-3'
        aria-labelledby='ag-prices-runner'
      >
        <h3 id='ag-prices-runner' className='text-sm font-medium'>
          {t('prices.section.runner')}
        </h3>
        <ItemGroup className='gap-2' aria-label={t('prices.section.runner')}>
          {AGENT_TOOLS.map((tool) => (
            <Item key={tool} variant='outline' role='listitem' className='p-0'>
              <Collapsible className='w-full min-w-0'>
                <CollapsibleTrigger className='group/tool flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50'>
                  <TerminalIcon className='size-4 text-muted-foreground' />
                  <span className='flex-1'>{t(`tools.${tool}`)}</span>
                  {prices.subscriptions.includes(tool) ? (
                    <Badge variant='secondary'>
                      {t('prices.tool.subscriptionTag')}
                    </Badge>
                  ) : null}
                  <ChevronRightIcon className='size-4 text-muted-foreground transition-transform group-data-[panel-open]/tool:rotate-90' />
                </CollapsibleTrigger>
                <CollapsibleContent className='border-t px-3 py-4'>
                  <ToolPanel
                    tool={tool}
                    prices={prices}
                    canEdit={canEdit}
                    saver={saver}
                  />
                </CollapsibleContent>
              </Collapsible>
            </Item>
          ))}
        </ItemGroup>
      </section>
    </div>
  );
}

/** One model service's models, priced at that service, folded into a card. */
function ServicePrices({
  service,
  prices,
  canEdit,
  saver,
  open,
}: {
  readonly service: PricedService;
  readonly prices: PricesAnswer;
  readonly canEdit: boolean;
  readonly saver: PriceSaver;
  readonly open: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const notify = useNotify();
  const failed = usePriceFailure();
  const [editing, setEditing] = useState<OnlinePricedModel | null>(null);
  const title = service.title ?? service.name;
  const priced = service.models.filter((item) =>
    exactPrice(prices.items, onlineKey(service.name, item.model)),
  ).length;
  const editingPrice = editing
    ? exactPrice(prices.items, onlineKey(service.name, editing.model))
    : null;
  return (
    <Item variant='outline' role='listitem' className='p-0'>
      <Collapsible className='w-full min-w-0' defaultOpen={open}>
        <CollapsibleTrigger className='group/service flex w-full flex-wrap items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50'>
          <ServerIcon className='size-4 text-muted-foreground' />
          <span className='min-w-0 flex-1 truncate'>{title}</span>
          {service.status !== 'enabled' ? (
            <Badge
              variant={service.status === 'deleted' ? 'destructive' : 'outline'}
            >
              {t(`prices.service.${service.status}`)}
            </Badge>
          ) : null}
          <span className='text-xs font-normal text-muted-foreground tabular-nums'>
            {t('prices.service.priced', {
              priced,
              total: service.models.length,
            })}
          </span>
          <ChevronRightIcon className='size-4 text-muted-foreground transition-transform group-data-[panel-open]/service:rotate-90' />
        </CollapsibleTrigger>
        <CollapsibleContent className='border-t p-3'>
          {service.models.length === 0 ? (
            <p className='text-sm text-muted-foreground'>
              {t('prices.section.noModels')}
            </p>
          ) : (
            <PriceTable label={title} model={t('prices.price.model')}>
              {service.models.map((item) => {
                const price = exactPrice(
                  prices.items,
                  onlineKey(service.name, item.model),
                );
                return (
                  <PriceRow
                    key={item.model}
                    label={`${title} · ${item.model}`}
                    model={
                      <div className='flex min-w-0 flex-col gap-1'>
                        <span className='font-mono break-all'>
                          {item.model}
                        </span>
                        <span className='flex flex-wrap items-center gap-1'>
                          <Badge variant='secondary'>
                            {t(`prices.kinds.${item.kind}`)}
                          </Badge>
                          {price?.note ? (
                            <span className='text-xs text-muted-foreground'>
                              {price.note}
                            </span>
                          ) : null}
                        </span>
                      </div>
                    }
                    price={price}
                    exact
                    full={pricedByOutput(item.kind)}
                    canEdit={canEdit}
                    onEdit={() => setEditing(item)}
                  />
                );
              })}
            </PriceTable>
          )}
        </CollapsibleContent>
      </Collapsible>
      {canEdit ? (
        <PriceDialog
          open={editing !== null}
          onOpenChange={(next) => {
            if (!next) setEditing(null);
          }}
          model={editing ? `${title} · ${editing.model}` : ''}
          source={title}
          kind={editing?.kind ?? 'chat'}
          price={editingPrice}
          onSave={(values, _model, base) => {
            const model = editing!.model;
            const key = onlineKey(service.name, model);
            return saver
              .save((latest) => {
                assertUnchanged(latest, key, base);
                return withPrice(latest, key, values);
              })
              .then(
                () => notify.success(t('prices.price.saved', { model })),
                (error: unknown) => {
                  failed(error);
                  throw error;
                },
              );
          }}
          onRemove={
            editingPrice
              ? (base) => {
                  const model = editing!.model;
                  const key = onlineKey(service.name, model);
                  return saver
                    .save((latest) => {
                      assertUnchanged(latest, key, base);
                      return withoutPrice(latest, key);
                    })
                    .then(
                      () =>
                        notify.success(t('prices.price.removed', { model })),
                      (error: unknown) => {
                        failed(error);
                        throw error;
                      },
                    );
                }
              : undefined
          }
        />
      ) : null}
    </Item>
  );
}

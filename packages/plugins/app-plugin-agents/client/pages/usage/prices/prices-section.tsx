/**
 * The Prices tab: per million tokens, only used to estimate costs. Model services: each enabled service's models and
 * every model priced before, unpriced first, with input, cache read and output prices, the tokens of the last 30 days
 * and whether it is priced. Agents on machines: the connected coding tools, each by tokens or paid by subscription, and
 * opened, the prices of the models its runs reported and its price rules. Edits wait in a bar at the bottom, which
 * saves them all (re-estimating every past cost) or undoes them.
 */
import { useUnsavedChanges } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { ChevronRightIcon, CloudIcon, TerminalIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { PricesAnswer } from '../../../../shared/reports.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgLoadError } from '../../../components/ag-states.js';
import { Button } from '../../../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../components/ui/collapsible.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { cn } from 'cn';
import { defaultRange, formatTokens, totalTokens } from '../model.js';
import { AmountCells, StatusBadge } from './amount-cells.js';
import {
  EMPTY_DRAFT,
  blank,
  changeCount,
  draftAmounts,
  draftInput,
  draftSubscriptions,
  draftValid,
  savedCurrency,
  setAmounts,
  setCurrency,
  setSubscription,
  toolModelPriced,
  type PriceDraft,
} from './price-draft.js';
import { connectedTools, onlineRows, useInstalledTools } from './price-rows.js';
import { ToolDetail } from './tool-detail.js';
import { useSavePrices } from './use-save-prices.js';

const CURRENCIES = ['USD', 'CNY', 'EUR', 'JPY', 'GBP', 'HKD'];

export function PricesSection({
  prices,
  canEdit,
}: {
  readonly prices: PricesAnswer;
  readonly canEdit: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useAgentsApi();
  const notify = useNotify();
  const save = useSavePrices();
  const [draft, setDraft] = useState<PriceDraft>(EMPTY_DRAFT);
  const models = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
  });
  const installed = useInstalledTools();
  const recent = defaultRange();
  const byModel = useQuery({
    queryKey: agentsKeys.usage({
      ...recent,
      groupBy: 'model',
      include: ['conversations'],
    }),
    queryFn: () =>
      api.usage({ ...recent, groupBy: 'model', include: ['conversations'] }),
  });
  const byTool = useQuery({
    queryKey: agentsKeys.usage({ ...recent, groupBy: 'tool' }),
    queryFn: () => api.usage({ ...recent, groupBy: 'tool' }),
  });
  const services = models.data?.services ?? [];
  const count = changeCount(draft, prices);
  useUnsavedChanges(count > 0);
  const currency = draft.currency ?? savedCurrency(prices);
  const currencies = [
    ...new Set([
      ...CURRENCIES,
      ...prices.items.map((item) => item.currency),
      currency,
    ]),
  ];
  const currencyName = (code: string) => {
    try {
      return `${new Intl.DisplayNames(locale, { type: 'currency' }).of(code) ?? code} (${code})`;
    } catch {
      return code;
    }
  };
  const tokensOf = (model: string): number => {
    const row = byModel.data?.rows.find((item) => item.key === model);
    return row ? totalTokens(row) : 0;
  };
  const rows = onlineRows(services, prices)
    .map((row) => ({
      ...row,
      priced: !blank(draftAmounts(EMPTY_DRAFT, prices, row.key)),
    }))
    .sort((a, b) => Number(a.priced) - Number(b.priced));
  const tools = connectedTools(prices, installed);
  const subscriptions = draftSubscriptions(draft, prices);
  const input = draftInput(draft, prices);

  return (
    <div className='flex flex-col gap-4' data-testid='usage-prices-section'>
      <div className='flex flex-wrap items-center gap-3'>
        <p className='min-w-60 flex-1 text-sm text-muted-foreground'>
          {t('usagePage.prices.help')}
        </p>
        <div className='flex items-center gap-2'>
          <label className='text-sm' htmlFor='ag-prices-currency'>
            {t('usagePage.prices.currency')}
          </label>
          <Select
            items={currencies.map((code) => ({
              value: code,
              label: currencyName(code),
            }))}
            value={currency}
            disabled={!canEdit}
            onValueChange={(next: string | null) => {
              if (next) setDraft(setCurrency(draft, prices, next));
            }}
          >
            <SelectTrigger id='ag-prices-currency' className='w-44'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currencies.map((code) => (
                <SelectItem key={code} value={code}>
                  {currencyName(code)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {models.isError ? (
        <AgLoadError
          title={t('prices.loadFailed')}
          error={models.error}
          onRetry={() => void models.refetch()}
        />
      ) : null}

      <section
        className='overflow-hidden rounded-xl border bg-card'
        aria-labelledby='ag-prices-services'
      >
        <div className='flex items-center gap-2 border-b px-3 py-2.5'>
          <CloudIcon className='size-4' aria-hidden='true' />
          <h3 id='ag-prices-services' className='font-medium'>
            {t('usagePage.prices.services')}
          </h3>
          <span className='text-xs text-muted-foreground'>
            {t('usagePage.prices.servicesHint')}
          </span>
        </div>
        {rows.length === 0 ? (
          <p className='px-3 py-6 text-center text-sm text-muted-foreground'>
            {t('usagePage.prices.noServices')}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='px-3'>
                  {t('usagePage.prices.columns.model')}
                </TableHead>
                <TableHead>{t('usagePage.prices.columns.input')}</TableHead>
                <TableHead className='hidden sm:table-cell'>
                  {t('usagePage.prices.columns.cacheRead')}
                </TableHead>
                <TableHead>{t('usagePage.prices.columns.output')}</TableHead>
                <TableHead className='hidden md:table-cell'>
                  {t('usagePage.prices.columns.recent')}
                </TableHead>
                <TableHead className='hidden sm:table-cell'>
                  {t('usagePage.prices.columns.status')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const amounts = draftAmounts(draft, prices, row.key);
                const priced = !blank(amounts);
                return (
                  <TableRow
                    key={`${row.key.modelService}/${row.key.model}`}
                    data-testid={`price-row-${row.key.modelService}-${row.key.model}`}
                    aria-label={row.key.model}
                  >
                    <TableCell className='max-w-44 px-3 py-2'>
                      <div className='truncate font-mono text-sm'>
                        {row.key.model}
                      </div>
                      <div className='truncate text-xs text-muted-foreground'>
                        {row.serviceTitle}
                      </div>
                    </TableCell>
                    <AmountCells
                      amounts={amounts}
                      model={row.key.model}
                      canEdit={canEdit}
                      warn={!priced}
                      onChange={(next) =>
                        setDraft(setAmounts(draft, prices, row.key, next))
                      }
                    />
                    <TableCell className='hidden text-sm text-muted-foreground md:table-cell'>
                      {t('usagePage.prices.tokens', {
                        value: formatTokens(tokensOf(row.key.model), locale),
                      })}
                    </TableCell>
                    <TableCell className='hidden sm:table-cell'>
                      <StatusBadge state={priced ? 'priced' : 'unpriced'} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>

      <section
        className='overflow-hidden rounded-xl border bg-card'
        aria-labelledby='ag-prices-tools'
      >
        <div className='flex items-center gap-2 border-b px-3 py-2.5'>
          <TerminalIcon className='size-4' aria-hidden='true' />
          <h3 id='ag-prices-tools' className='font-medium'>
            {t('usagePage.prices.machine')}
          </h3>
          <span className='text-xs text-muted-foreground'>
            {t('usagePage.prices.machineHint')}
          </span>
        </div>
        {tools.length === 0 ? (
          <p className='px-3 py-6 text-center text-sm text-muted-foreground'>
            {t('usagePage.prices.noTools')}
          </p>
        ) : (
          <div className='divide-y'>
            {tools.map((tool) => {
              const subscribed = subscriptions.includes(tool);
              const seen = prices.seen.filter((item) => item.tool === tool);
              const unpriced = seen.some(
                (item) => !toolModelPriced(draft, prices, tool, item.model),
              );
              const tokens = byTool.data?.rows.find((row) => row.key === tool);
              return (
                <Collapsible key={tool} data-testid={`price-tool-${tool}`}>
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5'>
                    <CollapsibleTrigger className='group/tool flex min-w-0 flex-1 basis-full items-center sm:basis-0 gap-2 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50'>
                      <ChevronRightIcon className='size-4 shrink-0 text-muted-foreground transition-transform group-data-[panel-open]/tool:rotate-90' />
                      <span className='min-w-0'>
                        <span className='block truncate font-medium'>
                          {t(`tools.${tool}`)}
                        </span>
                        <span className='block truncate text-xs text-muted-foreground'>
                          {t('usagePage.prices.toolFacts', {
                            count: seen.length,
                            tokens: formatTokens(
                              tokens ? totalTokens(tokens) : 0,
                              locale,
                            ),
                          })}
                        </span>
                      </span>
                    </CollapsibleTrigger>
                    <div
                      role='group'
                      aria-label={t('usagePage.prices.billing', {
                        tool: t(`tools.${tool}`),
                      })}
                      className='inline-flex items-center rounded-lg bg-muted p-[3px]'
                    >
                      {[false, true].map((on) => (
                        <button
                          key={String(on)}
                          type='button'
                          aria-pressed={subscribed === on}
                          disabled={!canEdit}
                          className={cn(
                            'inline-flex h-7 items-center rounded-md px-2.5 text-sm whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none',
                            subscribed === on &&
                              'bg-background text-foreground shadow-sm',
                          )}
                          onClick={() =>
                            setDraft(setSubscription(draft, prices, tool, on))
                          }
                        >
                          {t(
                            on
                              ? 'usagePage.prices.subscription'
                              : 'usagePage.prices.byTokens',
                          )}
                        </button>
                      ))}
                    </div>
                    {subscribed || seen.length > 0 ? (
                      <StatusBadge
                        state={
                          subscribed
                            ? 'subscription'
                            : unpriced
                              ? 'unpriced'
                              : 'priced'
                        }
                      />
                    ) : null}
                  </div>
                  <CollapsibleContent className='border-t bg-muted/20 px-3 py-4'>
                    <ToolDetail
                      tool={tool}
                      prices={prices}
                      draft={draft}
                      canEdit={canEdit}
                      subscribed={subscribed}
                      onDraft={setDraft}
                    />
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>
        )}
      </section>

      {canEdit && count > 0 ? (
        <div
          className='sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-wrap items-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:-mb-6 sm:px-6 md:-mx-8 md:-mb-8 md:px-8'
          data-testid='prices-bar'
        >
          <span className='flex-1 text-sm text-muted-foreground'>
            {draftValid(draft)
              ? t('usagePage.prices.bar.changed', { count })
              : t('usagePage.prices.bar.invalid')}
          </span>
          <Button
            variant='ghost'
            disabled={save.isPending}
            onClick={() => setDraft(EMPTY_DRAFT)}
          >
            {t('usagePage.prices.bar.undo')}
          </Button>
          <Button
            disabled={!input || save.isPending}
            onClick={() => {
              if (!input) return;
              save.mutate(input, {
                onSuccess: () => {
                  setDraft(EMPTY_DRAFT);
                  notify.success(t('usagePage.prices.bar.saved'));
                },
                onError: (error) => notify.error(error),
              });
            }}
          >
            {t('usagePage.prices.bar.save')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

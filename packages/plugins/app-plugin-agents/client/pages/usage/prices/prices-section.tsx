/**
 * The Prices tab: what each model costs per million tokens, only to estimate what runs cost. A currency for every price
 * up top; a card of the model services' models, priced by (service, model), listing the enabled ones and any used in the
 * last 90 days, the unpriced first, each with its tokens over the last 30 days; and a card of the coding tools the
 * runtimes reported, each billed by tokens or by subscription (no estimate), opening to its models' prices
 * (`tool-panel.tsx`). Every change goes into one draft; a bar at the bottom says how many and saves them together,
 * which re-estimates every past cost. Shown to who reads `agents.prices`, changed by who manages it.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { ChevronRightIcon, CloudIcon, TerminalIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import type { ModelCatalog } from '../../../../shared/models.js';
import {
  DEFAULT_CURRENCY,
  ONLINE_TOOL,
  priceFor,
  type PricesAnswer,
} from '../../../../shared/reports.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgLoadError } from '../../../components/ag-states.js';
import { AgTag } from '../../../components/ag-tag.js';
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
import { TableCell, TableRow } from '../../../components/ui/table.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import {
  AGENT_TOOLS,
  changeCount,
  draftInput,
  draftInvalid,
  emptyDraft,
  exactPrice,
  keyId,
  onlineKey,
  onlinePairs,
  shownTexts,
  type AgentTool,
  type PricesDraft,
} from './model.js';
import { PriceCells, PriceTable } from './price-cells.js';
import { ToolPanel, type DraftActions } from './tool-panel.js';
import { useSavePrices } from './use-save-prices.js';

/** The currencies offered besides those the prices already use. */
const CURRENCIES = ['USD', 'CNY', 'EUR', 'JPY', 'GBP'] as const;
const DAY = 24 * 3600 * 1000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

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
  const [draft, setDraft] = useState<PricesDraft>(() => emptyDraft(prices));
  // A saved answer starts a new draft from it.
  const [base, setBase] = useState(prices);
  if (base !== prices) {
    setBase(prices);
    setDraft(emptyDraft(prices));
  }
  const models = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
  });
  const recent = useQuery({
    queryKey: ['agents', 'prices', 'recentUsage'],
    queryFn: async () => {
      const now = Date.now();
      const to = isoDay(now);
      const [month, quarter, tools, runners] = await Promise.all([
        api.modelUsage({ from: isoDay(now - 29 * DAY), to }),
        api.modelUsage({ from: isoDay(now - 89 * DAY), to }),
        api.usage({ groupBy: 'tool', from: isoDay(now - 29 * DAY), to }),
        api.runnersOverview().catch(() => null),
      ]);
      return { month, quarter, tools, runners };
    },
  });
  const tokens = new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  const services = models.data?.services ?? [];
  const count = changeCount(prices, draft);
  const invalid = draftInvalid(draft);
  const submit = (): void => {
    if (!canEdit || count === 0 || invalid || save.isPending) return;
    save.mutate(draftInput(prices, draft), {
      onSuccess: () => notify.success(t('prices.bar.saved')),
      onError: (error) => notify.error(error),
    });
  };
  const actions: DraftActions = {
    edit: (key, texts) =>
      setDraft((current) => ({
        ...current,
        edits: new Map(current.edits).set(keyId(key), { key, texts }),
      })),
    remove: (key) =>
      setDraft((current) => {
        const id = keyId(key);
        const edits = new Map(current.edits);
        edits.delete(id);
        // A rule only typed in this draft just goes; a saved one is removed on save.
        return exactPrice(prices.items, key)
          ? {
              ...current,
              edits,
              removed: new Map(current.removed).set(id, key),
            }
          : { ...current, edits };
      }),
    submit,
  };
  const currencies = [
    ...new Set([
      ...CURRENCIES,
      ...prices.items.map((price) => price.currency),
      draft.currency,
    ]),
  ];
  const currencyName = (code: string): string => {
    try {
      return (
        new Intl.DisplayNames([locale], { type: 'currency' }).of(code) ?? code
      );
    } catch {
      return code;
    }
  };

  // The coding tools the runtimes reported, and any the prices already name.
  const connected = new Set<string>([
    ...(recent.data?.runners?.runners ?? []).flatMap((runner) =>
      runner.tools
        .filter((info) => info.status !== 'notInstalled')
        .map((info) => info.kind),
    ),
    ...prices.seen.map((item) => item.tool),
    ...prices.subscriptions,
    ...prices.items
      .filter((price) => price.tool !== ONLINE_TOOL)
      .map((price) => price.tool),
  ]);
  const tools = AGENT_TOOLS.filter(
    (tool) => connected.has(tool) || recent.data?.runners === null,
  );

  return (
    <div className='flex flex-col gap-5 pb-2'>
      <div className='flex flex-wrap items-center gap-3'>
        <p className='min-w-60 flex-1 text-sm text-muted-foreground'>
          {t('prices.page.hint')}
        </p>
        <label
          className='flex items-center gap-2 text-sm'
          htmlFor='ag-prices-currency'
        >
          {t('prices.page.currency')}
        </label>
        <Select
          items={currencies.map((code) => ({
            value: code,
            label: `${code} · ${currencyName(code)}`,
          }))}
          value={draft.currency}
          onValueChange={(next: string | null) =>
            setDraft((current) => ({
              ...current,
              currency: next ?? DEFAULT_CURRENCY,
            }))
          }
          disabled={!canEdit}
        >
          <SelectTrigger id='ag-prices-currency' className='w-48'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {currencies.map((code) => (
              <SelectItem key={code} value={code}>
                {code} · {currencyName(code)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {models.isError ? (
        <AgLoadError
          title={t('prices.loadFailed')}
          error={models.error}
          onRetry={() => void models.refetch()}
        />
      ) : null}
      <OnlinePrices
        prices={prices}
        draft={draft}
        actions={actions}
        canEdit={canEdit}
        services={services}
        usage={recent.data}
        tokens={tokens}
      />
      <section className='rounded-lg border' aria-labelledby='ag-prices-runner'>
        <div className='flex items-center gap-2 border-b px-3 py-2.5'>
          <TerminalIcon
            className='size-4 text-muted-foreground'
            aria-hidden='true'
          />
          <h3 id='ag-prices-runner' className='text-sm font-medium'>
            {t('prices.section.runner')}
          </h3>
          <span className='text-xs text-muted-foreground'>
            {t('prices.section.runnerHint')}
          </span>
        </div>
        {tools.length === 0 ? (
          <p className='px-3 py-4 text-sm text-muted-foreground'>
            {t('prices.section.noTools')}
          </p>
        ) : (
          <ul aria-label={t('prices.section.runner')} className='divide-y'>
            {tools.map((tool) => (
              <ToolRow
                key={tool}
                tool={tool}
                prices={prices}
                draft={draft}
                actions={actions}
                canEdit={canEdit}
                tokens={(() => {
                  const row = recent.data?.tools.rows.find(
                    (item) => item.key === tool,
                  );
                  return row
                    ? tokens.format(row.inputTokens + row.outputTokens)
                    : null;
                })()}
                onSubscription={(on) =>
                  setDraft((current) => ({
                    ...current,
                    subscriptions: on
                      ? [
                          ...current.subscriptions.filter(
                            (item) => item !== tool,
                          ),
                          tool,
                        ]
                      : current.subscriptions.filter((item) => item !== tool),
                  }))
                }
              />
            ))}
          </ul>
        )}
      </section>
      {canEdit && count > 0 ? (
        <div
          className='sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 rounded-lg border bg-background/95 px-4 py-3 shadow-sm backdrop-blur sm:flex-row sm:items-center'
          data-testid='prices-save-bar'
          role='region'
          aria-label={t('prices.bar.label')}
        >
          <span className='flex-1 text-sm text-muted-foreground'>
            {invalid
              ? t('prices.bar.invalid')
              : t('prices.bar.changed', { count })}
          </span>
          <div className='flex gap-2'>
            <Button
              variant='ghost'
              disabled={save.isPending}
              onClick={() => setDraft(emptyDraft(prices))}
            >
              {t('prices.bar.undo')}
            </Button>
            <Button
              disabled={invalid || save.isPending}
              onClick={submit}
              data-testid='prices-save'
            >
              {t('prices.bar.save')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** The model services' models: the enabled ones and any used in the last 90 days, the unpriced first. */
function OnlinePrices({
  prices,
  draft,
  actions,
  canEdit,
  services,
  usage,
  tokens,
}: {
  readonly prices: PricesAnswer;
  readonly draft: PricesDraft;
  readonly actions: DraftActions;
  readonly canEdit: boolean;
  readonly services: ModelCatalog['services'];
  readonly usage:
    | {
        readonly month: { readonly rows: readonly UsageLike[] };
        readonly quarter: { readonly rows: readonly UsageLike[] };
      }
    | undefined;
  readonly tokens: Intl.NumberFormat;
}): ReactElement | null {
  const { t } = useTranslation();
  const titleOf = new Map(
    services.map((service) => [service.name, service.title]),
  );
  const rows = new Map<string, { service: string; model: string }>();
  for (const { service, models } of onlinePairs(services))
    for (const model of models)
      rows.set(keyId(onlineKey(service.name, model)), {
        service: service.name,
        model,
      });
  for (const row of usage?.quarter.rows ?? [])
    if (row.purpose === 'text')
      rows.set(keyId(onlineKey(row.modelService, row.model)), {
        service: row.modelService,
        model: row.model,
      });
  const used = new Map<string, number>();
  for (const row of usage?.month.rows ?? []) {
    const id = keyId(onlineKey(row.modelService, row.model));
    used.set(id, (used.get(id) ?? 0) + row.inputTokens + row.outputTokens);
  }
  if (rows.size === 0) return null;
  const listed = [...rows.entries()]
    .map(([id, row]) => ({
      id,
      ...row,
      title: titleOf.get(row.service) ?? row.service,
      price: exactPrice(prices.items, onlineKey(row.service, row.model)),
    }))
    .sort(
      (a, b) =>
        Number(a.price !== null) - Number(b.price !== null) ||
        a.title.localeCompare(b.title) ||
        a.model.localeCompare(b.model),
    );
  return (
    <section className='rounded-lg border' aria-labelledby='ag-prices-online'>
      <div className='flex items-center gap-2 border-b px-3 py-2.5'>
        <CloudIcon
          className='size-4 text-muted-foreground'
          aria-hidden='true'
        />
        <h3 id='ag-prices-online' className='text-sm font-medium'>
          {t('prices.section.online')}
        </h3>
        <span className='text-xs text-muted-foreground'>
          {t('prices.section.onlineHint')}
        </span>
      </div>
      <PriceTable
        label={t('prices.section.online')}
        model={t('prices.price.model')}
        recent
      >
        {listed.map((row) => {
          const key = onlineKey(row.service, row.model);
          const label = `${row.title} · ${row.model}`;
          const amount = used.get(row.id);
          return (
            <TableRow key={row.id} aria-label={label}>
              <TableCell className='max-w-0 px-3'>
                <div className='truncate font-mono'>{row.model}</div>
                <div className='truncate text-xs text-muted-foreground'>
                  {row.title}
                </div>
              </TableCell>
              <PriceCells
                model={label}
                price={row.price}
                exact
                canEdit={canEdit}
                texts={shownTexts(draft, key, row.price)}
                onChange={(texts) => actions.edit(key, texts)}
                onSubmit={actions.submit}
                recent={
                  amount
                    ? t('prices.price.tokens', {
                        tokens: tokens.format(amount),
                      })
                    : '—'
                }
              />
            </TableRow>
          );
        })}
      </PriceTable>
    </section>
  );
}

interface UsageLike {
  readonly purpose: string;
  readonly modelService: string;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/** One coding tool: how many models it reported and its tokens, how it is billed, and its prices when opened. */
function ToolRow({
  tool,
  prices,
  draft,
  actions,
  canEdit,
  tokens,
  onSubscription,
}: {
  readonly tool: AgentTool;
  readonly prices: PricesAnswer;
  readonly draft: PricesDraft;
  readonly actions: DraftActions;
  readonly canEdit: boolean;
  readonly tokens: string | null;
  readonly onSubscription: (on: boolean) => void;
}): ReactElement {
  const { t } = useTranslation();
  const title = t(`tools.${tool}`);
  const subscribed = draft.subscriptions.includes(tool);
  const seen = prices.seen.filter((item) => item.tool === tool);
  // Priced when every model it reported has a price, its own or a rule's, as saved.
  const priced =
    subscribed ||
    (seen.length > 0 &&
      seen.every(
        (item) =>
          priceFor(
            { prices: prices.items, subscriptions: [] },
            { tool, modelService: null, model: item.model },
          ) !== null,
      ));
  return (
    <li>
      <Collapsible>
        <div className='flex flex-wrap items-center gap-3 px-3 py-2.5'>
          <CollapsibleTrigger className='group/tool flex min-w-0 flex-1 items-center gap-2 rounded-md text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50'>
            <ChevronRightIcon
              className='size-4 shrink-0 text-muted-foreground transition-transform group-data-[panel-open]/tool:rotate-90'
              aria-hidden='true'
            />
            <span className='min-w-0'>
              <span className='block font-medium'>{title}</span>
              <span className='block text-xs text-muted-foreground'>
                {t('prices.tool.summary', {
                  models: t('prices.tool.models', { count: seen.length }),
                  tokens: tokens ?? '0',
                })}
              </span>
            </span>
          </CollapsibleTrigger>
          <div
            role='group'
            aria-label={t('prices.tool.billing', { tool: title })}
            className='inline-flex rounded-lg bg-muted p-0.5'
          >
            {(
              [
                [false, 'prices.tool.byTokens'],
                [true, 'prices.tool.bySubscription'],
              ] as const
            ).map(([on, label]) => (
              <Button
                key={label}
                type='button'
                size='sm'
                variant='ghost'
                className={cn(
                  'h-6 px-2 text-xs',
                  subscribed === on &&
                    'bg-background text-foreground shadow-sm hover:bg-background',
                )}
                aria-pressed={subscribed === on}
                disabled={!canEdit}
                onClick={() => onSubscription(on)}
              >
                {t(label)}
              </Button>
            ))}
          </div>
          {subscribed ? (
            <AgTag tone='neutral'>{t('prices.tool.subscriptionTag')}</AgTag>
          ) : seen.length === 0 ? null : priced ? (
            <AgTag tone='success' dot>
              {t('prices.price.priced')}
            </AgTag>
          ) : (
            <AgTag tone='warning' dot>
              {t('prices.price.unpriced')}
            </AgTag>
          )}
        </div>
        <CollapsibleContent className='border-t px-3 py-4'>
          <ToolPanel
            tool={tool}
            prices={prices}
            draft={draft}
            actions={actions}
            canEdit={canEdit}
          />
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

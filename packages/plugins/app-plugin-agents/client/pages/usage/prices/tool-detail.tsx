/**
 * A coding tool opened on the Prices tab: the models its runs reported, each priced on its own row or else by the rule
 * that applies (shown as the placeholder), and the tool's price rules, a model or a pattern such as `claude-*`, which
 * can be changed, removed or added. Everything goes into the draft the tab saves.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { priceFor, type PricesAnswer } from '../../../../shared/reports.js';
import { Button } from '../../../components/ui/button.js';
import { Input } from '../../../components/ui/input.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table.js';
import { cn } from 'cn';
import { toolKey, toolPrices, type AgentTool } from './model.js';
import {
  amountsOf,
  blank,
  draftAmounts,
  keyId,
  removeRow,
  setAmounts,
  type PriceDraft,
} from './price-draft.js';
import { AmountCells } from './amount-cells.js';

function AmountTable({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactElement[];
}): ReactElement {
  const { t } = useTranslation();
  return (
    <div className='overflow-hidden rounded-lg border bg-card'>
      <Table aria-label={label}>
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
            <TableHead className='w-10' />
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export function ToolDetail({
  tool,
  prices,
  draft,
  canEdit,
  subscribed,
  onDraft,
}: {
  readonly tool: AgentTool;
  readonly prices: PricesAnswer;
  readonly draft: PriceDraft;
  readonly canEdit: boolean;
  readonly subscribed: boolean;
  readonly onDraft: (draft: PriceDraft) => void;
}): ReactElement {
  const { t } = useTranslation();
  const title = t(`tools.${tool}`);
  const seen = prices.seen.filter((item) => item.tool === tool);
  const seenIds = new Set(seen.map((item) => keyId(toolKey(tool, item.model))));
  const removed = new Set(draft.removed);
  const added = Object.values(draft.rows)
    .filter(
      ({ key }) =>
        key.tool === tool &&
        key.modelService === null &&
        !seenIds.has(keyId(key)) &&
        !prices.items.some((item) => keyId(item) === keyId(key)),
    )
    .map(({ key }) => key.model);
  const rules = [
    ...toolPrices(prices.items, tool)
      .filter((rule) => !seenIds.has(keyId(rule)) && !removed.has(keyId(rule)))
      .map((rule) => rule.model),
    ...added,
  ];
  const [model, setModel] = useState('');
  const newKey = toolKey(tool, model.trim());
  const exists =
    seenIds.has(keyId(newKey)) ||
    rules.some((rule) => keyId(toolKey(tool, rule)) === keyId(newKey));
  const canAdd = Boolean(model.trim()) && !exists;
  /** The price a seen model gets without its own row. */
  const fallback = (name: string) => {
    const others = prices.items.filter(
      (item) =>
        !removed.has(keyId(item)) && keyId(item) !== keyId(toolKey(tool, name)),
    );
    return amountsOf(
      priceFor(
        { prices: others, subscriptions: [] },
        { tool, modelService: null, model: name },
      ),
    );
  };

  return (
    <div className={cn('flex flex-col gap-5', subscribed && 'opacity-70')}>
      {subscribed ? (
        <p className='text-sm text-muted-foreground'>
          {t('usagePage.prices.subscribedHint', { tool: title })}
        </p>
      ) : null}
      <section
        className='flex flex-col gap-2'
        aria-labelledby={`ag-tool-seen-${tool}`}
      >
        <div>
          <h4 id={`ag-tool-seen-${tool}`} className='text-sm font-medium'>
            {t('usagePage.prices.seen')}
          </h4>
          <p className='text-xs text-muted-foreground'>
            {t('usagePage.prices.seenHint', { tool: title })}
          </p>
        </div>
        {seen.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            {t('usagePage.prices.noneSeen', { tool: title })}
          </p>
        ) : (
          <AmountTable label={t('usagePage.prices.seen')}>
            {seen.map((item) => {
              const key = toolKey(tool, item.model);
              const amounts = draftAmounts(draft, prices, key);
              const rule = fallback(item.model);
              return (
                <TableRow key={item.model} aria-label={item.model}>
                  <TableCell className='max-w-40 truncate px-3 font-mono text-sm'>
                    {item.model}
                  </TableCell>
                  <AmountCells
                    amounts={amounts}
                    model={item.model}
                    canEdit={canEdit}
                    warn={!subscribed && blank(amounts) && blank(rule)}
                    placeholder={rule}
                    onChange={(next) =>
                      onDraft(setAmounts(draft, prices, key, next))
                    }
                  />
                  <TableCell className='w-10' />
                </TableRow>
              );
            })}
          </AmountTable>
        )}
      </section>

      <section
        className='flex flex-col gap-2'
        aria-labelledby={`ag-tool-rules-${tool}`}
      >
        <div>
          <h4 id={`ag-tool-rules-${tool}`} className='text-sm font-medium'>
            {t('usagePage.prices.rules', { count: rules.length })}
          </h4>
          <p className='text-xs text-muted-foreground'>
            {t('usagePage.prices.rulesHint')}
          </p>
        </div>
        {rules.length > 0 ? (
          <AmountTable
            label={t('usagePage.prices.rules', { count: rules.length })}
          >
            {rules.map((name) => {
              const key = toolKey(tool, name);
              return (
                <TableRow key={name} aria-label={name}>
                  <TableCell className='max-w-40 truncate px-3 font-mono text-sm'>
                    {name}
                  </TableCell>
                  <AmountCells
                    amounts={draftAmounts(draft, prices, key)}
                    model={name}
                    canEdit={canEdit}
                    warn={false}
                    onChange={(next) =>
                      onDraft(setAmounts(draft, prices, key, next))
                    }
                  />
                  <TableCell className='w-10 pr-2'>
                    {canEdit ? (
                      <Button
                        variant='ghost'
                        size='icon-sm'
                        aria-label={t('usagePage.prices.removeRule', {
                          model: name,
                        })}
                        onClick={() => onDraft(removeRow(draft, key))}
                      >
                        <Trash2Icon />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </AmountTable>
        ) : null}
        {canEdit ? (
          <form
            className='flex flex-wrap items-center gap-2'
            onSubmit={(event) => {
              event.preventDefault();
              if (!canAdd) return;
              onDraft(
                setAmounts(draft, prices, newKey, {
                  input: '0',
                  cacheRead: '',
                  output: '0',
                }),
              );
              setModel('');
            }}
          >
            <Input
              className='h-8 min-w-40 flex-1 font-mono sm:max-w-64'
              aria-label={t('usagePage.prices.ruleModel')}
              placeholder={t('usagePage.prices.rulePlaceholder')}
              value={model}
              aria-invalid={(Boolean(model.trim()) && exists) || undefined}
              onChange={(event) => setModel(event.target.value)}
            />
            <Button
              type='submit'
              size='sm'
              variant='outline'
              disabled={!canAdd}
            >
              <PlusIcon data-icon='inline-start' />
              {t('usagePage.prices.addRule')}
            </Button>
          </form>
        ) : null}
      </section>
    </div>
  );
}

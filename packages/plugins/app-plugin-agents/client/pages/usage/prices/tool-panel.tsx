/**
 * A coding tool's prices, opened from its row on the Prices tab: the models its runs reported, each with the price that
 * applies to it (its own, or a rule's) typed into the page's draft; and the tool's price rules, folded away, where a
 * model or a pattern is priced, changed or removed. Whether the tool is paid by subscription is its row's own switch.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRightIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { priceFor, type PricesAnswer } from '../../../../shared/reports.js';
import { Button } from '../../../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../components/ui/collapsible.js';
import { Input } from '../../../components/ui/input.js';
import { TableCell, TableRow } from '../../../components/ui/table.js';
import { cn } from 'cn';
import {
  exactPrice,
  keyId,
  parseAmount,
  shownTexts,
  toolKey,
  toolPrices,
  type AgentTool,
  type AmountTexts,
  type PriceKey,
  type PricesDraft,
} from './model.js';
import { PriceCells, PriceTable } from './price-cells.js';

export interface DraftActions {
  readonly edit: (key: PriceKey, texts: AmountTexts) => void;
  readonly remove: (key: PriceKey) => void;
  readonly submit: () => void;
}

export function ToolPanel({
  tool,
  prices,
  draft,
  actions,
  canEdit,
}: {
  readonly tool: AgentTool;
  readonly prices: PricesAnswer;
  readonly draft: PricesDraft;
  readonly actions: DraftActions;
  readonly canEdit: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const title = t(`tools.${tool}`);
  const subscribed = draft.subscriptions.includes(tool);
  const seen = prices.seen.filter((item) => item.tool === tool);
  const saved = toolPrices(prices.items, tool);
  // Rules as the draft has them: removed ones left out, added ones (typed into "add") shown.
  const rules = [
    ...saved.filter((rule) => !draft.removed.has(keyId(rule))),
    ...[...draft.edits.values()]
      .filter(
        ({ key }) =>
          key.tool === tool &&
          !exactPrice(prices.items, key) &&
          !seen.some((item) => keyId(toolKey(tool, item.model)) === keyId(key)),
      )
      .map(({ key }) => ({ model: key.model, id: keyId(key), note: null })),
  ];
  const [model, setModel] = useState('');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const inputAmount = parseAmount(input);
  const outputAmount = parseAmount(output);
  const canAdd =
    Boolean(model.trim()) &&
    Boolean(input.trim() || output.trim()) &&
    inputAmount !== null &&
    outputAmount !== null;

  return (
    <div className='flex flex-col gap-6'>
      <section
        className='flex flex-col gap-3'
        aria-labelledby={`ag-tool-seen-${tool}`}
      >
        <div>
          <h4 id={`ag-tool-seen-${tool}`} className='text-sm font-medium'>
            {t('prices.tool.seen')}
          </h4>
          <p className='text-sm text-muted-foreground'>
            {t('prices.tool.description', { tool: title })}
          </p>
        </div>
        {seen.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            {t('prices.tool.noneSeen', { tool: title })}
          </p>
        ) : (
          <div className={cn('rounded-lg border', subscribed && 'opacity-60')}>
            <PriceTable
              label={t('prices.tool.seen')}
              model={t('prices.price.model')}
            >
              {seen.map((item) => {
                const key = toolKey(tool, item.model);
                const own = exactPrice(prices.items, key);
                const price =
                  own ??
                  priceFor(
                    { prices: prices.items, subscriptions: [] },
                    { tool, modelService: null, model: item.model },
                  );
                return (
                  <TableRow key={item.model} aria-label={item.model}>
                    <TableCell className='max-w-0 truncate px-3 font-mono'>
                      {item.model}
                    </TableCell>
                    <PriceCells
                      model={item.model}
                      price={price}
                      exact={own !== null}
                      canEdit={canEdit}
                      texts={shownTexts(draft, key, own ?? price)}
                      onChange={(texts) => actions.edit(key, texts)}
                      onSubmit={actions.submit}
                    />
                  </TableRow>
                );
              })}
            </PriceTable>
          </div>
        )}
      </section>

      <Collapsible className='flex flex-col gap-3'>
        <CollapsibleTrigger className='group/rules flex w-fit items-center gap-1 rounded-md text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50'>
          <ChevronRightIcon className='size-4 text-muted-foreground transition-transform group-data-[panel-open]/rules:rotate-90' />
          {t('prices.tool.rules', { count: rules.length })}
        </CollapsibleTrigger>
        <CollapsibleContent className='flex flex-col gap-3'>
          <p className='text-sm text-muted-foreground'>
            {t('prices.tool.rulesHint')}
          </p>
          {rules.length > 0 ? (
            <div className='rounded-lg border'>
              <PriceTable
                label={t('prices.tool.rules', { count: rules.length })}
                model={t('prices.tool.ruleModel')}
              >
                {rules.map((rule) => {
                  const key = toolKey(tool, rule.model);
                  const own = exactPrice(prices.items, key);
                  return (
                    <TableRow key={rule.id} aria-label={rule.model}>
                      <TableCell
                        className='max-w-0 truncate px-3 font-mono'
                        title={rule.note ?? undefined}
                      >
                        {rule.model}
                      </TableCell>
                      <PriceCells
                        model={rule.model}
                        price={own}
                        exact
                        canEdit={canEdit}
                        texts={shownTexts(draft, key, own)}
                        onChange={(texts) => actions.edit(key, texts)}
                        onSubmit={actions.submit}
                        actions={
                          canEdit ? (
                            <Button
                              variant='ghost'
                              size='icon-sm'
                              aria-label={t('prices.price.remove', {
                                model: rule.model,
                              })}
                              title={t('prices.price.remove', {
                                model: rule.model,
                              })}
                              onClick={() => actions.remove(key)}
                            >
                              <Trash2Icon />
                            </Button>
                          ) : null
                        }
                      />
                    </TableRow>
                  );
                })}
              </PriceTable>
            </div>
          ) : null}
          {canEdit ? (
            <form
              className='flex flex-wrap items-center gap-2'
              onSubmit={(event) => {
                event.preventDefault();
                const id = model.trim();
                if (!canAdd) return;
                actions.edit(toolKey(tool, id), {
                  input: input.trim(),
                  cacheRead: '',
                  output: output.trim(),
                });
                setModel('');
                setInput('');
                setOutput('');
              }}
            >
              <Input
                className='min-w-40 flex-1 font-mono'
                aria-label={t('prices.tool.ruleModel')}
                placeholder={t('prices.tool.ruleModel')}
                value={model}
                onChange={(event) => setModel(event.target.value)}
              />
              <Input
                className='w-28 text-right tabular-nums'
                inputMode='decimal'
                aria-label={t('prices.price.input')}
                aria-invalid={inputAmount === null || undefined}
                placeholder={t('prices.price.input')}
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
              <Input
                className='w-28 text-right tabular-nums'
                inputMode='decimal'
                aria-label={t('prices.price.output')}
                aria-invalid={outputAmount === null || undefined}
                placeholder={t('prices.price.output')}
                value={output}
                onChange={(event) => setOutput(event.target.value)}
              />
              <Button type='submit' variant='outline' disabled={!canAdd}>
                <PlusIcon data-icon='inline-start' />
                {t('prices.tool.addRule')}
              </Button>
            </form>
          ) : (
            <p className='text-sm text-muted-foreground'>
              {t('prices.price.readOnly')}
            </p>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/**
 * A coding tool's prices (Coding Agents): whether it is paid by subscription, so its runs cost nothing; the models its
 * runs reported, each with the price that applies to it (its own, or a rule's); and the tool's price rules, folded
 * away, where a model or a pattern is priced, changed or removed after a confirmation. Prices are set in the price
 * dialog; who only reads prices sees them without any control.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRightIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import {
  priceFor,
  type ModelPrice,
  type PricesAnswer,
} from '../../../../shared/reports.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../components/ui/alert-dialog.js';
import { Button } from '../../../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../components/ui/collapsible.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from '../../../components/ui/field.js';
import { Switch } from '../../../components/ui/switch.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { cn } from 'cn';
import {
  assertUnchanged,
  exactPrice,
  toolKey,
  toolPrices,
  withoutPrice,
  withPrice,
  withSubscription,
  type AgentTool,
  type PriceValues,
} from './model.js';
import { PriceRow, PriceTable } from './price-cells.js';
import { PriceDialog } from './price-dialog.js';
import { usePriceFailure, type PriceSaver } from './use-save-prices.js';

/** What the dialog is open for: a model's or rule's price, or a new rule. */
type Editing =
  | { readonly kind: 'model'; readonly model: string }
  | { readonly kind: 'rule' };

export function ToolPanel({
  tool,
  prices,
  canEdit,
  saver,
}: {
  readonly tool: AgentTool;
  readonly prices: PricesAnswer;
  readonly canEdit: boolean;
  readonly saver: PriceSaver;
}): ReactElement {
  const { t } = useTranslation();
  const notify = useNotify();
  const failed = usePriceFailure();
  const title = t(`tools.${tool}`);
  const subscribed = prices.subscriptions.includes(tool);
  const seen = prices.seen.filter((item) => item.tool === tool);
  const rules = toolPrices(prices.items, tool);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<ModelPrice | null>(null);
  const switchId = `ag-tool-subscription-${tool}`;

  const reported = (promise: Promise<unknown>, success: string) =>
    promise.then(
      () => notify.success(success),
      (error: unknown) => {
        failed(error);
        throw error;
      },
    );
  const savePrice = (
    model: string,
    values: PriceValues,
    base: ModelPrice | null,
  ) =>
    reported(
      saver.save((latest) => {
        assertUnchanged(latest, toolKey(tool, model), base);
        return withPrice(latest, toolKey(tool, model), values);
      }),
      editing?.kind === 'rule'
        ? t('prices.tool.ruleAdded', { model })
        : t('prices.price.saved', { model }),
    );
  const removePrice = (model: string, base: ModelPrice | null) =>
    reported(
      saver.save((latest) => {
        assertUnchanged(latest, toolKey(tool, model), base);
        return withoutPrice(latest, toolKey(tool, model));
      }),
      t('prices.price.removed', { model }),
    );
  const editingModel = editing?.kind === 'model' ? editing.model : null;
  const editingPrice = editingModel
    ? exactPrice(prices.items, toolKey(tool, editingModel))
    : null;

  return (
    <div className='flex flex-col gap-6'>
      {canEdit ? (
        <Field orientation='horizontal'>
          <FieldContent>
            <FieldLabel htmlFor={switchId}>
              {t('prices.tool.subscription')}
            </FieldLabel>
            <FieldDescription>
              {t('prices.tool.subscriptionHint')}
            </FieldDescription>
          </FieldContent>
          <Switch
            id={switchId}
            aria-label={t('prices.tool.subscription')}
            checked={subscribed}
            disabled={saver.pending}
            onCheckedChange={(on) =>
              void reported(
                saver.save((latest) => withSubscription(latest, tool, on)),
                t(on ? 'prices.tool.subscribed' : 'prices.tool.unsubscribed', {
                  tool: title,
                }),
              ).catch(() => undefined)
            }
          />
        </Field>
      ) : subscribed ? (
        <p className='text-sm text-muted-foreground'>
          {t('prices.tool.subscriptionHint')}
        </p>
      ) : null}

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
          <div className={cn(subscribed && 'opacity-60')}>
            <PriceTable
              label={t('prices.tool.seen')}
              model={t('prices.price.model')}
            >
              {seen.map((item) => {
                const own = exactPrice(prices.items, toolKey(tool, item.model));
                const price =
                  own ??
                  priceFor(
                    { prices: prices.items, subscriptions: [] },
                    { tool, modelService: null, model: item.model },
                  );
                return (
                  <PriceRow
                    key={item.model}
                    label={item.model}
                    model={
                      <span className='font-mono break-all'>{item.model}</span>
                    }
                    price={price}
                    exact={own !== null}
                    canEdit={canEdit}
                    onEdit={() =>
                      setEditing({ kind: 'model', model: item.model })
                    }
                  />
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
            <PriceTable
              label={t('prices.tool.rules', { count: rules.length })}
              model={t('prices.tool.ruleModel')}
            >
              {rules.map((rule) => (
                <PriceRow
                  key={rule.id}
                  label={rule.model}
                  model={
                    <div className='flex min-w-0 flex-col gap-1'>
                      <span className='font-mono break-all'>{rule.model}</span>
                      {rule.note ? (
                        <span className='text-xs text-muted-foreground'>
                          {rule.note}
                        </span>
                      ) : null}
                    </div>
                  }
                  price={rule}
                  exact
                  canEdit={canEdit}
                  onEdit={() =>
                    setEditing({ kind: 'model', model: rule.model })
                  }
                  actions={
                    canEdit ? (
                      <Button
                        variant='ghost'
                        size='icon-sm'
                        aria-label={t('prices.price.remove', {
                          model: rule.model,
                        })}
                        title={t('prices.price.remove', { model: rule.model })}
                        disabled={saver.pending}
                        onClick={() => setRemoving(rule)}
                      >
                        <Trash2Icon />
                      </Button>
                    ) : null
                  }
                />
              ))}
            </PriceTable>
          ) : null}
          {canEdit ? (
            <Button
              type='button'
              variant='outline'
              className='w-fit'
              onClick={() => setEditing({ kind: 'rule' })}
            >
              <PlusIcon data-icon='inline-start' />
              {t('prices.tool.addRule')}
            </Button>
          ) : (
            <p className='text-sm text-muted-foreground'>
              {t('prices.price.readOnly')}
            </p>
          )}
        </CollapsibleContent>
      </Collapsible>

      {canEdit ? (
        <>
          <PriceDialog
            open={editing !== null}
            onOpenChange={(next) => {
              if (!next) setEditing(null);
            }}
            model={editingModel}
            source={title}
            kind='chat'
            price={editingPrice}
            onSave={(values, model, base) => savePrice(model, values, base)}
            onRemove={
              editingPrice && editingModel
                ? (base) => removePrice(editingModel, base)
                : undefined
            }
          />
          <AlertDialog
            open={removing !== null}
            onOpenChange={(next) => {
              if (!next && !saver.pending) setRemoving(null);
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t('prices.price.unpriceTitle', {
                    model: removing?.model ?? '',
                  })}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t('prices.price.unpriceDescription')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={saver.pending}>
                  {t('actions.cancel')}
                </AlertDialogCancel>
                <AlertDialogAction
                  variant='destructive'
                  disabled={saver.pending}
                  onClick={() => {
                    const rule = removing!;
                    void removePrice(rule.model, rule)
                      .catch(() => undefined)
                      .finally(() => setRemoving(null));
                  }}
                >
                  {t('prices.price.unprice')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}

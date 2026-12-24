/**
 * The dialog a price is set in: its amounts per million tokens (input and, for a chat model or a coding tool's, output
 * and cache reads and writes), its currency and a note. Every amount is required and checked where it is typed. A
 * first price starts with the cache priced as the input until the cache amounts are changed, so caching never reads as
 * free. A saved price can be removed from here, after a confirmation, as a price rule of a coding tool can. For a new
 * rule, the dialog also asks the model or pattern it prices.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import type {
  ModelPrice,
  PricedModelKind,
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
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../../components/ui/alert.js';
import { Button } from '../../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog.js';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../../components/ui/field.js';
import { Input } from '../../../components/ui/input.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '../../../components/ui/input-group.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select.js';
import { Textarea } from '../../../components/ui/textarea.js';
import {
  amountProblem,
  currencyOptions,
  samePrice,
  draftOf,
  parseAmount,
  pricedByOutput,
  type PriceValues,
} from './model.js';

const AMOUNTS = [
  'inputPerM',
  'outputPerM',
  'cacheReadPerM',
  'cacheWritePerM',
] as const;
type Amount = (typeof AMOUNTS)[number];

const LABELS: Record<Amount, string> = {
  inputPerM: 'prices.price.input',
  outputPerM: 'prices.price.output',
  cacheReadPerM: 'prices.price.cacheRead',
  cacheWritePerM: 'prices.price.cacheWrite',
};

/** The currency's symbol in the locale (`$`, `¥`), or its code. */
function symbolOf(currency: string, locale: string): string {
  try {
    return (
      new Intl.NumberFormat(locale, { style: 'currency', currency })
        .formatToParts(0)
        .find((part) => part.type === 'currency')?.value ?? currency
    );
  } catch {
    return currency;
  }
}

export interface PriceDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** What the price is of, as the page names it (`Team · gpt-5`), or null to ask for a model or pattern. */
  readonly model: string | null;
  /** Where it is priced: the model service or the coding tool. */
  readonly source: string;
  readonly kind: PricedModelKind;
  /** The price saved for exactly this model, or null. */
  readonly price: ModelPrice | null;
  /** Saves `values` as the price of `model`, refused when the price is no longer `base`, the one the draft started from. */
  readonly onSave: (
    values: PriceValues,
    model: string,
    base: ModelPrice | null,
  ) => Promise<unknown>;
  /** Removes the saved price unless it is no longer `base`; absent when there is none to remove. */
  readonly onRemove?: (base: ModelPrice | null) => Promise<unknown>;
}

export function PriceDialog(props: PriceDialogProps): ReactElement {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* Mounted while open, so each opening starts from the price as it is now. */}
      {props.open ? <PriceForm {...props} /> : null}
    </Dialog>
  );
}

function PriceForm({
  onOpenChange,
  model,
  source,
  kind,
  price,
  onSave,
  onRemove,
}: PriceDialogProps): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [draft, setDraft] = useState(() => draftOf(price));
  // The price the draft started from: once the saved one differs, the draft would overwrite someone else's change.
  const [base, setBase] = useState(price);
  const stale = !samePrice(base, price);
  const [pattern, setPattern] = useState('');
  // A first price's cache follows its input until either cache amount is typed.
  const [cacheTyped, setCacheTyped] = useState(price !== null);
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const full = pricedByOutput(kind);
  // A new rule's dialog carries no required marks: marking only its amounts would make the model look optional.
  const marked = model !== null;
  const amounts: readonly Amount[] = full ? AMOUNTS : ['inputPerM'];
  const name = model ?? pattern.trim();
  const problems = Object.fromEntries(
    amounts.map((amount) => [amount, amountProblem(draft[amount])]),
  ) as Partial<Record<Amount, 'required' | 'invalid' | null>>;
  const patternMissing = model === null && !pattern.trim();
  const valid =
    !patternMissing && amounts.every((amount) => problems[amount] === null);
  const symbol = symbolOf(draft.currency, locale);

  const change = (amount: Amount, value: string) =>
    setDraft((current) => ({
      ...current,
      [amount]: value,
      ...(amount === 'inputPerM' && !cacheTyped
        ? { cacheReadPerM: value, cacheWritePerM: value }
        : {}),
    }));

  const submit = async () => {
    setShown(true);
    if (!valid || saving || stale) return;
    setSaving(true);
    try {
      const values: PriceValues = {
        inputPerM: parseAmount(draft.inputPerM)!,
        outputPerM: full ? parseAmount(draft.outputPerM)! : 0,
        cacheReadPerM: full ? parseAmount(draft.cacheReadPerM)! : 0,
        cacheWritePerM: full ? parseAmount(draft.cacheWritePerM)! : 0,
        currency: draft.currency,
        note: draft.note.trim() || null,
      };
      await onSave(values, name, base);
      onOpenChange(false);
    } catch {
      // The caller reports the failure; what was typed stays for another try.
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!onRemove) return;
    setSaving(true);
    try {
      await onRemove(base);
      setConfirming(false);
      onOpenChange(false);
    } catch {
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-lg'>
      <DialogHeader>
        <DialogTitle>
          {model
            ? t('prices.price.dialogTitle', { model })
            : t('prices.tool.addRule')}
        </DialogTitle>
        <DialogDescription>
          {t('prices.price.dialogDescription', { source })}
        </DialogDescription>
      </DialogHeader>
      <form
        className='flex min-h-0 flex-1 flex-col gap-4'
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FieldGroup className='min-h-0 flex-1 gap-4 overflow-y-auto'>
          {stale ? (
            <Alert role='alert'>
              <AlertTitle>{t('prices.price.changedTitle')}</AlertTitle>
              <AlertDescription className='flex flex-col items-start gap-2'>
                {t('prices.price.changed')}
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    setDraft(draftOf(price));
                    setBase(price);
                    setCacheTyped(price !== null);
                  }}
                >
                  {t('prices.price.reload')}
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}
          {model === null ? (
            <Field data-invalid={(shown && patternMissing) || undefined}>
              <FieldLabel htmlFor='ag-price-pattern'>
                {t('prices.tool.ruleModel')}
              </FieldLabel>
              <Input
                id='ag-price-pattern'
                className='font-mono'
                value={pattern}
                aria-invalid={(shown && patternMissing) || undefined}
                onChange={(event) => setPattern(event.target.value)}
                autoFocus
              />
              {shown && patternMissing ? (
                <FieldError>{t('prices.price.modelRequired')}</FieldError>
              ) : null}
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor='ag-price-currency'>
              {t('prices.price.currency')}
            </FieldLabel>
            <Select
              items={currencyOptions(draft.currency).map((code) => ({
                value: code,
                label: code,
              }))}
              value={draft.currency}
              onValueChange={(next: string | null) => {
                if (next)
                  setDraft((current) => ({ ...current, currency: next }));
              }}
            >
              <SelectTrigger id='ag-price-currency' className='w-full sm:w-40'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencyOptions(draft.currency).map((code) => (
                  <SelectItem key={code} value={code}>
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className='grid gap-4 sm:grid-cols-2'>
            {amounts.map((amount) => {
              // A number that cannot be a price is said at once; a missing one once saving is tried.
              const problem =
                shown || problems[amount] === 'invalid'
                  ? problems[amount]
                  : null;
              const id = `ag-price-${amount}`;
              return (
                <Field
                  key={amount}
                  data-invalid={Boolean(problem) || undefined}
                >
                  <FieldLabel htmlFor={id}>
                    {t(LABELS[amount])}
                    {marked ? (
                      <span aria-hidden='true' className='text-destructive'>
                        *
                      </span>
                    ) : null}
                  </FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>{symbol}</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id={id}
                      inputMode='decimal'
                      className='text-right tabular-nums'
                      value={draft[amount]}
                      aria-required={marked || undefined}
                      aria-invalid={Boolean(problem) || undefined}
                      onChange={(event) => {
                        if (
                          amount === 'cacheReadPerM' ||
                          amount === 'cacheWritePerM'
                        )
                          setCacheTyped(true);
                        change(amount, event.target.value);
                      }}
                      autoFocus={model !== null && amount === 'inputPerM'}
                    />
                  </InputGroup>
                  {problem ? (
                    <FieldError>
                      {t(
                        problem === 'required'
                          ? 'prices.price.required'
                          : 'prices.price.invalid',
                      )}
                    </FieldError>
                  ) : null}
                </Field>
              );
            })}
          </div>
          <Field>
            <FieldLabel htmlFor='ag-price-note'>
              {t('prices.price.note')}
            </FieldLabel>
            <Textarea
              id='ag-price-note'
              value={draft.note}
              maxLength={500}
              rows={2}
              placeholder={t('prices.price.notePlaceholder')}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  note: event.target.value,
                }))
              }
            />
          </Field>
        </FieldGroup>
        <DialogFooter className='gap-2 sm:justify-between'>
          {onRemove ? (
            <Button
              type='button'
              variant='ghost'
              className='text-destructive sm:mr-auto'
              disabled={saving || stale}
              onClick={() => setConfirming(true)}
            >
              {t('prices.price.unprice')}
            </Button>
          ) : (
            <span className='hidden sm:block' />
          )}
          <div className='flex flex-col-reverse gap-2 sm:flex-row'>
            <Button
              type='button'
              variant='outline'
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              {t('actions.cancel')}
            </Button>
            <Button type='submit' disabled={saving || stale}>
              {t('actions.save')}
            </Button>
          </div>
        </DialogFooter>
      </form>
      <AlertDialog
        open={confirming}
        onOpenChange={(open) => {
          if (!saving) setConfirming(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('prices.price.unpriceTitle', { model: name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('prices.price.unpriceDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>
              {t('actions.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={saving}
              onClick={() => void remove()}
            >
              {t('prices.price.unprice')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DialogContent>
  );
}

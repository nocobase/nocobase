// Master–detail pattern: when one record owns a list of lines edited together with it, such as a project's budget.
// Uses RouteChildPage (covers the project page; the shell shows the trail), PageHeader with the record's StatusBadge,
// FeedbackForm over a react-hook-form `useFieldArray`: one row per line with Input fields and a live line total, a
// labelled ghost icon button to remove a line, an outline "Add line", the total right-aligned with tabular figures,
// and one primary PendingButton that saves every line at once. From `sm` up the lines read as a table with one header
// row; on a phone each line stacks with its own labels.
import {
  ApiClientError,
  useApiClient,
  usePageBreadcrumb,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useParams, useResolvedPath } from 'react-router';
import { FeedbackForm } from '#components/feedback-form';
import { Loading } from '#components/loading';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { PendingButton } from '#components/pending-button';
import { RouteChildPage } from '#components/route-child-page';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { FieldError } from '#components/ui/field';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import { TABLE_URL_KEYS } from '#hooks/use-table-url-state';
import { useAncestorSearch } from '../../routing/route-context.js';
import {
  API,
  budgetScope,
  projectScope,
  useProjectFormat,
  type ProjectBudget,
} from './model.js';
import { ProjectStatusBadge } from './status-badge.js';

/** The most lines a budget holds; the server rejects more. */
const MAX_LINES = 50;
const QUANTITY = /^\d{1,6}(\.\d{1,2})?$/u;
const PRICE = /^\d{1,7}(\.\d{1,2})?$/u;

/** A line as the form keeps it: numbers as typed text, parsed on save. */
interface LineValues {
  item: string;
  quantity: string;
  unitPrice: string;
}

/** Quantity × unit price in cents, or null while either is not a valid number yet. */
function lineCents(line: LineValues): number | null {
  if (
    !QUANTITY.test(line.quantity.trim()) ||
    !PRICE.test(line.unitPrice.trim())
  )
    return null;
  return Math.round(
    (Math.round(Number(line.quantity) * 100) *
      Math.round(Number(line.unitPrice) * 100)) /
      100,
  );
}

export default function UiReferenceBudgetPage(): ReactElement {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const request = useListData<{ data: ProjectBudget }>(
    `${API}/${encodeURIComponent(id)}/budget`,
    { scopes: [budgetScope(id)] },
  );
  const budget = request.error ? undefined : request.data?.data;
  const status =
    request.error instanceof ApiClientError ? request.error.status : undefined;
  // The trail: the list, the project, then this page; each level exists before the record loads.
  const list = useResolvedPath('../..').pathname;
  const record = useResolvedPath('..').pathname;
  const listSearch = useAncestorSearch(list, TABLE_URL_KEYS);
  usePageBreadcrumb([
    {
      label: t('uiReference.title'),
      to: { pathname: list, search: listSearch },
    },
    {
      label: budget?.project.name ?? t('uiReference.detail'),
      to: { pathname: record, search: listSearch },
    },
    { label: t('uiReference.budgetTitle') },
  ]);
  return (
    <RouteChildPage>
      <PageContainer>
        <PageHeader
          title={t('uiReference.budgetTitle')}
          description={
            budget ? (
              <span className='flex flex-wrap items-center gap-2'>
                <span className='min-w-0 break-words'>
                  {budget.project.name}
                </span>
                <ProjectStatusBadge status={budget.project.status} size='sm' />
              </span>
            ) : undefined
          }
        />
        {request.error ? (
          <Alert variant='destructive'>
            <AlertDescription className='flex flex-col items-start gap-2'>
              <p>
                {t(status === 404 ? 'uiReference.gone' : 'uiReference.failed')}
              </p>
              {status === 404 ? null : (
                <Button variant='outline' onClick={request.reload}>
                  {t('uiReference.retry')}
                </Button>
              )}
            </AlertDescription>
          </Alert>
        ) : budget ? (
          <BudgetForm key={request.revision} budget={budget} />
        ) : (
          <Loading label={t('uiReference.loading')} className='min-h-24' />
        )}
      </PageContainer>
    </RouteChildPage>
  );
}

function BudgetForm({
  budget,
}: {
  readonly budget: ProjectBudget;
}): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const api = useApiClient();
  const toaster = useToaster();
  const { session } = useAuthentication();
  const formId = useId();
  const projectId = budget.project.id;
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:budget:${projectId}`,
  });
  // What is saved, as the form shows it; a successful save moves it forward and the page stays open.
  const [saved, setSaved] = useState(() => ({
    lines: budget.lines.map((line) => ({
      item: line.item,
      quantity: String(line.quantity),
      unitPrice: line.unitPrice.toFixed(2),
    })),
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const lines = useFieldArray({ control: form.control, name: 'lines' });
  const values = useWatch({ control: form.control, name: 'lines' });
  const cents = values.map(lineCents);
  // A total only when every line is a valid number; otherwise "—" until it is fixed.
  const total = cents.every((value) => value !== null)
    ? cents.reduce<number>((sum, value) => sum + (value ?? 0), 0) / 100
    : null;
  const [error, setError] = useState<unknown>();
  const save = async () => {
    setError(undefined);
    try {
      const result = await submission.run(
        form.getValues(),
        async (key, signal, input) => {
          let valid = false;
          await form.handleSubmit(() => {
            valid = true;
          })();
          if (!valid) return;
          return api.request<{ data: ProjectBudget }>({
            path: `${API}/${encodeURIComponent(projectId)}/budget`,
            method: 'PUT',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              lines: input.lines.map((line) => ({
                item: line.item.trim(),
                quantity: Number(line.quantity),
                unitPrice: Number(line.unitPrice),
              })),
            },
          });
        },
      );
      if (!result) return;
      const next = form.getValues();
      setSaved(next);
      form.reset(next);
      // The project's amount changed with its lines: the project page and the list read again.
      announceDataChange({ scopes: [projectScope(projectId)] });
      toaster.show({ type: 'success', title: t('uiReference.budgetSaved') });
    } catch (failure) {
      setError(failure);
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('uiReference.budgetLines')}</CardTitle>
        <CardDescription>{t('uiReference.budgetHint')}</CardDescription>
      </CardHeader>
      <CardContent>
        <FeedbackForm
          id={formId}
          values={form.getValues}
          savedValues={saved}
          error={error}
          errorContent={
            submission.pending
              ? t('uiReference.saveUncertain')
              : error instanceof ApiClientError && error.status === 400
                ? t('uiReference.saveFailed')
                : undefined
          }
          validationErrors={form.formState.errors}
          submitting={submission.submitting}
          onSubmit={async (event) => {
            event.preventDefault();
            await save();
          }}
        >
          <fieldset
            disabled={submission.submitting}
            className='flex flex-col gap-3'
          >
            {lines.fields.length ? (
              // One header row from `sm` up; the lines below share its columns. A phone shows labels per line.
              <div
                aria-hidden='true'
                className='hidden gap-3 text-sm text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_6rem_8rem_8rem_2rem]'
              >
                <span>{t('uiReference.lineItem')}</span>
                <span>{t('uiReference.lineQuantity')}</span>
                <span>{t('uiReference.lineUnitPrice')}</span>
                <span className='text-right'>{t('uiReference.lineTotal')}</span>
                <span />
              </div>
            ) : (
              <p className='text-sm text-muted-foreground'>
                {t('uiReference.noLines')}
              </p>
            )}
            <ol className='flex flex-col gap-3'>
              {lines.fields.map((line, index) => {
                const errors = form.formState.errors.lines?.[index];
                const lineTotal = cents[index];
                return (
                  <li
                    key={line.id}
                    className='grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_8rem_2rem] sm:items-start sm:rounded-none sm:border-0 sm:p-0'
                  >
                    <div className='col-span-2 flex flex-col gap-1 sm:col-span-1'>
                      <Label
                        htmlFor={`${formId}-${line.id}-item`}
                        className='text-sm text-muted-foreground sm:sr-only'
                      >
                        {t('uiReference.lineItem')}
                      </Label>
                      <Input
                        id={`${formId}-${line.id}-item`}
                        aria-invalid={Boolean(errors?.item)}
                        aria-label={
                          // The visible label is hidden from `sm` up; the row number keeps each field's name unique.
                          t('uiReference.lineField', {
                            field: t('uiReference.lineItem'),
                            line: index + 1,
                          })
                        }
                        {...form.register(`lines.${index}.item`, {
                          validate: (value) =>
                            !value.trim()
                              ? t('uiReference.lineItemRequired')
                              : value.trim().length > 200
                                ? t('uiReference.tooLong', { max: 200 })
                                : true,
                        })}
                      />
                      <FieldError errors={[errors?.item]} />
                    </div>
                    <div className='flex flex-col gap-1'>
                      <Label
                        htmlFor={`${formId}-${line.id}-quantity`}
                        className='text-sm text-muted-foreground sm:sr-only'
                      >
                        {t('uiReference.lineQuantity')}
                      </Label>
                      <Input
                        id={`${formId}-${line.id}-quantity`}
                        inputMode='decimal'
                        className='text-right tabular-nums'
                        aria-invalid={Boolean(errors?.quantity)}
                        aria-label={t('uiReference.lineField', {
                          field: t('uiReference.lineQuantity'),
                          line: index + 1,
                        })}
                        {...form.register(`lines.${index}.quantity`, {
                          validate: (value) =>
                            QUANTITY.test(value.trim()) && Number(value) > 0
                              ? true
                              : t('uiReference.lineQuantityInvalid'),
                        })}
                      />
                      <FieldError errors={[errors?.quantity]} />
                    </div>
                    <div className='flex flex-col gap-1'>
                      <Label
                        htmlFor={`${formId}-${line.id}-price`}
                        className='text-sm text-muted-foreground sm:sr-only'
                      >
                        {t('uiReference.lineUnitPrice')}
                      </Label>
                      <Input
                        id={`${formId}-${line.id}-price`}
                        inputMode='decimal'
                        className='text-right tabular-nums'
                        aria-invalid={Boolean(errors?.unitPrice)}
                        aria-label={t('uiReference.lineField', {
                          field: t('uiReference.lineUnitPrice'),
                          line: index + 1,
                        })}
                        {...form.register(`lines.${index}.unitPrice`, {
                          validate: (value) =>
                            PRICE.test(value.trim())
                              ? true
                              : t('uiReference.amountInvalid'),
                        })}
                      />
                      <FieldError errors={[errors?.unitPrice]} />
                    </div>
                    <p className='flex items-center justify-between gap-2 tabular-nums sm:h-9 sm:justify-end'>
                      <span className='text-sm text-muted-foreground sm:hidden'>
                        {t('uiReference.lineTotal')}
                      </span>
                      {lineTotal === null ? (
                        <span className='text-muted-foreground'>—</span>
                      ) : (
                        format.amount(lineTotal / 100)
                      )}
                    </p>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='justify-self-end'
                      aria-label={t('uiReference.removeLine', {
                        line: index + 1,
                      })}
                      onClick={() => lines.remove(index)}
                    >
                      <Trash2Icon aria-hidden='true' />
                    </Button>
                  </li>
                );
              })}
            </ol>
            <div>
              <Button
                variant='outline'
                disabled={lines.fields.length >= MAX_LINES}
                onClick={() =>
                  lines.append({ item: '', quantity: '1', unitPrice: '' })
                }
              >
                <PlusIcon aria-hidden='true' />
                {t('uiReference.addLine')}
              </Button>
            </div>
          </fieldset>
        </FeedbackForm>
      </CardContent>
      <CardFooter className='flex flex-wrap items-center justify-between gap-3 border-t'>
        <p className='flex items-baseline gap-2'>
          <span className='text-sm text-muted-foreground'>
            {t('uiReference.budgetTotal')}
          </span>
          <span className='text-lg font-semibold tabular-nums'>
            {total === null ? '—' : format.amount(total)}
          </span>
        </p>
        <PendingButton
          type='submit'
          form={formId}
          busy={submission.submitting}
          pendingLabel={t('uiReference.saving')}
          disabled={!session}
        >
          {t('uiReference.save')}
        </PendingButton>
      </CardFooter>
    </Card>
  );
}

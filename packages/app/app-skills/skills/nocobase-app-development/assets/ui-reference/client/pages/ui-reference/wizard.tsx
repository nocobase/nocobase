// Multi-step wizard pattern: when creating a record takes several steps of related fields, and people may stop half
// way and come back later.
// Uses RouteChildPage (covers the list) + PageHeader, a step indicator (an ordered list: done, current and upcoming
// steps from `sm` up; "Step 2 of 4" with a progress bar on a phone), one FeedbackForm whose fields are split by step and
// validated a step at a time, a review step with "Edit" per section, a server-side draft (Save draft, restored with an
// Alert and "Start over"), and a footer with Back (outline) and one primary: Next, or Create on the last step.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { CheckIcon } from 'lucide-react';
import { cn } from 'cn';
import { useId, useState, type ReactElement } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { DatePicker } from '#components/date-picker';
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '#components/ui/field';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Textarea } from '#components/ui/textarea';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import { formatDateOnly, parseDateOnly } from '#lib/date-only';
import { FieldList } from './fields.js';
import {
  INITIAL_STATUSES,
  draftScope,
  projectsScope,
  useProjectFormat,
  type Project,
  type ProjectStatus,
} from './model.js';
import { ProjectStatusBadge } from './status-badge.js';

/** Everything the wizard collects, as the form keeps it: text, with the amount parsed on create. */
interface WizardValues {
  name: string;
  owner: string;
  status: ProjectStatus;
  dueDate: string;
  amount: string;
  description: string;
}

interface Draft {
  step: number;
  values: Partial<Record<keyof WizardValues, string | null>>;
  updatedAt: string;
}

/** The steps in order, each with the fields it validates before Next. */
const STEPS = [
  { key: 'basics', fields: ['name', 'owner'] },
  { key: 'schedule', fields: ['status', 'dueDate', 'amount'] },
  { key: 'details', fields: ['description'] },
  { key: 'review', fields: [] },
] as const satisfies readonly {
  key: string;
  fields: readonly FieldPath<WizardValues>[];
}[];
const LAST = STEPS.length - 1;

const BLANK: WizardValues = {
  name: '',
  owner: '',
  status: 'planning',
  dueDate: '',
  amount: '',
  description: '',
};

/** A draft's values over the blank ones; anything the form would not accept is dropped. */
function fromDraft(draft: Draft): WizardValues {
  const text = (key: keyof WizardValues) => {
    const value = draft.values[key];
    return typeof value === 'string' ? value : '';
  };
  return {
    name: text('name'),
    owner: text('owner'),
    status:
      INITIAL_STATUSES.find((status) => status === text('status')) ??
      'planning',
    dueDate: text('dueDate'),
    amount: text('amount'),
    description: text('description'),
  };
}

export default function UiReferenceWizardPage(): ReactElement {
  const { t } = useTranslation();
  const request = useListData<{ data: Draft | null }>(draftScope, {
    scopes: [draftScope],
  });
  return (
    <RouteChildPage>
      <PageContainer>
        <PageHeader
          title={t('uiReference.wizardTitle')}
          description={t('uiReference.wizardDescription')}
        />
        {request.error ? (
          <Alert variant='destructive'>
            <AlertDescription className='flex flex-col items-start gap-2'>
              <p>{t('uiReference.draftLoadFailed')}</p>
              <Button variant='outline' onClick={request.reload}>
                {t('uiReference.retry')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : request.data ? (
          // Read once: a draft saved from this page does not remount the form.
          <Wizard draft={request.data.data} />
        ) : (
          <Loading label={t('uiReference.loading')} className='min-h-24' />
        )}
      </PageContainer>
    </RouteChildPage>
  );
}

function Wizard({ draft }: { readonly draft: Draft | null }): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const format = useProjectFormat();
  const api = useApiClient();
  const toaster = useToaster();
  const navigate = useNavigate();
  const { session } = useAuthentication();
  const formId = useId();
  const scope = `${session?.user.id}:uiReference:wizard`;
  const creation = useSubmission({ scope: `${scope}:create` });
  const drafting = useSubmission({ scope: `${scope}:draft` });
  // What is saved: the draft on the server, or nothing yet. Leaving with anything newer asks "Discard changes?".
  const [saved, setSaved] = useState(() => (draft ? fromDraft(draft) : BLANK));
  const [restoredAt, setRestoredAt] = useState(draft?.updatedAt);
  const [step, setStep] = useState(() =>
    Math.min(Math.max(draft?.step ?? 0, 0), LAST),
  );
  const form = useForm<WizardValues>({
    defaultValues: saved,
    shouldFocusError: false,
  });
  const [error, setError] = useState<unknown>();
  // A new project starts in an initial status; later ones are reached by its status flow.
  const statusItems = INITIAL_STATUSES.map((value) => ({
    value,
    label: format.status(value),
  }));
  const busy = creation.submitting || drafting.submitting;

  /** Next checks only the current step's fields; Back never checks. */
  const next = async () => {
    if (await form.trigger(STEPS[step].fields)) setStep(step + 1);
  };
  const saveDraft = async () => {
    try {
      const values = form.getValues();
      await drafting.run({ step, values }, (key, signal, input) =>
        api.request<{ data: Draft }>({
          path: draftScope,
          method: 'PUT',
          headers: { 'Idempotency-Key': key },
          signal,
          json: input,
        }),
      );
      setSaved(values);
      announceDataChange({ scopes: [draftScope] });
      toaster.show({ type: 'success', title: t('uiReference.draftSaved') });
    } catch {
      toaster.show({ type: 'error', title: t('uiReference.draftSaveFailed') });
    }
  };
  const startOver = async () => {
    try {
      await api.request({ path: draftScope, method: 'DELETE' });
      form.reset(BLANK);
      setSaved(BLANK);
      setRestoredAt(undefined);
      setStep(0);
    } catch {
      toaster.show({ type: 'error', title: t('uiReference.draftSaveFailed') });
    }
  };
  const create = async () => {
    setError(undefined);
    try {
      const result = await creation.run(
        form.getValues(),
        async (key, signal, input) => {
          // Every step again: a restored draft may hold values the steps never checked.
          for (const [index, { fields }] of STEPS.entries())
            if (!(await form.trigger(fields))) {
              setStep(index);
              return;
            }
          return api.request<{ data: Project }>({
            path: `${draftScope}/complete`,
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              name: input.name.trim(),
              status: input.status,
              owner: input.owner.trim() || null,
              dueDate: input.dueDate || null,
              amount: input.amount.trim() ? Number(input.amount) : null,
              description: input.description.trim() || null,
            },
          });
        },
      );
      if (!result) return;
      announceDataChange({ scopes: [projectsScope] });
      toaster.show({
        type: 'success',
        title: t('uiReference.created', { name: result.data.name }),
      });
      // On to the new project's page, in place of the wizard in the history.
      await navigate(`../${encodeURIComponent(result.data.id)}`, {
        replace: true,
      });
    } catch (failure) {
      setError(failure);
    }
  };

  const values = form.getValues();
  return (
    <div className='flex flex-col gap-6'>
      {restoredAt ? (
        <Alert>
          <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
            <p>
              {t('uiReference.draftRestored', {
                time: new Intl.DateTimeFormat(locale, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(restoredAt)),
              })}
            </p>
            <Button
              variant='outline'
              size='sm'
              disabled={busy}
              onClick={() => void startOver()}
            >
              {t('uiReference.startOver')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      <StepIndicator current={step} />
      <Card>
        <CardHeader>
          <CardTitle>{t(`uiReference.step_${STEPS[step].key}`)}</CardTitle>
          <CardDescription>
            {t(`uiReference.step_${STEPS[step].key}Hint`)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FeedbackForm
            id={formId}
            values={form.getValues}
            savedValues={saved}
            error={error}
            errorContent={
              creation.pending
                ? t('uiReference.saveUncertain')
                : error instanceof ApiClientError && error.status === 400
                  ? t('uiReference.saveFailed')
                  : undefined
            }
            validationErrors={form.formState.errors}
            submitting={creation.submitting}
            // Enter and the primary button both go forward: Next on a step, Create on the review.
            onSubmit={async (event) => {
              event.preventDefault();
              if (step < LAST) await next();
              else await create();
            }}
          >
            <fieldset disabled={busy}>
              {step === 0 ? (
                <FieldGroup>
                  <Controller
                    control={form.control}
                    name='name'
                    rules={{
                      validate: (value) =>
                        !value.trim()
                          ? t('uiReference.required')
                          : value.trim().length > 100
                            ? t('uiReference.tooLong', { max: 100 })
                            : true,
                    }}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`${formId}-name`}>
                          {t('uiReference.name')}
                          <span aria-hidden='true' className='text-destructive'>
                            *
                          </span>
                        </FieldLabel>
                        <Input
                          {...field}
                          id={`${formId}-name`}
                          aria-required='true'
                          aria-invalid={fieldState.invalid}
                        />
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name='owner'
                    rules={{
                      validate: (value) =>
                        value.trim().length > 100
                          ? t('uiReference.tooLong', { max: 100 })
                          : true,
                    }}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`${formId}-owner`}>
                          {t('uiReference.owner')}
                        </FieldLabel>
                        <Input
                          {...field}
                          id={`${formId}-owner`}
                          aria-invalid={fieldState.invalid}
                        />
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                </FieldGroup>
              ) : step === 1 ? (
                <FieldGroup>
                  <Controller
                    control={form.control}
                    name='status'
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor={`${formId}-status`}>
                          {t('uiReference.status')}
                        </FieldLabel>
                        <Select
                          items={statusItems}
                          value={field.value}
                          onValueChange={(value) => {
                            const status = INITIAL_STATUSES.find(
                              (item) => item === value,
                            );
                            if (status) field.onChange(status);
                          }}
                        >
                          <SelectTrigger
                            ref={field.ref}
                            id={`${formId}-status`}
                            onBlur={field.onBlur}
                            className='w-full sm:w-60'
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {statusItems.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                  {item.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name='dueDate'
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor={`${formId}-due-date`}>
                          {t('uiReference.dueDate')}
                        </FieldLabel>
                        <DatePicker
                          id={`${formId}-due-date`}
                          value={parseDateOnly(field.value)}
                          onChange={(date) =>
                            field.onChange(formatDateOnly(date))
                          }
                          clearable
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name='amount'
                    rules={{
                      validate: (value) =>
                        !value.trim() ||
                        /^\d{1,10}(\.\d{1,2})?$/u.test(value.trim())
                          ? true
                          : t('uiReference.amountInvalid'),
                    }}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`${formId}-amount`}>
                          {t('uiReference.amount')}
                        </FieldLabel>
                        <Input
                          {...field}
                          id={`${formId}-amount`}
                          inputMode='decimal'
                          aria-invalid={fieldState.invalid}
                          className='tabular-nums sm:w-60'
                        />
                        <FieldDescription>
                          {t('uiReference.amountHint')}
                        </FieldDescription>
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                </FieldGroup>
              ) : step === 2 ? (
                <Controller
                  control={form.control}
                  name='description'
                  rules={{
                    validate: (value) =>
                      value.trim().length > 2000
                        ? t('uiReference.tooLong', { max: 2000 })
                        : true,
                  }}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`${formId}-description`}>
                        {t('uiReference.descriptionField')}
                      </FieldLabel>
                      <Textarea
                        {...field}
                        id={`${formId}-description`}
                        rows={6}
                        aria-invalid={fieldState.invalid}
                      />
                      <FieldDescription>
                        {field.value.length} / 2000
                      </FieldDescription>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              ) : (
                // The review: every answer by step, each with a way back to change it.
                <div className='flex flex-col gap-6'>
                  {[
                    {
                      step: 0,
                      items: [
                        { label: t('uiReference.name'), value: values.name },
                        {
                          label: t('uiReference.owner'),
                          value: values.owner || null,
                        },
                      ],
                    },
                    {
                      step: 1,
                      items: [
                        {
                          label: t('uiReference.status'),
                          value: <ProjectStatusBadge status={values.status} />,
                        },
                        {
                          label: t('uiReference.dueDate'),
                          value: values.dueDate
                            ? format.date(values.dueDate)
                            : null,
                        },
                        {
                          label: t('uiReference.amount'),
                          value: values.amount.trim() ? (
                            <span className='tabular-nums'>
                              {format.amount(Number(values.amount))}
                            </span>
                          ) : null,
                        },
                      ],
                    },
                    {
                      step: 2,
                      items: [
                        {
                          label: t('uiReference.descriptionField'),
                          value: values.description || null,
                          wide: true,
                        },
                      ],
                    },
                  ].map((section) => (
                    <section
                      key={section.step}
                      className='flex flex-col gap-3 border-b pb-6 last:border-b-0 last:pb-0'
                    >
                      <div className='flex items-center justify-between gap-2'>
                        <h3 className='font-medium'>
                          {t(`uiReference.step_${STEPS[section.step].key}`)}
                        </h3>
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() => setStep(section.step)}
                        >
                          {t('uiReference.editAction')}
                        </Button>
                      </div>
                      <FieldList items={section.items} />
                    </section>
                  ))}
                </div>
              )}
            </fieldset>
          </FeedbackForm>
        </CardContent>
        {/* Save draft and Back are outline; the one primary goes forward (Next, then Create). */}
        <CardFooter className='flex flex-wrap items-center justify-between gap-2 border-t'>
          <PendingButton
            variant='outline'
            busy={drafting.submitting}
            disabled={busy || !session}
            pendingLabel={t('uiReference.saving')}
            onClick={() => void saveDraft()}
          >
            {t('uiReference.saveDraft')}
          </PendingButton>
          <div className='flex flex-wrap gap-2'>
            {step > 0 ? (
              <Button
                variant='outline'
                disabled={busy}
                onClick={() => setStep(step - 1)}
              >
                {t('uiReference.back')}
              </Button>
            ) : null}
            <PendingButton
              type='submit'
              form={formId}
              busy={creation.submitting}
              disabled={drafting.submitting || !session}
              pendingLabel={t('uiReference.saving')}
            >
              {t(step < LAST ? 'uiReference.next' : 'uiReference.createAction')}
            </PendingButton>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

/** Where the wizard is: every step from `sm` up, "Step 2 of 4" and a bar on a phone. */
function StepIndicator({
  current,
}: {
  readonly current: number;
}): ReactElement {
  const { t } = useTranslation();
  const label = (index: number) => t(`uiReference.step_${STEPS[index].key}`);
  return (
    <nav aria-label={t('uiReference.wizardSteps')}>
      <div className='flex flex-col gap-2 sm:hidden'>
        <p className='text-sm'>
          {t('uiReference.stepOf', {
            step: current + 1,
            total: STEPS.length,
          })}
          <span className='text-muted-foreground'> · {label(current)}</span>
        </p>
        <div className='grid grid-cols-4 gap-1' aria-hidden='true'>
          {STEPS.map((step, index) => (
            <span
              key={step.key}
              className={cn(
                'h-1.5 rounded-full',
                index <= current ? 'bg-primary' : 'bg-muted',
              )}
            />
          ))}
        </div>
      </div>
      <ol className='hidden gap-4 sm:flex'>
        {STEPS.map((step, index) => (
          <li
            key={step.key}
            aria-current={index === current ? 'step' : undefined}
            className='flex min-w-0 flex-1 items-center gap-2'
          >
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full border text-sm tabular-nums',
                index < current && 'border-primary text-primary',
                index === current &&
                  'border-primary font-medium text-primary ring-2 ring-ring/30',
                index > current && 'text-muted-foreground',
              )}
            >
              {index < current ? (
                <CheckIcon
                  className='size-4'
                  aria-label={t('uiReference.stepDone')}
                />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                'truncate text-sm',
                index === current ? 'font-medium' : 'text-muted-foreground',
              )}
            >
              {label(index)}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

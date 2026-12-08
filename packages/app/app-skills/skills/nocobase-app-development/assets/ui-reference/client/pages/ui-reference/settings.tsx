// Settings page pattern: when people change a module's options, grouped by topic.
// Uses RouteChildPage (covers the list; the shell shows the parent), PageHeader, one Card per topic with a title and
// a one-sentence description, each its own FeedbackForm sending only its own fields and saved by its own primary
// PendingButton at the Card's bottom right (each Card counts as its own view, L2/T4.2), Loading, #components/ui/*.
// Its read-only "Status flow" Card draws the allowed status changes with FlowDiagram: use FlowDiagram for any graph
// you build yourself (a flow, a dependency map) and LifecycleDiagram (status-flow.tsx) for one record's lifecycle,
// with its current status.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement, type ReactNode } from 'react';
import {
  Controller,
  useForm,
  type DefaultValues,
  type FieldErrors,
  type FieldValues,
} from 'react-hook-form';
import { FeedbackForm } from '#components/feedback-form';
import { FlowDiagram } from '#components/flow-diagram';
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
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import {
  INITIAL_STATUSES,
  PROJECT_STATUSES,
  PROJECT_TRANSITIONS,
  settingsScope,
  useProjectFormat,
} from './model.js';

interface ProjectSettings {
  defaultStatus: string;
  exportPrefix: string;
  defaultOwner: string | null;
}

export default function UiReferenceSettingsPage(): ReactElement {
  const { t } = useTranslation();
  const request = useListData<{ data: ProjectSettings }>(settingsScope, {
    scopes: [settingsScope],
  });
  const settings = request.error ? undefined : request.data?.data;
  return (
    <RouteChildPage>
      <PageContainer>
        <PageHeader
          title={t('uiReference.settingsTitle')}
          description={t('uiReference.settingsDescription')}
        />
        {request.error ? (
          <Alert variant='destructive'>
            <AlertDescription className='flex flex-col items-start gap-2'>
              <p>{t('uiReference.settingsLoadFailed')}</p>
              <Button variant='outline' onClick={request.reload}>
                {t('uiReference.retry')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : settings ? (
          <div className='flex max-w-2xl flex-col gap-6'>
            <DefaultsCard settings={settings} />
            <ExportsCard settings={settings} />
            <StatusFlowCard />
          </div>
        ) : (
          <Loading label={t('uiReference.loading')} className='min-h-24' />
        )}
      </PageContainer>
    </RouteChildPage>
  );
}

function DefaultsCard({
  settings,
}: {
  readonly settings: ProjectSettings;
}): ReactElement {
  const { t } = useTranslation();
  const formId = useId();
  const format = useProjectFormat();
  const { form, card } = useSettingsCard('defaults', {
    defaultStatus:
      INITIAL_STATUSES.find((status) => status === settings.defaultStatus) ??
      'planning',
    // Optional text starts as '' so its input stays controlled; the server stores '' as unset.
    defaultOwner: settings.defaultOwner ?? '',
  });
  const items = INITIAL_STATUSES.map((value) => ({
    value,
    label: format.status(value),
  }));
  return (
    <SettingsCard
      formId={formId}
      title={t('uiReference.defaultsCard')}
      description={t('uiReference.defaultsHint')}
      card={card}
    >
      <FieldGroup>
        <Controller
          control={form.control}
          name='defaultStatus'
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-status`}>
                {t('uiReference.defaultStatus')}
              </FieldLabel>
              <Select
                items={items}
                value={field.value}
                onValueChange={(value) => {
                  const next = INITIAL_STATUSES.find((item) => item === value);
                  if (next) field.onChange(next);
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
                    {items.map((item) => (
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
          name='defaultOwner'
          rules={{
            validate: (value) =>
              value.trim().length > 100
                ? t('uiReference.tooLong', { max: 100 })
                : true,
          }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={`${formId}-owner`}>
                {t('uiReference.defaultOwner')}
              </FieldLabel>
              <Input
                {...field}
                id={`${formId}-owner`}
                aria-invalid={fieldState.invalid}
                className='sm:w-60'
              />
              <FieldDescription>
                {t('uiReference.defaultOwnerHint')}
              </FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      </FieldGroup>
    </SettingsCard>
  );
}

/** The allowed status changes as a graph: read-only, so the Card has no form and no Save. */
function StatusFlowCard(): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('uiReference.statusFlowCard')}</CardTitle>
        <CardDescription>{t('uiReference.statusFlowHint')}</CardDescription>
      </CardHeader>
      <CardContent>
        <FlowDiagram
          ariaLabel={t('uiReference.statusFlowCard')}
          nodes={PROJECT_STATUSES.map((status) => ({
            id: status,
            label: format.status(status),
            kind: INITIAL_STATUSES.some((initial) => initial === status)
              ? 'initial'
              : status === 'done' || status === 'cancelled'
                ? 'final'
                : 'state',
          }))}
          edges={PROJECT_TRANSITIONS.flatMap((transition) =>
            transition.from.map((from) => ({
              id: `${transition.name}:${from}`,
              source: from,
              target: transition.to,
              label: format.transition(transition.name),
            })),
          )}
          direction='RIGHT'
          compact
          autoHeight
        />
      </CardContent>
    </Card>
  );
}

function ExportsCard({
  settings,
}: {
  readonly settings: ProjectSettings;
}): ReactElement {
  const { t } = useTranslation();
  const formId = useId();
  const { form, card } = useSettingsCard('exports', {
    exportPrefix: settings.exportPrefix,
  });
  return (
    <SettingsCard
      formId={formId}
      title={t('uiReference.exportsCard')}
      description={t('uiReference.exportsHint')}
      card={card}
    >
      <Controller
        control={form.control}
        name='exportPrefix'
        rules={{
          validate: (value) =>
            /^[a-z0-9-]{1,40}$/u.test(value.trim()) ||
            t('uiReference.exportPrefixInvalid'),
        }}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`${formId}-prefix`}>
              {t('uiReference.exportPrefix')}
              <span aria-hidden='true' className='text-destructive'>
                *
              </span>
            </FieldLabel>
            <Input
              {...field}
              id={`${formId}-prefix`}
              aria-required='true'
              aria-invalid={fieldState.invalid}
              className='sm:w-60'
            />
            <FieldDescription>
              {t('uiReference.exportPrefixHint')}
            </FieldDescription>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    </SettingsCard>
  );
}

/** What the card frame needs from its form. */
interface SettingsCardState {
  readonly values: () => FieldValues;
  readonly saved: FieldValues;
  readonly errors: FieldErrors;
  readonly error: unknown;
  readonly submitting: boolean;
  readonly save: () => Promise<void>;
}

/** One card's form and its save: only the card's own fields are sent, under the card's own operation key. */
function useSettingsCard<
  TValues extends FieldValues & Partial<ProjectSettings>,
>(name: string, initial: TValues) {
  const { t } = useTranslation();
  const api = useApiClient();
  const toaster = useToaster();
  const { session } = useAuthentication();
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:settings:${name}`,
  });
  // What is saved, as the form shows it; a successful save moves it forward.
  const [saved, setSaved] = useState(initial);
  const form = useForm<TValues>({
    defaultValues: initial as DefaultValues<TValues>,
    shouldFocusError: false,
  });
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
          return api.request<{ data: ProjectSettings }>({
            path: settingsScope,
            method: 'PATCH',
            headers: { 'Idempotency-Key': key },
            signal,
            json: input,
          });
        },
      );
      if (!result) return;
      const next = form.getValues();
      setSaved(next);
      form.reset(next);
      announceDataChange({ scopes: [settingsScope] });
      toaster.show({
        type: 'success',
        title: t('uiReference.settingsSaved'),
      });
    } catch (failure) {
      setError(failure);
    }
  };
  const card: SettingsCardState = {
    values: form.getValues,
    saved,
    errors: form.formState.errors,
    error,
    submitting: submission.submitting,
    save,
  };
  return { form, card };
}

function SettingsCard({
  formId,
  title,
  description,
  card,
  children,
}: {
  readonly formId: string;
  readonly title: string;
  readonly description: string;
  readonly card: SettingsCardState;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <FeedbackForm
          id={formId}
          values={card.values}
          savedValues={card.saved}
          error={card.error}
          errorContent={
            card.error && !(card.error instanceof ApiClientError)
              ? t('uiReference.settingsSaveFailed')
              : undefined
          }
          validationErrors={card.errors}
          submitting={card.submitting}
          onSubmit={async (event) => {
            event.preventDefault();
            await card.save();
          }}
        >
          <fieldset disabled={card.submitting}>{children}</fieldset>
        </FeedbackForm>
      </CardContent>
      {/* Each Card saves on its own and counts as its own view, so its Save may be primary (L2, T4.2). */}
      <CardFooter className='justify-end'>
        <PendingButton
          type='submit'
          form={formId}
          busy={card.submitting}
          pendingLabel={t('uiReference.saving')}
        >
          {t('uiReference.save')}
        </PendingButton>
      </CardFooter>
    </Card>
  );
}

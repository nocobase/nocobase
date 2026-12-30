import { useService } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CircleAlertIcon,
  CircleCheckIcon,
  ExternalLinkIcon,
  LinkIcon,
  ServerIcon,
} from 'lucide-react';
import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import type {
  AuthenticatorChoice,
  ConnectionMode,
  SettingValues,
  SourceDetail,
  SourceTypeView,
} from '../../../shared/contracts.js';
import { valueAt, withValue } from '../../../shared/values.js';
import { PendingButton } from '../../components/pending-button.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { useLoad, useUserSyncApi } from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { clientUserSyncSourceTypesToken } from '../../source-types.js';
import { ConnectionForm } from './connection-form.js';
import {
  ChoiceSelect,
  FormField,
  FormSection,
  SettingField,
  type Choice,
} from './fields.js';
import {
  filledSettings,
  missingSettings,
  type SourceFormProblems,
  type SourceFormValues,
} from './form-state.js';

/** The most sources one request returns. */
const SOURCE_NAMES = 100;

export interface SectionProps {
  readonly values: SourceFormValues;
  readonly type: SourceTypeView | undefined;
  readonly source: SourceDetail | undefined;
  readonly secrets: ReadonlySet<string>;
  readonly problems: SourceFormProblems;
  readonly disabled: boolean;
  /** Takes the new values and the paths they answer, whose problems are over. */
  readonly onChange: (
    change: Partial<SourceFormValues>,
    ...paths: readonly string[]
  ) => void;
}

/** Source and connection: the name, the kind of source and how it is reached. */
export function ConnectionSection({
  types,
  onTypeChange,
  onProblems,
  ...section
}: SectionProps & {
  readonly types: readonly SourceTypeView[];
  readonly onTypeChange: (type: SourceTypeView) => void;
  readonly onProblems: (problems: SourceFormProblems) => void;
}): ReactElement {
  const { values, type, source, problems, disabled, onChange } = section;
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const locked = source?.identityLocked ?? false;
  return (
    <FormSection title={t('form.connection')}>
      <FormField
        id='source-name'
        label={t('form.name')}
        required
        problem={problems.name}
      >
        <Input
          id='source-name'
          value={values.name}
          maxLength={100}
          autoComplete='off'
          aria-required
          disabled={disabled}
          aria-invalid={problems.name ? true : undefined}
          onChange={(event) => onChange({ name: event.target.value }, 'name')}
        />
      </FormField>
      <FormField
        id='source-type'
        label={t('form.type')}
        required
        hint={source ? t('form.typeFixed') : undefined}
        problem={problems.sourceType}
      >
        <ChoiceSelect
          id='source-type'
          options={types.map((item) => ({
            value: item.type,
            label: item.label,
          }))}
          value={values.sourceType}
          placeholder={t('form.choose')}
          disabled={disabled || !!source}
          aria-invalid={problems.sourceType ? true : undefined}
          onChange={(next) => {
            const chosen = types.find((item) => item.type === next);
            if (chosen && next !== values.sourceType) onTypeChange(chosen);
          }}
        />
      </FormField>
      {type?.supportsAuthenticator && type.supportsStandalone ? (
        <ModeField
          value={values.connectionMode}
          disabled={disabled || locked}
          hint={locked ? t('form.identityLocked') : undefined}
          problem={problems.connectionMode}
          onChange={(connectionMode) =>
            onChange({ connectionMode }, 'connectionMode', 'authenticator')
          }
        />
      ) : null}
      {!type ? null : values.connectionMode === 'authenticator' ? (
        <AuthenticatorField {...section} type={type} locked={locked} />
      ) : (
        <StandaloneFields
          {...section}
          type={type}
          locked={locked}
          onProblems={onProblems}
        />
      )}
    </FormSection>
  );
}

function ModeField({
  value,
  disabled,
  hint,
  problem,
  onChange,
}: {
  readonly value: ConnectionMode;
  readonly disabled: boolean;
  readonly hint?: string;
  readonly problem?: string;
  readonly onChange: (value: ConnectionMode) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const option = (mode: ConnectionMode, icon: ReactNode, badge?: string) => (
    <label
      className={`flex items-start gap-2.5 rounded-lg border p-3 has-data-checked:border-primary has-data-checked:bg-primary/5 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-primary ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
    >
      <RadioGroupItem value={mode} className='mt-0.5' />
      <span className='grid min-w-0 gap-1'>
        <span className='flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium'>
          {icon}
          {t(`mode.${mode}`)}
          {badge ? <StatusBadge tone='info'>{badge}</StatusBadge> : null}
        </span>
        <span className='text-xs text-muted-foreground'>
          {t(`mode.${mode}Hint`)}
        </span>
      </span>
    </label>
  );
  return (
    <FormField
      id='source-mode'
      label={t('form.mode')}
      hint={hint}
      problem={problem}
    >
      <RadioGroup
        id='source-mode'
        aria-labelledby='source-mode-label'
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as ConnectionMode)}
        className='gap-3 sm:grid-cols-2'
      >
        {option('authenticator', <LinkIcon />, t('mode.recommended'))}
        {option('standalone', <ServerIcon />)}
      </RadioGroup>
    </FormField>
  );
}

function AuthenticatorField({
  values,
  type,
  source,
  problems,
  disabled,
  locked,
  onChange,
}: SectionProps & {
  readonly type: SourceTypeView;
  readonly locked: boolean;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const userOf = ({ usedBySourceId }: AuthenticatorChoice) =>
    usedBySourceId === source?.id ? null : usedBySourceId;
  const users = type.authenticators.flatMap((item) => userOf(item) ?? []);
  const sources = useLoad(
    () => api.sources({ page: 1, pageSize: SOURCE_NAMES }),
    users.join('#'),
    users.length > 0,
  );
  const unavailable = (item: AuthenticatorChoice): string | undefined => {
    const user = userOf(item);
    if (!user) return undefined;
    const name = sources.data?.data.find(({ id }) => id === user)?.name;
    return name ? t('form.usedBy', { name }) : t('form.usedByAnother');
  };
  const available = type.authenticators.length > users.length;
  const missing =
    source?.problems.includes('authenticatorMissing') &&
    values.authenticator === source.authenticator;
  const problem =
    problems.authenticator ??
    (missing ? t('problem.authenticatorMissing') : undefined);
  const options: readonly Choice[] = [
    ...type.authenticators.map((item) => ({
      value: item.name,
      label: item.enabled
        ? item.label
        : t('form.disabledOption', { label: item.label }),
      unavailable: unavailable(item),
    })),
    // What was removed still says what the source used.
    ...(missing
      ? [
          {
            value: values.authenticator,
            label: source?.authenticatorLabel ?? values.authenticator,
          },
        ]
      : []),
  ];
  const hint = locked
    ? t('form.identityLocked')
    : available
      ? undefined
      : t(
          type.supportsStandalone
            ? 'form.addAuthenticatorOrStandalone'
            : 'form.addAuthenticator',
        );
  const link = (
    <Button
      variant='outline'
      nativeButton={false}
      className='w-fit max-w-full'
      render={
        <Link
          to='/settings/authentication'
          target='_blank'
          rel='noopener noreferrer'
        />
      }
    >
      <ExternalLinkIcon aria-hidden='true' />
      <span className='truncate'>
        {t(available ? 'form.manageAuthenticator' : 'form.goToAuth')}
      </span>
    </Button>
  );
  return (
    <FormField
      id='source-authenticator'
      label={t('form.authenticator')}
      required
      hint={hint}
      problem={problem}
    >
      <ChoiceSelect
        id='source-authenticator'
        options={options}
        value={values.authenticator}
        placeholder={t(
          available ? 'form.chooseAuthenticator' : 'form.noAuthenticator',
        )}
        disabled={disabled || locked || !options.length}
        aria-invalid={problem ? true : undefined}
        aria-describedby={hint ? 'source-authenticator-hint' : undefined}
        onChange={(authenticator) =>
          onChange({ authenticator }, 'authenticator')
        }
      />
      {link}
    </FormField>
  );
}

function StandaloneFields({
  values,
  type,
  source,
  secrets,
  problems,
  disabled,
  locked,
  onChange,
  onProblems,
}: SectionProps & {
  readonly type: SourceTypeView;
  readonly locked: boolean;
  readonly onProblems: (problems: SourceFormProblems) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const form = useService(clientUserSyncSourceTypesToken).get(
    type.type,
  )?.connectionForm;
  const paths = type.connectionFields.map(({ path }) => path);
  return (
    <>
      {form ? (
        <ConnectionForm
          loader={form}
          value={values.connection}
          disabled={disabled}
          fields={type.connectionFields}
          problems={Object.fromEntries(
            paths.flatMap((path) => {
              const problem = problems[`connection.${path}`];
              return problem ? [[path, problem]] : [];
            }),
          )}
          savedSecrets={paths.filter((path) =>
            secrets.has(`connection.${path}`),
          )}
          lockedFields={Object.fromEntries(
            locked
              ? type.identityFields.map((path) => [
                  path,
                  t('form.identityLocked'),
                ])
              : [],
          )}
          onChange={(connection) =>
            onChange(
              { connection },
              ...paths
                .filter(
                  (path) =>
                    valueAt(connection, path) !==
                    valueAt(values.connection, path),
                )
                .map((path) => `connection.${path}`),
            )
          }
        />
      ) : (
        type.connectionFields.map((field) => {
          const path = `connection.${field.path}`;
          const fixed = locked && type.identityFields.includes(field.path);
          return (
            <SettingField
              key={path}
              id={`source-${path}`}
              field={field}
              value={valueAt(values.connection, field.path)}
              disabled={disabled || fixed}
              lockedHint={fixed ? t('form.identityLocked') : undefined}
              problem={problems[path]}
              secretSaved={secrets.has(path)}
              onChange={(value) =>
                onChange(
                  {
                    connection: withValue(values.connection, field.path, value),
                  },
                  path,
                )
              }
            />
          );
        })
      )}
      {type.canTest ? (
        <ConnectionTest
          // Another connection has not been tested.
          key={JSON.stringify(values.connection)}
          connection={values.connection}
          type={type}
          sourceId={source?.id}
          disabled={disabled}
          missing={() =>
            Object.fromEntries(
              Object.entries(missingSettings(t, values, type, secrets)).filter(
                ([path]) => path.startsWith('connection.'),
              ),
            )
          }
          onProblems={onProblems}
        />
      ) : null}
    </>
  );
}

function ConnectionTest({
  connection,
  type,
  sourceId,
  disabled,
  missing,
  onProblems,
}: {
  readonly connection: SettingValues;
  readonly type: SourceTypeView;
  readonly sourceId: string | undefined;
  readonly disabled: boolean;
  readonly missing: () => SourceFormProblems;
  readonly onProblems: (problems: SourceFormProblems) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ readonly error?: string }>();
  const mounted = useRef(true);
  const run = async () => {
    const incomplete = missing();
    if (Object.keys(incomplete).length) return onProblems(incomplete);
    setTesting(true);
    setResult(undefined);
    try {
      await api.testConnection({
        sourceType: type.type,
        connection: filledSettings(type.connectionFields, connection),
        ...(sourceId ? { sourceId } : {}),
      });
      setResult({});
    } catch (error) {
      if (!mounted.current) return;
      const failure = describeError(error);
      const message = failure.message ?? t(failure.key);
      if (failure.paths.length)
        onProblems(
          Object.fromEntries(failure.paths.map((path) => [path, message])),
        );
      else setResult({ error: message });
    } finally {
      setTesting(false);
    }
  };
  return (
    // On a phone a result too long for the space beside the button goes below it.
    <div
      className='flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap'
      ref={(node) => {
        mounted.current = node !== null;
      }}
    >
      <PendingButton
        type='button'
        variant='outline'
        busy={testing}
        pendingLabel={t('test.running')}
        disabled={disabled}
        onClick={() => void run()}
      >
        {t('test.action')}
      </PendingButton>
      <div role='status' className='min-w-0 text-sm wrap-anywhere'>
        {!result ? null : result.error ? (
          <span className='flex items-start gap-1.5 text-destructive'>
            <CircleAlertIcon
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0'
            />
            <span className='min-w-0'>{result.error}</span>
          </span>
        ) : (
          <span className='flex items-start gap-1.5 text-(--status-success)'>
            <CircleCheckIcon
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0'
            />
            {t('test.succeeded')}
          </span>
        )}
      </div>
    </div>
  );
}

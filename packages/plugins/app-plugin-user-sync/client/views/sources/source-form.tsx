import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { CircleAlertIcon } from 'lucide-react';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import type {
  DefaultsPreview,
  SourceDetail,
  SourceTypeView,
} from '../../../shared/contracts.js';
import { valueAt, withValue } from '../../../shared/values.js';
import { useDiscardGuard } from '../../components/confirm.js';
import { Loading } from '../../components/loading.js';
import { PendingButton } from '../../components/pending-button.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import {
  useLoad,
  useUserSyncApi,
  type Loaded,
  type SourceTypePage,
} from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { ConnectionSection, type SectionProps } from './connection-section.js';
import {
  filledSettings,
  missingSettings,
  newSource,
  savedSecrets,
  savedSource,
  shownOptions,
  showsProblem,
  sourceInput,
  withType,
  type SourceFormProblems,
  type SourceFormValues,
} from './form-state.js';
import { IgnoredSection } from './ignored-section.js';
import {
  DepartmentsSection,
  OptionsSection,
  UsersSection,
} from './scope-sections.js';
import { useSourcesContext } from './shared.js';

/** The large drawer width. */
const DRAWER = 'sm:max-w-3xl';
/** How long typing pauses before the defaults of a connection are asked for. */
const DEFAULTS_DELAY_MS = 500;

/** Shows what appears above the part of the form that is scrolled to. */
const reveal = (node: HTMLElement | null): void => {
  node?.scrollIntoView({ block: 'nearest' });
};

/** Adds a source (`new`) or edits one (`:sourceId`). */
export function SourceForm(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { sourceId } = useParams();
  const api = useUserSyncApi();
  const types = useLoad(() => api.sourceTypes(), 'sourceTypes');
  const source = useLoad(
    () => api.source(sourceId!),
    `source#${sourceId}`,
    !!sourceId,
  );
  const title = t(sourceId ? 'form.editTitle' : 'form.addTitle');

  // An authenticator is added in another tab; it can be chosen on return.
  const { reload } = types;
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') reload();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [reload]);

  if (types.data && (!sourceId || source.data)) {
    if (source.data?.problems.includes('pluginDisabled'))
      return (
        <ClosedDrawer title={title}>{t('form.pluginDisabled')}</ClosedDrawer>
      );
    if (!sourceId && types.data.data.length === 0)
      return <ClosedDrawer title={title}>{t('empty.title')}</ClosedDrawer>;
    return (
      <SourceEditor
        key={sourceId ?? '$new'}
        title={title}
        types={types.data}
        source={source.data}
      />
    );
  }
  const failed: Loaded<unknown> | undefined = source.error
    ? source
    : types.error
      ? types
      : undefined;
  if (failed && !failed.loading) {
    const failure = describeError(failed.error);
    return (
      <ClosedDrawer
        title={title}
        onRetry={failure.status === 404 ? undefined : failed.reload}
      >
        {failure.message ??
          t(failure.status === 403 ? failure.key : 'form.loadFailed')}
      </ClosedDrawer>
    );
  }
  return (
    <RouteDrawer title={title} className={DRAWER}>
      <Loading className='min-h-40' />
    </RouteDrawer>
  );
}

/** Says why there is nothing to edit; it can only be closed. */
function ClosedDrawer({
  title,
  children,
  onRetry,
}: {
  readonly title: string;
  readonly children: string;
  readonly onRetry?: () => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <RouteDrawer
      title={title}
      className={DRAWER}
      footer={
        <>
          {onRetry ? (
            <Button variant='outline' onClick={onRetry}>
              {t('listFeedback.retry')}
            </Button>
          ) : null}
          <CloseButton label={t('actions.close')} />
        </>
      }
    >
      <Alert>
        <CircleAlertIcon />
        <AlertDescription>{children}</AlertDescription>
      </Alert>
    </RouteDrawer>
  );
}

function CloseButton({
  label,
  disabled,
}: {
  readonly label: string;
  readonly disabled?: boolean;
}): ReactElement {
  const { close } = useRouteOverlay();
  return (
    <Button variant='outline' disabled={disabled} onClick={() => void close()}>
      {label}
    </Button>
  );
}

function SourceEditor({
  title,
  types,
  source,
}: {
  readonly title: string;
  readonly types: SourceTypePage;
  readonly source: SourceDetail | undefined;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const { reload, storeWritable, writing } = useSourcesContext();
  const formRef = useRef<HTMLDivElement>(null);

  const [saved, setSaved] = useState(() =>
    source
      ? savedSource(
          source,
          types.data.find(({ type }) => type === source.sourceType),
        )
      : newSource(types.data, types.meta.departmentsAvailable),
  );
  const [values, setValues] = useState(saved);
  const [problems, setProblems] = useState<SourceFormProblems>({});
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState<'save' | 'start'>();
  const type = types.data.find((item) => item.type === values.sourceType);
  const secrets = savedSecrets(source, type);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  const guard = useDiscardGuard(dirty, !!pending);

  const solved = (paths: readonly string[]) =>
    setProblems((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([path]) => !paths.includes(path)),
      ),
    );

  const defaults = useDefaults({
    values,
    type,
    source,
    onDefaults: (apply, paths) => {
      setValues(apply);
      solved(paths);
      // They are no input of the administrator, so leaving a new source does not ask about them. A saved one is only
      // given them for another directory, which is a change.
      if (!source) setSaved(apply);
    },
  });

  const fail = (next: SourceFormProblems) => {
    setProblems(next);
    setError(
      Object.entries(next).find(
        ([path]) =>
          !showsProblem(path, values, type, types.meta.departmentsAvailable),
      )?.[1],
    );
    // The first problem in the form's order, once it is shown.
    requestAnimationFrame(() => {
      const field = formRef.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      );
      field?.focus();
      // Its message is below it, where the footer would cover that of the last field.
      field?.parentElement?.scrollIntoView({ block: 'nearest' });
    });
  };
  const change: SectionProps['onChange'] = (next, ...paths) => {
    setValues((current) => {
      const changed = { ...current, ...next };
      // Back at the saved directory, the scope is the saved one again.
      const back =
        source &&
        (next.connectionMode ?? next.authenticator) !== undefined &&
        changed.connectionMode === source.connectionMode &&
        changed.authenticator === (source.authenticator ?? '');
      return back
        ? { ...changed, options: savedSource(source, type).options }
        : changed;
    });
    if (next.options)
      defaults.keep(paths.map((path) => path.slice('options.'.length)));
    solved(paths);
  };

  const save = async (then: 'save' | 'start') => {
    setError(undefined);
    const missing = missingSettings(t, values, type, secrets);
    if (!type || Object.keys(missing).length) return fail(missing);
    setProblems({});
    setPending(then);
    try {
      const input = sourceInput(values, type);
      let id = source?.id;
      if (source) {
        const { sourceType: _fixed, ...changes } = input;
        await api.updateSource(source.id, {
          ...changes,
          version: source.version,
        });
      } else ({ id } = await api.createSource(input));
      toaster.show({
        type: 'success',
        title: t(source ? 'form.saved' : 'form.added', { name: input.name }),
      });
      reload();
      void navigate(
        {
          pathname: then === 'start' ? `../${id}/sync` : '..',
          search: location.search,
        },
        { relative: 'path', replace: true },
      );
    } catch (failure) {
      const { message, key, paths } = describeError(failure);
      const text = message ?? t(key);
      if (paths.length)
        fail(Object.fromEntries(paths.map((path) => [path, text])));
      else setError(text);
    } finally {
      setPending(undefined);
    }
  };

  const options = shownOptions(type, values);
  const section: SectionProps = {
    values,
    type,
    source,
    secrets,
    problems,
    disabled: !!pending || !storeWritable,
    onChange: change,
  };
  return (
    <RouteDrawer
      title={title}
      className={DRAWER}
      beforeClose={() => !pending}
      footer={
        <>
          <CloseButton
            label={t(storeWritable ? 'common.cancel' : 'actions.close')}
            disabled={!!pending}
          />
          {storeWritable ? (
            <PendingButton
              variant={source ? 'default' : 'outline'}
              busy={pending === 'save'}
              pendingLabel={t('form.saving')}
              disabled={!!pending || (!!source && !dirty)}
              onClick={() => void save('save')}
            >
              {t(source ? 'form.save' : 'form.saveOnly')}
            </PendingButton>
          ) : null}
          {storeWritable && !source ? (
            <PendingButton
              busy={pending === 'start'}
              pendingLabel={t('form.saving')}
              disabled={
                !!pending ||
                !!writing ||
                !(values.users.enabled || values.departments.enabled)
              }
              onClick={() => void save('start')}
            >
              {t('form.saveAndStart')}
            </PendingButton>
          ) : null}
        </>
      }
    >
      <div ref={formRef} className='space-y-4'>
        {error ? (
          <Alert ref={reveal} variant='destructive'>
            <CircleAlertIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {storeWritable ? null : (
          <Alert>
            <CircleAlertIcon />
            <AlertDescription>{t('sources.readOnly')}</AlertDescription>
          </Alert>
        )}
        <ConnectionSection
          {...section}
          types={types.data}
          onTypeChange={(next) => {
            setValues((current) => withType(current, next));
            setProblems(({ name }): SourceFormProblems =>
              name ? { name } : {},
            );
          }}
          onProblems={fail}
        />
        {defaults.error ? (
          <Alert variant='destructive'>
            <CircleAlertIcon />
            <AlertDescription>{defaults.error}</AlertDescription>
          </Alert>
        ) : null}
        {options.length ? (
          <OptionsSection
            {...section}
            fields={options}
            secretDefaults={defaults.secrets}
          />
        ) : null}
        <UsersSection {...section} />
        <DepartmentsSection
          {...section}
          available={types.meta.departmentsAvailable}
        />
        {source?.ignoredCount ? <IgnoredSection sourceId={source.id} /> : null}
      </div>
      {guard.element}
    </RouteDrawer>
  );
}

/**
 * Fills in the scope a source starts with, such as the base DN of the chosen authenticator. What the administrator
 * entered, and what was saved, is kept until another authenticator or connection mode is chosen.
 */
function useDefaults({
  values,
  type,
  source,
  onDefaults,
}: {
  readonly values: SourceFormValues;
  readonly type: SourceTypeView | undefined;
  readonly source: SourceDetail | undefined;
  readonly onDefaults: (
    apply: (values: SourceFormValues) => SourceFormValues,
    /** The settings that got a value, such as `options.baseDn`. */
    filled: readonly string[],
  ) => void;
}): {
  /** Marks options the administrator entered. */
  readonly keep: (paths: readonly string[]) => void;
  /** Secret options with a default, which has to be entered. */
  readonly secrets: readonly string[];
  readonly error?: string;
} {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const standalone = values.connectionMode === 'standalone';
  const directory = [
    values.sourceType,
    values.connectionMode,
    standalone ? '' : values.authenticator,
  ].join('#');
  const connection =
    standalone && type
      ? filledSettings(type.connectionFields, values.connection)
      : undefined;
  const key =
    type?.optionFields.length && (standalone || values.authenticator)
      ? JSON.stringify([directory, connection])
      : undefined;
  const [answer, setAnswer] = useState<{
    readonly key: string;
    readonly secrets: readonly string[];
    readonly error?: string;
  }>();
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [initialDirectory] = useState(source ? directory : undefined);
  const kept = useRef<{ directory: string; paths: Set<string> }>(null);
  /** The options not to replace, which start over with another directory. */
  const keptPaths = (): Set<string> => {
    if (kept.current?.directory !== directory)
      kept.current = {
        directory,
        paths: new Set(
          directory === initialDirectory
            ? type?.optionFields.map(({ path }) => path)
            : undefined,
        ),
      };
    return kept.current.paths;
  };
  // The saved settings are what the form shows; defaults are for another directory.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [initialKey] = useState(source ? key : undefined);

  const load = useEffectEvent((): Promise<DefaultsPreview> =>
    api.previewDefaults(values.sourceType, {
      ...(standalone
        ? { connection }
        : { authenticator: values.authenticator }),
      ...(source ? { sourceId: source.id } : {}),
    }),
  );
  const receive = useEffectEvent(({ options }: DefaultsPreview) => {
    const paths = keptPaths();
    const fields = (type?.optionFields ?? []).filter(
      ({ path, secret }) => !secret && !paths.has(path),
    );
    onDefaults(
      (current) => ({
        ...current,
        options: fields.reduce(
          (next, { path }) => withValue(next, path, valueAt(options, path)),
          current.options,
        ),
      }),
      fields
        .map(({ path }) => path)
        .filter((path) => valueAt(options, path))
        .map((path) => `options.${path}`),
    );
  });
  const refuse = useEffectEvent((error: unknown): string | undefined => {
    // Half of a connection has no defaults yet; an authenticator that lacks a setting has to be completed first.
    if (standalone) return undefined;
    const failure = describeError(error);
    return failure.message ?? t(failure.key);
  });
  useEffect(() => {
    if (key === undefined || key === initialKey) return;
    let active = true;
    const timer = setTimeout(
      () => {
        load().then(
          (preview) => {
            if (!active) return;
            receive(preview);
            setAnswer({ key, secrets: preview.secretFields });
          },
          (error: unknown) => {
            if (active) setAnswer({ key, secrets: [], error: refuse(error) });
          },
        );
      },
      standalone ? DEFAULTS_DELAY_MS : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, initialKey, standalone]);
  const current = answer?.key === key ? answer : undefined;
  return {
    keep: (paths) => {
      const known = keptPaths();
      for (const path of paths) known.add(path);
    },
    secrets: current?.secrets ?? [],
    ...(current?.error ? { error: current.error } : {}),
  };
}

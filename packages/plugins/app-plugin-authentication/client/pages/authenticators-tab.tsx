import { ApiClientError, useService, useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

import { RowActions } from '../components/row-actions.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Spinner } from '../components/ui/spinner.js';
import {
  refusalMessage,
  showChange,
  useAuthenticatorApi,
  useAuthenticatorList,
  type AuthenticatorView,
} from '../settings/authenticators.js';
import {
  useSignInEntries,
  useUpdateAuthenticationSettings,
} from '../settings/data.js';
import { authenticationClientSettingsToken } from '../tokens.js';
import {
  PasswordSettings,
  ReadOnlyNotice,
  type SettingsTabProps,
} from './authentication-settings-page-content.js';
import { Notice } from './authenticator-fields.js';
import { AuthenticatorForm } from './authenticator-form.js';
import {
  authenticatorItems,
  authenticatorTitle,
  itemKeyOf,
  itemOf,
  providerOf,
  type AuthenticatorItem,
} from './authenticator-items.js';
import {
  CreatePane,
  ImmediateSwitch,
  ItemIcon,
  MethodPane,
  PaneHeader,
  ProviderPane,
  SwitchRow,
} from './authenticator-panes.js';
import { translated, useCreateChoices } from './authenticator-choices.js';
import { ConfirmDialog } from './confirm-dialog.js';
import { useAuthenticationTranslation } from './i18n.js';
import { canEditSettings } from './settings-form.js';
import { SettingsLoadError, SourceBadge } from './shared.js';
import { providerEntries } from './sign-in-entries.js';
import {
  NEW_ITEM,
  PASSWORD_ITEM,
  type AuthenticationSettingsPageState,
} from './use-authentication-settings-page.js';

const STATUS_DOTS: Readonly<Record<AuthenticatorItem['status'], string>> = {
  active: 'bg-(--status-success)',
  disabled: 'border border-muted-foreground',
  error: 'bg-(--status-warning)',
};
const STATUS_TEXTS = {
  active: 'enabled',
  disabled: 'disabled',
  error: 'error',
} as const;

/** The authenticator an item turns on and off and deletes. */
function authenticatorOf(
  item: AuthenticatorItem,
): AuthenticatorView | undefined {
  return item.kind === 'password' || item.kind === 'provider'
    ? undefined
    : item.authenticator;
}

/**
 * Every way to sign in or to call the API: the list on the left, and the chosen one's settings on the right, where it
 * is also added. Turning one on or off applies at once, apart from what is being changed in its form.
 */
export function AuthenticatorsTab({
  settings,
  place,
  show,
  open,
  staysOnItem,
  onSaved = () => undefined,
  onReload = () => undefined,
  reloading = false,
}: SettingsTabProps &
  Pick<
    AuthenticationSettingsPageState,
    'place' | 'show' | 'open' | 'staysOnItem'
  >): ReactElement {
  const { t } = useAuthenticationTranslation();
  const list = useAuthenticatorList();
  const signIn = useSignInEntries();
  const declared = useService(authenticationClientSettingsToken);
  const api = useAuthenticatorApi();
  const update = useUpdateAuthenticationSettings();
  const toaster = useToaster();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<AuthenticatorView>();
  const { data: authenticators = [], meta } = list.data ?? {};
  const choices = useCreateChoices(meta);

  const editable = canEditSettings(settings);
  const listEditable =
    meta !== undefined &&
    meta.configuration.canConfigure &&
    meta.configuration.storeEnabled;
  const addable =
    listEditable && choices.types.length + choices.placeholders.length > 0;
  const items = authenticatorItems(settings, authenticators);
  const wanted = place.item ?? PASSWORD_ITEM;
  const creating = wanted === NEW_ITEM && addable;
  const selected = creating ? undefined : itemOf(items, wanted);
  const selectedKey = selected?.key;
  // What the address names is gone, such as after deleting it: back to the first item.
  const gone =
    !creating && !selected && list.data !== undefined && !list.isFetching;
  const showRef = useRef(show);
  useEffect(() => {
    showRef.current = show;
  });
  useEffect(() => {
    if (gone) showRef.current(PASSWORD_ITEM, 'rules');
  }, [gone]);

  const authBase =
    settings.app.authBaseUrl ??
    `${window.location.origin}${settings.app.authBasePath}`;
  const signInPage = providerEntries(
    settings.methods,
    declared.signInButtons,
    declared.signInMethods,
    signIn.data?.map(({ name, provider }) => provider ?? name),
  );

  const titleOf = (item: AuthenticatorItem): string => {
    switch (item.kind) {
      case 'password':
        return t('authenticatorUi.password.title');
      case 'commandLine':
        return t('settings.methods.device.title');
      case 'method':
        return translated(t, item.method.title);
      case 'provider':
        return item.provider.name;
      case 'authenticator':
        return typeName(item.authenticator);
    }
  };
  const typeName = (authenticator: AuthenticatorView): string =>
    authenticatorTitle(
      authenticator,
      meta?.authenticatorTypes.find(({ type }) => type === authenticator.type),
    );
  /** What tells items of one title apart: the authenticator's name, or what configures it. */
  const identifierOf = (item: AuthenticatorItem): string =>
    item.kind === 'password'
      ? 'email-password'
      : item.kind === 'provider'
        ? item.provider.id
        : item.kind === 'commandLine'
          ? (item.authenticator?.name ?? 'device')
          : item.kind === 'method'
            ? (item.authenticator?.name ?? item.method.id)
            : item.authenticator.name;
  /** The type in the list, where the title is not the type already. */
  const typeOf = (item: AuthenticatorItem): string | undefined =>
    item.kind === 'authenticator' &&
    titleOf(item) !== item.authenticator.typeLabel
      ? item.authenticator.typeLabel
      : undefined;

  const reload = (): void => {
    list.refetch();
    onReload();
    signIn.refetch();
  };
  const failed = (cause: unknown, fallback: string): void => {
    toaster.show({ type: 'error', title: refusalMessage(cause, fallback) });
    if (
      cause instanceof ApiClientError &&
      cause.reason === 'CONFIG_REVISION_CONFLICT'
    )
      reload();
  };
  const run = async (
    action: () => Promise<void>,
    fallback: string,
  ): Promise<void> => {
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      failed(cause, fallback);
    } finally {
      setBusy(false);
    }
  };
  const toggled = (name: string, enabled: boolean): string =>
    t(`authenticatorUi.${enabled ? 'turnedOn' : 'turnedOff'}`, { name });
  const togglePassword = (name: string, enabled: boolean): Promise<void> =>
    run(
      async () => {
        const saved = await update({
          revision: settings.configuration?.revision ?? '',
          passwordSignIn: enabled,
        });
        showChange(toaster, toggled(name, enabled), {
          takesEffect: 'now',
          shadowed: [],
          status: null,
          ...(saved.change.takesEffect === 'now'
            ? {}
            : { hint: saved.change.hint }),
        });
        onSaved(saved.settings);
        list.refetch();
      },
      t('authenticatorUi.toggleFailed', { name }),
    );
  const toggleAuthenticator = (
    authenticator: AuthenticatorView,
    name: string,
    enabled: boolean,
  ): Promise<void> =>
    run(
      async () => {
        const change = await api.update(authenticator.name, {
          revision: meta?.configuration.revision ?? '',
          enabled,
        });
        showChange(toaster, toggled(name, enabled), change);
        reload();
      },
      t('authenticatorUi.toggleFailed', { name }),
    );
  const remove = (authenticator: AuthenticatorView): Promise<void> => {
    const name = typeName(authenticator);
    return run(
      async () => {
        const change = await api.remove(
          authenticator.name,
          meta?.configuration.revision ?? '',
        );
        showChange(toaster, t('authenticatorUi.remove.done', { name }), change);
        reload();
      },
      t('authenticatorUi.remove.failed', { name }),
    );
  };

  const canToggle = (authenticator: AuthenticatorView | undefined): boolean =>
    listEditable && !authenticator?.readonlyFields.includes('enabled');
  // A change is saved over what was read last, so the next one waits for the reading after the previous one.
  const waiting = busy || reloading || list.isFetching;

  /** The state of an item and how to change it, for the menu and for the switch above its settings. */
  const switchOf = (item: AuthenticatorItem) => {
    const name = titleOf(item);
    if (item.kind === 'password')
      return {
        name,
        checked: settings.password.enabled.value,
        disabled: !editable || settings.password.enabled.editable !== true,
        onChange: (enabled: boolean) => void togglePassword(name, enabled),
      };
    const authenticator = authenticatorOf(item);
    return authenticator
      ? {
          name,
          checked: authenticator.enabled,
          disabled: !canToggle(authenticator),
          onChange: (enabled: boolean) =>
            void toggleAuthenticator(authenticator, name, enabled),
        }
      : undefined;
  };

  const actions = (item: AuthenticatorItem): ReactElement | null => {
    const toggle = switchOf(item);
    const authenticator = authenticatorOf(item);
    const usedBy = authenticator?.usedBy.map(({ label }) => label).join(', ');
    return (
      <RowActions
        label={t('authenticatorUi.actionsFor', { name: titleOf(item) })}
        actions={[
          (item.kind === 'password' ? editable : listEditable) &&
            toggle && {
              key: 'toggle',
              label: t(
                `authenticatorUi.${toggle.checked ? 'turnOff' : 'turnOn'}`,
              ),
              disabled: toggle.disabled || waiting,
              onClick: () => toggle.onChange(!toggle.checked),
            },
          listEditable &&
            authenticator?.deletable && {
              key: 'delete',
              label: usedBy ? (
                <span className='grid max-w-56'>
                  {t('authenticatorUi.remove.action')}
                  <span className='text-xs whitespace-normal'>
                    {t('authenticatorUi.usedBy', { names: usedBy })}
                  </span>
                </span>
              ) : (
                t('authenticatorUi.remove.action')
              ),
              destructive: true,
              disabled: Boolean(usedBy) || waiting,
              onClick: () => setDeleting(authenticator),
            },
        ]}
      />
    );
  };

  const formProps = {
    names: authenticators.map(({ name }) => name),
    reloading: list.isFetching || busy,
    authBase,
    onConflict: reload,
  };
  const formOf = (
    authenticator: AuthenticatorView,
    title: string,
  ): ReactNode => {
    const type = meta?.authenticatorTypes.find(
      (candidate) => candidate.type === authenticator.type,
    );
    return meta && type ? (
      <AuthenticatorForm
        key={authenticator.name}
        {...formProps}
        type={type}
        authenticator={authenticator}
        title={title}
        configuration={meta.configuration}
        onSaved={reload}
      />
    ) : null;
  };

  const settingsOf = (item: AuthenticatorItem): ReactNode => {
    const title = titleOf(item);
    switch (item.kind) {
      case 'password': {
        const { username } = item;
        return (
          <>
            {settings.password.enabled.value ? null : (
              <Notice tone='info'>{t('authenticatorUi.password.off')}</Notice>
            )}
            <PasswordSettings
              settings={settings}
              section={place.section}
              onSection={(section) => show(PASSWORD_ITEM, section)}
              onReveal={open}
              staysOnItem={staysOnItem}
              rules={
                username ? (
                  <SwitchRow
                    label={t('authenticatorUi.password.username')}
                    hint={t('authenticatorUi.password.usernameHint')}
                    checked={username.enabled}
                    disabled={!canToggle(username) || waiting}
                    onChange={(enabled) =>
                      void toggleAuthenticator(
                        username,
                        t('authenticatorUi.password.username'),
                        enabled,
                      )
                    }
                  />
                ) : null
              }
              onSaved={(saved) => {
                onSaved(saved);
                list.refetch();
              }}
              onReload={reload}
              reloading={reloading || busy}
            />
          </>
        );
      }
      case 'commandLine': {
        const { authenticator, bearer, method } = item;
        return (
          <>
            {bearer ? (
              <SwitchRow
                label={t('authenticatorUi.commandLine.bearer')}
                hint={t('authenticatorUi.commandLine.bearerHint')}
                checked={bearer.enabled}
                disabled={!canToggle(bearer) || waiting}
                onChange={(enabled) =>
                  void toggleAuthenticator(
                    bearer,
                    t('authenticatorUi.commandLine.bearer'),
                    enabled,
                  )
                }
              />
            ) : null}
            {authenticator ? (
              formOf(authenticator, title)
            ) : list.data ? (
              <Notice tone='info'>
                {t('authenticatorUi.inCode', {
                  path: method?.config ?? 'auth.plugins',
                })}
              </Notice>
            ) : null}
          </>
        );
      }
      case 'method':
        return (
          <>
            <MethodPane item={item} />
            {item.authenticator ? formOf(item.authenticator, title) : null}
          </>
        );
      case 'authenticator':
        return formOf(item.authenticator, title);
      case 'provider':
        return <ProviderPane item={item} authBase={authBase} />;
    }
  };

  const descriptionOf = (item: AuthenticatorItem): string | undefined =>
    item.kind === 'password'
      ? t('settings.methods.password.description')
      : item.kind === 'commandLine'
        ? t('settings.methods.device.description')
        : item.kind === 'method'
          ? translated(t, item.method.description)
          : item.kind === 'authenticator'
            ? item.authenticator.typeLabel
            : t('authenticatorUi.columns.config', { path: item.path });

  /** What to know about an item before its settings: why it is not used, and where the sign-in page leaves it out. */
  const noticesOf = (item: AuthenticatorItem): ReactNode => {
    const authenticator = authenticatorOf(item);
    const hidden =
      item.status === 'active' &&
      (item.kind === 'method'
        ? signInPage.notRendered.some(({ id }) => id === item.method.id)
        : item.kind === 'provider'
          ? signInPage.withoutButton.includes(item.provider.id)
          : item.kind === 'authenticator' &&
            signInPage.withoutButton.includes(providerOf(item.authenticator)));
    return (
      <>
        {authenticator?.diagnostic ? (
          <Notice tone='warning'>{authenticator.diagnostic}</Notice>
        ) : null}
        {hidden ? (
          <Notice tone='info'>{t('authenticatorUi.notOnPage')}</Notice>
        ) : null}
      </>
    );
  };

  const paneOf = (item: AuthenticatorItem): ReactElement => {
    const toggle = switchOf(item);
    const authenticator = authenticatorOf(item);
    const origin = settings.password.enabled.origin;
    return (
      <>
        <PaneHeader
          icon={<ItemIcon item={item} />}
          title={titleOf(item)}
          identifier={identifierOf(item)}
          description={descriptionOf(item)}
        >
          {toggle ? (
            <ImmediateSwitch
              name={toggle.name}
              checked={toggle.checked}
              disabled={toggle.disabled}
              busy={waiting}
              onChange={toggle.onChange}
            />
          ) : null}
        </PaneHeader>
        {item.kind === 'password' &&
        editable &&
        settings.password.enabled.editable !== true ? (
          <p className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
            {t('settings.form.readOnlyFrom')}
            <SourceBadge origin={origin} />
          </p>
        ) : null}
        {authenticator ? (
          <dl className='flex flex-wrap items-center gap-x-6 gap-y-2 text-sm'>
            <Fact label={t('settings.columns.source')}>
              <SourceBadge origin={{ source: authenticator.source }} />
            </Fact>
            {authenticator.linkedAccountCount ? (
              <Fact label={t('authenticatorUi.linkedAccounts')}>
                {authenticator.linkedAccountCount}
              </Fact>
            ) : null}
            {authenticator.usedBy.length ? (
              <Fact label={t('authenticatorUi.usedByLabel')}>
                {authenticator.usedBy.map(({ label }) => label).join(', ')}
              </Fact>
            ) : null}
          </dl>
        ) : null}
        {noticesOf(item)}
        {settingsOf(item)}
      </>
    );
  };

  if (list.isPending)
    return (
      <div className='flex justify-center py-12'>
        <Spinner />
      </div>
    );
  const pane =
    creating && meta ? (
      <CreatePane
        {...formProps}
        meta={meta}
        onCancel={() => show(PASSWORD_ITEM)}
        onSaved={(saved) => {
          reload();
          show(itemKeyOf(saved));
        }}
      />
    ) : selected ? (
      paneOf(selected)
    ) : list.data ? (
      <div className='flex justify-center py-12'>
        <Spinner />
      </div>
    ) : null;
  const addLabel = t('authenticatorUi.form.addTitle');
  return (
    <>
      <ReadOnlyNotice settings={settings} />
      {list.data ? null : (
        <SettingsLoadError
          message={t('authenticatorUi.listFailed')}
          retrying={list.isFetching}
          onRetry={list.refetch}
        />
      )}
      <div className='grid min-w-0 rounded-lg border bg-card text-card-foreground lg:grid-cols-[16rem_minmax(0,1fr)]'>
        {/* On a phone the items are a select above the settings, so the settings stay in view. */}
        <aside
          aria-label={t('settings.tabs.authenticators')}
          className='flex min-w-0 flex-col gap-2 border-b p-3 lg:border-r lg:border-b-0'
        >
          <div className='flex min-w-0 items-center gap-2'>
            <h2 className='hidden min-w-0 flex-1 items-center gap-2 px-3 text-sm font-semibold lg:flex'>
              {t('settings.tabs.authenticators')}
              <Badge variant='secondary'>{items.length}</Badge>
            </h2>
            <div className='min-w-0 flex-1 lg:hidden'>
              <Select
                items={items.map((item) => ({
                  value: item.key,
                  label: titleOf(item),
                }))}
                value={selectedKey ?? null}
                onValueChange={(value) => {
                  if (typeof value === 'string') show(value);
                }}
              >
                <SelectTrigger
                  aria-label={t('settings.tabs.authenticators')}
                  className='w-full'
                >
                  <SelectValue placeholder={creating ? addLabel : undefined} />
                </SelectTrigger>
                <SelectContent>
                  {items.map((item) => (
                    <SelectItem key={item.key} value={item.key}>
                      {titleOf(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {addable ? (
              <Button
                variant='outline'
                size='icon-sm'
                aria-label={addLabel}
                aria-pressed={creating}
                title={addLabel}
                onClick={() => {
                  if (!creating) show(NEW_ITEM);
                }}
              >
                <PlusIcon />
              </Button>
            ) : null}
            {selected ? (
              <div className='lg:hidden'>{actions(selected)}</div>
            ) : null}
          </div>
          <nav className='hidden flex-col gap-0.5 overflow-y-auto lg:flex lg:max-h-[calc(100svh-14rem)]'>
            {items.map((item) => {
              const current = selectedKey === item.key;
              const type = typeOf(item);
              return (
                <div
                  key={item.key}
                  data-testid={`authenticator-item-${item.key}`}
                  className={cn(
                    'flex items-center gap-1 rounded-md pr-1 hover:bg-accent has-focus-visible:bg-accent has-aria-expanded:bg-accent',
                    current && 'bg-accent',
                  )}
                >
                  <Link
                    to={{ search: `?item=${encodeURIComponent(item.key)}` }}
                    aria-current={current ? 'page' : undefined}
                    className={cn(
                      'flex min-w-0 flex-1 items-center gap-2 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      current && 'font-medium',
                    )}
                  >
                    <span
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        STATUS_DOTS[item.status],
                      )}
                      title={t(`settings.status.${STATUS_TEXTS[item.status]}`)}
                    />
                    <ItemIcon item={item} className='size-4 shrink-0' />
                    <span className='grid min-w-0 flex-1 gap-0.5'>
                      <span className='block truncate' title={titleOf(item)}>
                        {titleOf(item)}
                      </span>
                      <span className='flex min-w-0 items-center gap-2 text-xs font-normal text-muted-foreground'>
                        <span
                          className={cn(
                            'truncate font-mono',
                            type ? 'max-w-2/3 shrink-0' : 'min-w-0',
                          )}
                          title={identifierOf(item)}
                        >
                          {identifierOf(item)}
                        </span>
                        {type ? (
                          <span className='min-w-0 truncate' title={type}>
                            {type}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className='sr-only'>
                      {t(`settings.status.${STATUS_TEXTS[item.status]}`)}
                    </span>
                  </Link>
                  {actions(item)}
                </div>
              );
            })}
          </nav>
        </aside>
        <section
          key={creating ? NEW_ITEM : selectedKey}
          aria-label={
            creating ? addLabel : selected ? titleOf(selected) : undefined
          }
          className='grid min-w-0 grid-cols-1 content-start gap-5 p-4 lg:p-6'
        >
          {pane}
        </section>
      </div>
      <ConfirmDialog
        open={deleting !== undefined}
        title={t('authenticatorUi.remove.title', {
          name: deleting ? typeName(deleting) : '',
        })}
        description={
          deleting?.linkedAccountCount
            ? t('authenticatorUi.remove.linked', {
                total: deleting.linkedAccountCount,
              })
            : t('authenticatorUi.remove.description')
        }
        action={t('authenticatorUi.remove.action')}
        onCancel={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) void remove(deleting);
          setDeleting(undefined);
        }}
      />
    </>
  );
}

/** One short fact about an authenticator, beside the others. */
function Fact({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='flex items-center gap-2'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

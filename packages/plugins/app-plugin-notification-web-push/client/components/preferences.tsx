import {
  ApiClientError,
  errorToastOptions,
  useToaster,
} from '@nocobase/app-client';
import { NotificationMethodStatus } from '@nocobase/app-plugin-notification/client';
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  BellIcon,
  InfoIcon,
  LaptopIcon,
  LoaderCircleIcon,
  SmartphoneIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Skeleton } from './ui/skeleton.js';
import { Switch } from './ui/switch.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog.js';
import {
  defaultDeviceName,
  permissionChanged,
  registerWorker,
  subscribeDevice,
  unsubscribeDevice,
  verifyDevice,
  workerReady,
  type PushDevice,
} from '../browser.js';
import { usePush, type PushBlocker } from './use-push.js';

const NAMESPACE = '@nocobase/app-plugin-notification-web-push';

const errorMessages = new Map([
  ['PUSH_ENDPOINT', 'push.endpoint'],
  ['PUSH_OWNED', 'push.owned'],
  ['PUSH_UNAVAILABLE', 'push.unavailable'],
  ['PUSH_MISSING', 'push.expired'],
  ['PUSH_PAUSED', 'push.testPaused'],
  ['PUSH_EXPIRED', 'push.expired'],
  ['PUSH_LIMITED', 'push.testLimited'],
  ['PUSH_NETWORK', 'push.testNetwork'],
  ['PUSH_GATEWAY_AUTH', 'push.testGatewayAuth'],
  ['PUSH_GATEWAY_LIMITED', 'push.testGatewayLimited'],
  ['PUSH_GATEWAY', 'push.testGateway'],
  ['PUSH_DEVICE_LIMIT_REACHED', 'push.deviceLimit'],
]);

/** What each device row is doing, so one row's work never locks another. */
type RowWork = 'test' | 'toggle' | 'remove';

const isPhone = (name: string) =>
  /iPhone|iPad|iPod|Android|Mobile/iu.test(name);

const pillClass = 'rounded-full border px-2 py-0.5 text-xs font-medium';

function BlockerAlert({
  blocker,
  onRecheck,
}: {
  readonly blocker: PushBlocker;
  readonly onRecheck: () => void;
}): ReactElement {
  const { t } = useTranslation(NAMESPACE);
  return (
    <Alert className='border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 *:data-[slot=alert-description]:text-amber-800/90 dark:*:data-[slot=alert-description]:text-amber-300/90'>
      {blocker === 'unconfigured' ? <InfoIcon /> : <TriangleAlertIcon />}
      <AlertTitle>{t(`push.blocked.${blocker}.title`)}</AlertTitle>
      <AlertDescription>
        <p>{t(`push.blocked.${blocker}.hint`)}</p>
        {blocker === 'denied' ? (
          <Button
            size='sm'
            variant='outline'
            className='mt-2'
            onClick={onRecheck}
          >
            {t('push.recheck')}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

/** The person's browser push devices, and turning push on for this one. */
export function PushPreferences(): ReactElement {
  const { api, base, userId, devices, key, blocker, current, registered } =
    usePush();
  const { locale } = useAppLocale();
  const { t } = useTranslation(NAMESPACE);
  const toaster = useToaster();
  const placeholder = defaultDeviceName();
  const [name, setName] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [work, setWork] = useState<Readonly<Record<string, RowWork>>>({});
  const [remove, setRemove] = useState<PushDevice | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const thisDevice = devices.data?.find((device) => device.id === current);
  // A browser already on may hold a subscription for an earlier server key, none at all, or one whose save never
  // reached the server: renew this device in place. This never adds a device; only the form below does.
  useEffect(() => {
    if (!thisDevice || !key.data || blocker) return;
    let cancelled = false;
    void verifyDevice(api, {
      base,
      userId,
      deviceId: thisDevice.id,
      publicKey: key.data,
      name: thisDevice.name,
      locale,
    })
      .then((contacted) => {
        if (contacted && !cancelled) void devices.refetch();
      })
      .catch(() => {
        // The next visit checks again; the device list stays as it is.
      });
    return () => {
      cancelled = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Check once per device and key, not on every list refetch.
  }, [thisDevice?.id, key.data, blocker, base, userId]);
  const setRow = (id: string, value: RowWork | null) =>
    setWork(({ [id]: _, ...rest }) =>
      value ? { ...rest, [id]: value } : rest,
    );
  function showFailure(error: unknown, fallback = 'push.failed') {
    const message =
      error instanceof ApiClientError
        ? errorMessages.get(error.reason ?? '')
        : undefined;
    toaster.show({
      ...errorToastOptions(error),
      type: 'error',
      title: t(message ?? fallback),
    });
  }
  async function act(
    id: string,
    kind: RowWork,
    run: () => Promise<void>,
    message: string,
    fallback?: string,
  ): Promise<boolean> {
    setRow(id, kind);
    try {
      await run();
      await devices.refetch();
      toaster.show({ type: 'success', title: t(message) });
      return true;
    } catch (error) {
      showFailure(error, fallback);
      if (
        error instanceof ApiClientError &&
        (error.reason === 'PUSH_EXPIRED' || error.reason === 'PUSH_MISSING')
      )
        await devices.refetch();
      return false;
    } finally {
      setRow(id, null);
    }
  }
  async function subscribe(event: FormEvent) {
    event.preventDefault();
    if (subscribing) return;
    // Permission is requested directly from this submission, before any network work (required on iOS).
    setSubscribing(true);
    let fallback = 'push.browserFailed';
    try {
      const permission = await Notification.requestPermission();
      permissionChanged();
      if (permission !== 'granted') return;
      const registration = await registerWorker(base);
      await workerReady();
      fallback = 'push.failed';
      await subscribeDevice(api, registration, {
        base,
        userId,
        // A device removed elsewhere is no longer this browser's, so the form adds one instead of replacing it.
        replaces: registered ? current : null,
        publicKey: key.data!,
        name: name.trim() || placeholder,
        locale,
      });
      await devices.refetch();
      setName('');
      toaster.show({ type: 'success', title: t('push.subscribed') });
    } catch (error) {
      showFailure(
        error,
        error instanceof ApiClientError && error.reason === 'INVALID_INPUT'
          ? 'push.invalid'
          : fallback,
      );
    } finally {
      setSubscribing(false);
    }
  }
  const total = devices.data?.length ?? 0;
  const active = devices.data?.filter((device) => device.enabled).length ?? 0;
  const loading = devices.isPending || key.isPending;
  const failed = devices.isError || key.isError;
  const date = (value: string) => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? value
      : parsed.toLocaleDateString(locale);
  };
  return (
    <section
      aria-labelledby='push-settings-title'
      className='overflow-hidden rounded-xl border bg-card text-sm text-card-foreground'
    >
      <header className='flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3'>
        <div className='min-w-0 space-y-0.5'>
          <h2
            id='push-settings-title'
            ref={titleRef}
            tabIndex={-1}
            className='flex items-center gap-2 text-base font-semibold outline-none'
          >
            <BellIcon aria-hidden className='size-4' />
            {t('push.title')}
          </h2>
          <p className='text-xs text-muted-foreground'>
            {t('push.description')}
          </p>
        </div>
        {total ? (
          <span className={`${pillClass} text-muted-foreground`}>
            {t('push.deviceCount', { total, active })}
          </span>
        ) : null}
      </header>
      {loading ? (
        <div className='p-4'>
          <Skeleton className='h-14 w-full' />
        </div>
      ) : failed ? (
        <div className='p-4'>
          <Alert variant='destructive'>
            <AlertDescription>
              <p>{t('push.loadingFailed')}</p>
              <Button
                size='sm'
                variant='outline'
                className='mt-2'
                onClick={() => {
                  void devices.refetch();
                  void key.refetch();
                }}
              >
                {t('push.retry')}
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <>
          {blocker ? (
            <div className='px-4 pt-4 pb-1'>
              <BlockerAlert blocker={blocker} onRecheck={permissionChanged} />
            </div>
          ) : !registered ? (
            <form
              onSubmit={(event) => void subscribe(event)}
              className='flex flex-wrap items-center gap-2 border-b bg-muted/40 px-4 py-3'
            >
              <Input
                aria-label={t('push.name')}
                className='max-w-xs flex-[1_1_12rem] bg-background'
                maxLength={100}
                placeholder={placeholder}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Button type='submit' disabled={subscribing}>
                {subscribing ? (
                  <LoaderCircleIcon
                    data-icon='inline-start'
                    className='animate-spin'
                    aria-hidden
                  />
                ) : (
                  <BellIcon data-icon='inline-start' aria-hidden />
                )}
                {t('push.subscribe')}
              </Button>
              <span className='text-xs text-muted-foreground'>
                {t('push.nameHint')}
              </span>
            </form>
          ) : null}
          {devices.data.length ? (
            <ul className='divide-y'>
              {devices.data.map((device) => {
                const busy = work[device.id];
                const Icon = isPhone(device.name) ? SmartphoneIcon : LaptopIcon;
                return (
                  <li
                    key={device.id}
                    className='grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto]'
                  >
                    <span className='flex size-9 items-center justify-center rounded-lg border'>
                      <Icon aria-hidden className='size-4' />
                    </span>
                    <div className='min-w-0'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <span className='truncate font-semibold'>
                          {device.name}
                        </span>
                        {device.id === current ? (
                          <span
                            className={`${pillClass} border-primary/30 bg-primary/10 text-primary`}
                          >
                            {t('push.current')}
                          </span>
                        ) : null}
                        <span
                          className={
                            device.enabled
                              ? `${pillClass} border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`
                              : `${pillClass} text-muted-foreground`
                          }
                        >
                          {t(device.enabled ? 'push.active' : 'push.paused')}
                        </span>
                      </div>
                      <p className='text-xs text-muted-foreground'>
                        {t('push.subscribedAt', {
                          date: date(device.createdAt),
                        })}
                      </p>
                    </div>
                    <div className='col-start-2 flex flex-wrap items-center gap-2 sm:col-start-auto'>
                      <Button
                        size='sm'
                        variant='outline'
                        disabled={!device.enabled || !!busy}
                        title={
                          device.enabled ? undefined : t('push.testPaused')
                        }
                        onClick={() =>
                          void act(
                            device.id,
                            'test',
                            async () => {
                              await api.request({
                                method: 'POST',
                                path: `webPush/subscriptions/${encodeURIComponent(device.id)}/test`,
                              });
                            },
                            'push.testSent',
                            'push.testGateway',
                          )
                        }
                      >
                        {busy === 'test' ? (
                          <LoaderCircleIcon
                            data-icon='inline-start'
                            className='animate-spin'
                            aria-hidden
                          />
                        ) : null}
                        {t('push.test')}
                      </Button>
                      <Switch
                        aria-label={t(
                          device.enabled ? 'push.pause' : 'push.resume',
                        )}
                        title={t(device.enabled ? 'push.pause' : 'push.resume')}
                        aria-busy={busy === 'toggle' || undefined}
                        checked={device.enabled}
                        disabled={!!busy}
                        onCheckedChange={(enabled) =>
                          void act(
                            device.id,
                            'toggle',
                            async () => {
                              await api.request({
                                method: 'PATCH',
                                path: `webPush/subscriptions/${encodeURIComponent(device.id)}`,
                                json: { enabled },
                              });
                              window.dispatchEvent(
                                new Event('nocobase:push-device'),
                              );
                            },
                            'push.saved',
                          )
                        }
                      />
                      <Button
                        size='sm'
                        variant='ghost'
                        className='text-destructive'
                        disabled={!!busy}
                        onClick={() => setRemove(device)}
                      >
                        {t('push.remove')}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : blocker === 'unconfigured' ? (
            <div className='pb-3' />
          ) : (
            <div role='status' className='space-y-1 px-4 py-6 text-center'>
              <p className='font-medium'>{t('push.empty')}</p>
              <p className='text-muted-foreground'>
                {t(blocker ? 'push.emptyBlocked' : 'push.emptyHint')}
              </p>
            </div>
          )}
        </>
      )}
      <AlertDialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!open) setRemove(null);
        }}
      >
        <AlertDialogContent finalFocus={() => titleRef.current}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('push.removeTitle', { name: remove?.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('push.removeHint')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('push.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={!!remove && work[remove.id] === 'remove'}
              onClick={(event) => {
                event.preventDefault();
                const device = remove;
                if (!device) return;
                void act(
                  device.id,
                  'remove',
                  async () => {
                    if (device.id === current)
                      await unsubscribeDevice(api, base, userId);
                    else
                      await api.request({
                        method: 'DELETE',
                        path: `webPush/subscriptions/${encodeURIComponent(device.id)}`,
                      });
                  },
                  'push.removed',
                ).then((removed) => {
                  if (removed)
                    setRemove((open) => (open?.id === device.id ? null : open));
                });
              }}
            >
              {remove && work[remove.id] === 'remove' ? (
                <LoaderCircleIcon
                  data-icon='inline-start'
                  className='animate-spin'
                  aria-hidden
                />
              ) : null}
              {t('push.remove')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** The browser push tile at the top of Personal settings › Notifications. */
export function PushMethodStatus(): ReactElement {
  const { devices, blocker, current } = usePush();
  const { t } = useTranslation(NAMESPACE);
  if (blocker === 'unconfigured')
    return (
      <NotificationMethodStatus
        value={t('push.status.unavailable')}
        detail={t('push.status.unavailableDetail')}
        tone='muted'
      />
    );
  if (blocker === 'denied' || blocker === 'unsupported')
    return (
      <NotificationMethodStatus
        value={t(`push.status.${blocker}`)}
        detail={t('push.status.otherDevices')}
        tone='warning'
      />
    );
  const enabled = devices.data?.filter((device) => device.enabled) ?? [];
  const active = enabled.length;
  // A paused device is registered but not among the enabled ones counted above.
  const here = enabled.some((device) => device.id === current);
  return (
    <NotificationMethodStatus
      value={
        devices.isPending
          ? '…'
          : active
            ? t('push.status.active', { n: active })
            : t('push.status.none')
      }
      detail={t(here ? 'push.status.thisDevice' : 'push.status.notThisDevice')}
    />
  );
}

/** Under the browser push column of the preference table: whether this browser can receive it. */
export function PushColumnNote(): ReactElement | null {
  const { blocker } = usePush();
  const { t } = useTranslation(NAMESPACE);
  return blocker && blocker !== 'unconfigured' ? (
    <span className='text-amber-700 dark:text-amber-400'>
      {t('push.status.notOnThisBrowser')}
    </span>
  ) : null;
}

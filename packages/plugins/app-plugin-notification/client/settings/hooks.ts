import { useApiClient } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { notificationAccess } from '../../shared/access.js';
import { requestFailure, type RequestFailure } from '../text.js';
import {
  notificationSettingsApi,
  type NotificationSettingsApi,
} from './api.js';

/** The channels and what the page needs to show them, as `GET /notifications/channels` answers. */
export type ChannelsData = Awaited<
  ReturnType<NotificationSettingsApi['channels']>
>;

/** Whether channels can be added on the page: the viewer may, the configuration lets them, and a type is addable. */
export function canAddChannel(data: ChannelsData | undefined): boolean {
  const configuration = data?.meta.configuration;
  return Boolean(
    configuration?.canConfigure &&
    configuration.storeEnabled &&
    configuration.channelsWritable &&
    data?.meta.channelTypes?.some((type) => type.addable),
  );
}

/** Whether the page offers the guide to `config.yml` instead: nothing can be saved here at all. */
export function offersChannelGuide(data: ChannelsData | undefined): boolean {
  return Boolean(data) && !data?.meta.configuration?.storeEnabled;
}

export function useSettingsApi(): NotificationSettingsApi {
  const api = useApiClient();
  return useMemo(() => notificationSettingsApi(api), [api]);
}

/** Whether the viewer may send tests and retry deliveries. */
export function useCanManageNotifications(): boolean {
  return useCan(notificationAccess('manage')).can;
}

export type Loaded<T> =
  | { readonly state: 'loading' }
  | {
      readonly state: 'error';
      readonly error: RequestFailure;
      /** The same request is being sent again; its failure stays until that settles. */
      readonly retrying?: boolean;
    }
  | { readonly state: 'ready'; readonly data: T };

/**
 * Loads `load()` once per `key`, with a way to load it again. While it loads again for the same `key`, the last result
 * or failure stays, so a reload does not blank what is shown; the third value tells whether the latest load is still
 * running.
 */
export function useLoaded<T>(
  load: () => Promise<T>,
  key: string,
): readonly [Loaded<T>, () => void, boolean] {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    readonly key: string;
    readonly base: string;
    readonly value: Loaded<T>;
  }>();
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  const id = `${key}#${revision}`;
  // `load` reads only what `key` names, so the latest one is used without reloading when it changes identity.
  const loadRef = useRef(load);
  useLayoutEffect(() => {
    loadRef.current = load;
  });
  useEffect(() => {
    let current = true;
    loadRef.current().then(
      (data) => {
        if (current)
          setResult({
            key: id,
            base: id.slice(0, id.lastIndexOf('#')),
            value: { state: 'ready', data },
          });
      },
      (cause: unknown) => {
        if (current)
          setResult({
            key: id,
            base: id.slice(0, id.lastIndexOf('#')),
            value: { state: 'error', error: requestFailure(cause) },
          });
      },
    );
    return () => {
      current = false;
    };
  }, [id]);
  const loading = result?.key !== id;
  const value: Loaded<T> =
    result?.base !== key
      ? { state: 'loading' }
      : loading && result.value.state === 'error'
        ? { ...result.value, retrying: true }
        : result.value;
  return [value, reload, loading] as const;
}

/** Tells `onLoadingChange` whether `loading`, and that nothing loads any more once the component unmounts. */
export function useReportLoading(
  onLoadingChange: ((loading: boolean) => void) | undefined,
  loading: boolean,
): void {
  useEffect(() => {
    onLoadingChange?.(loading);
  }, [onLoadingChange, loading]);
  useEffect(() => () => onLoadingChange?.(false), [onLoadingChange]);
}

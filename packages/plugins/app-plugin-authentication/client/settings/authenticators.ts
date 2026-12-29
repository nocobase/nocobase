import {
  ApiClientError,
  useApiClient,
  type useToaster,
} from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import type {
  AuthenticatorChange,
  AuthenticatorCreateInput,
  AuthenticatorListMeta,
  AuthenticatorTestInput,
  AuthenticatorTestOutcome,
  AuthenticatorUpdateInput,
  AuthenticatorView,
} from '../../shared/authenticators.js';
import { forgetPasswordResetCapability } from '../password-reset-capability.js';
import { useAnswer, type AnswerQuery } from './data.js';

export type {
  AuthenticatorChange,
  AuthenticatorFieldView,
  AuthenticatorListMeta,
  AuthenticatorTypeView,
  AuthenticatorView,
} from '../../shared/authenticators.js';

const PATH = 'authentication/settings/authenticators';

export interface AuthenticatorList {
  readonly data: readonly AuthenticatorView[];
  readonly meta: AuthenticatorListMeta;
}

/** `GET /api/authentication/settings/authenticators`: the authenticators and the types that can be added. */
export function useAuthenticatorList(): AnswerQuery<AuthenticatorList> {
  return useAnswer<AuthenticatorList>(PATH, useLocale().locale);
}

export interface AuthenticatorApi {
  /** The configuration's revision as it is now, to save over a change that was just made. */
  readonly revision: () => Promise<string>;
  readonly create: (
    input: AuthenticatorCreateInput,
  ) => Promise<AuthenticatorChange>;
  readonly update: (
    name: string,
    input: AuthenticatorUpdateInput,
  ) => Promise<AuthenticatorChange>;
  readonly remove: (
    name: string,
    revision: string,
  ) => Promise<AuthenticatorChange>;
  readonly test: (
    name: string,
    input: AuthenticatorTestInput,
  ) => Promise<AuthenticatorTestOutcome>;
}

/** Changes and tests authenticators. */
export function useAuthenticatorApi(): AuthenticatorApi {
  const api = useApiClient();
  return useMemo(() => {
    const send = <TData>(
      method: 'POST' | 'PATCH' | 'DELETE',
      path: string,
      json?: unknown,
    ): Promise<TData> =>
      api
        .request<{ readonly data: TData }>({
          path,
          method,
          ...(json === undefined ? {} : { json }),
        })
        .then(({ data }) => {
          // It tells for how long a device can be trusted, which a change may have moved.
          forgetPasswordResetCapability(api);
          return data;
        });
    const at = (name: string) => `${PATH}/${encodeURIComponent(name)}`;
    return {
      revision: () =>
        api
          .request<AuthenticatorList>({ path: PATH })
          .then(({ meta }) => meta.configuration.revision),
      create: (input) => send('POST', PATH, input),
      update: (name, input) => send('PATCH', at(name), input),
      remove: (name, revision) =>
        send(
          'DELETE',
          `${at(name)}?${new URLSearchParams({ revision }).toString()}`,
        ),
      test: (name, input) => send('POST', `${at(name)}/test`, input),
    };
  }, [api]);
}

/** What a change of how accounts are recognized reaches. */
export interface IdentityChangeImpact {
  readonly linkedAccountCount: number;
  /** The names of the sync sources that use the authenticator. */
  readonly syncSources: readonly string[];
}

/** What a refused change has to be confirmed for, or `undefined` for any other failure. */
export function identityChangeImpact(
  cause: unknown,
): IdentityChangeImpact | undefined {
  if (
    !(cause instanceof ApiClientError) ||
    cause.reason !== 'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED'
  )
    return undefined;
  const metadata = Object(Reflect.get(errorOf(cause), 'metadata')) as object;
  const count: unknown = Reflect.get(metadata, 'linkedAccountCount');
  const usedBy: unknown = Reflect.get(metadata, 'usedBy');
  return {
    linkedAccountCount: typeof count === 'number' ? count : 0,
    syncSources: (Array.isArray(usedBy) ? (usedBy as unknown[]) : [])
      .map((source) => Reflect.get(Object(source), 'label') as unknown)
      .filter((label): label is string => typeof label === 'string'),
  };
}

/** What a refusal says, in the person's language, or `fallback` when the server gave no reason of its own. */
export function refusalMessage(cause: unknown, fallback: string): string {
  if (!(cause instanceof ApiClientError)) return fallback;
  const localized: unknown = Reflect.get(
    Object(Reflect.get(errorOf(cause), 'localizedMessage')),
    'message',
  );
  const reasons: unknown = Reflect.get(
    Object(Reflect.get(errorOf(cause), 'metadata')),
    'paths',
  );
  const message =
    typeof localized === 'string' && localized.trim()
      ? localized
      : cause.status < 500 && cause.message
        ? cause.message
        : fallback;
  const details = (Array.isArray(reasons) ? (reasons as unknown[]) : [])
    .map((reason) => Reflect.get(Object(reason), 'message') as unknown)
    .filter(
      (reason): reason is string =>
        typeof reason === 'string' && !!reason && !message.includes(reason),
    );
  return [message, ...details].join(' ');
}

/** Says what a change did: used from now on, or saved while something keeps it from being used. */
export function showChange(
  toaster: ReturnType<typeof useToaster>,
  title: string,
  { hint }: AuthenticatorChange,
): void {
  toaster.show(
    hint
      ? { type: 'warning', title, description: hint }
      : { type: 'success', title },
  );
}

function errorOf(cause: ApiClientError): object {
  return Object(Reflect.get(Object(cause.payload), 'error')) as object;
}

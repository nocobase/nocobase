import {
  useAuthorizationClient,
  useAuthorizationRevision,
} from '@nocobase/app-plugin-authorization/client';
import { useEffect, useMemo, useState } from 'react';

import {
  BUSINESS_KEYS,
  businessResource,
  IMPLIED_KEYS,
  type Business,
  type BusinessKey,
} from '../../shared/access.js';
import { useApprovalSlots } from '../extensions/slots.js';

/**
 * The approval actions the signed-in person holds, each counted only with the actions it requires, as the API counts
 * them: `manage` without `view` is no `manage`. This plugin asks only for its own actions (`BUSINESS_KEYS`); an
 * extension that contributes actions names the flags they answer in the `accessKeys` slot and their requirements in
 * the `impliedKeys` slot, and without one those flags stay `false`. The pages only hide, the API checks again (ui.md 6).
 */
export interface FlowAccess {
  readonly loading: boolean;
  /** `approvalFlows.flows/view`: open approval management, read approvals and their versions. */
  readonly view: boolean;
  /**
   * `approvalFlows.flows/manage`: the one permission that changes approvals — creating and designing them and writing
   * their code (with an extension that offers a designer), testing, enabling a version, the enable switch and imports.
   */
  readonly manageFlows: boolean;
  readonly configure: boolean;
  readonly documents: boolean;
  /** `approvalFlows.documents/manage`: terminate, and every administrator action an extension adds. */
  readonly manage: boolean;
  /** Deleting approvals, an extension's action (`accessKeys.remove`). */
  readonly remove: boolean;
  /** Handing tasks over, an extension's action (`accessKeys.handover`). */
  readonly handover: boolean;
}

/** The `FlowAccess` flags an extension answers with one of its own actions. */
export type ExtensionAccessFlag = 'remove' | 'handover';
export type ExtensionAccessKeys = Readonly<
  Partial<Record<ExtensionAccessFlag, BusinessKey>>
>;

/** Which of `keys` the session holds, with whether the answer is still pending. */
function useHeld(keys: readonly BusinessKey[]): {
  readonly held: ReadonlySet<string>;
  readonly loading: boolean;
} {
  const client = useAuthorizationClient();
  const revision = useAuthorizationRevision();
  const list = keys.join('\n');
  const request = useMemo(
    () => ({ client, revision, list }),
    [client, revision, list],
  );
  const [result, setResult] = useState<{
    request: typeof request;
    held: ReadonlySet<string>;
  }>();
  useEffect(() => {
    let current = true;
    const keys = request.list.split('\n').filter(Boolean);
    void Promise.all(
      keys.map((key) => {
        const [business, action = ''] = key.split('/') as [Business, string];
        return request.client
          .can({ resource: businessResource(business), action })
          .then(
            (can) => (can ? [key] : []),
            () => [],
          );
      }),
    ).then((found) => {
      if (current) setResult({ request, held: new Set(found.flat()) });
    });
    return () => {
      current = false;
    };
  }, [request]);
  const fresh = result?.request === request;
  return {
    held: fresh ? result.held : new Set(),
    loading: !fresh,
  };
}

export function useFlowAccess(): FlowAccess {
  const { impliedKeys, accessKeys = {} } = useApprovalSlots();
  const extension = Object.entries(accessKeys) as [
    ExtensionAccessFlag,
    BusinessKey,
  ][];
  const requires = { ...IMPLIED_KEYS, ...impliedKeys };
  const asked = [
    ...new Set<BusinessKey>([
      ...BUSINESS_KEYS.map(({ key }) => key),
      ...extension.map(([, key]) => key),
      ...extension.flatMap(([, key]) => requires[key] ?? []),
    ]),
  ];
  const { held, loading } = useHeld(asked);
  const can = (key: BusinessKey | undefined): boolean =>
    key !== undefined &&
    held.has(key) &&
    (requires[key] ?? []).every((k) => held.has(k));
  return {
    loading,
    view: can('approvalFlows.flows/view'),
    manageFlows: can('approvalFlows.flows/manage'),
    configure: can('approvalFlows.flows/configure'),
    documents: can('approvalFlows.documents/view'),
    manage: can('approvalFlows.documents/manage'),
    remove: can('approvalFlows.flows/delete'),
    handover: can(accessKeys.handover),
  };
}

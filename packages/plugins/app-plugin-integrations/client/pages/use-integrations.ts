import { useApiClient, useClientApplication } from '@nocobase/app-client';
import { useCallback, useMemo } from 'react';

import type {
  ConnectionView,
  IntegrationCatalogEntryView,
  IntegrationCatalogMetaView,
  IntegrationView,
} from '../types.js';
import { useLoad, type Loaded } from './connection-utils.js';

export interface IntegrationsData {
  readonly definitions: Loaded<{ readonly data: IntegrationView[] }>;
  readonly connections: Loaded<{ readonly data: ConnectionView[] }>;
  readonly catalog: Loaded<{
    readonly data: IntegrationCatalogEntryView[];
    readonly meta: IntegrationCatalogMetaView;
  }>;
  /** Reads the integrations and their connections again, after a change. */
  readonly reload: () => void;
}

/**
 * What the page and an integration's page read: the integrations the server registers, their connections, and the
 * cards the plugins' manifests declare, the catalog told which plugins this browser application registers.
 */
export function useIntegrationsData(): IntegrationsData {
  const api = useApiClient();
  const { runtime } = useClientApplication();
  const client = useMemo(
    () =>
      (runtime.registeredPlugins ?? []).map(({ packageName }) => packageName),
    [runtime.registeredPlugins],
  );
  const definitions = useLoad(
    useCallback(
      () => api.request<{ data: IntegrationView[] }>({ path: 'integrations' }),
      [api],
    ),
  );
  const connections = useLoad(
    useCallback(
      () =>
        api.request<{ data: ConnectionView[] }>({
          path: 'integrations/connections',
        }),
      [api],
    ),
  );
  const catalog = useLoad(
    useCallback(
      () =>
        api.request<{
          data: IntegrationCatalogEntryView[];
          meta: IntegrationCatalogMetaView;
        }>({ path: 'integrations/catalog', query: { client } }),
      [api, client],
    ),
  );
  const reloadDefinitions = definitions.reload;
  const reloadConnections = connections.reload;
  const reload = useCallback(() => {
    reloadDefinitions();
    reloadConnections();
  }, [reloadDefinitions, reloadConnections]);
  return { definitions, connections, catalog, reload };
}

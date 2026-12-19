import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { PLUGINS_PATH } from '@nocobase/app-plugin-foundation/client';
import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

/** Keep the query and hash when opening the Plugins page from an earlier settings URL. */
export default function LegacyPluginsRedirect(): ReactElement {
  const { search, hash } = useLocation();
  return (
    <Navigate
      replace
      to={{ pathname: SYSTEM_SETTINGS_ROUTE_PATH + PLUGINS_PATH, search, hash }}
    />
  );
}

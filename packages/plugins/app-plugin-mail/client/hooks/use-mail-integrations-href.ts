import { resolveAppUrl, useClientApplication } from '@nocobase/app-client';

/** The Integrations plugin's page route, which the Mail card's page is below. */
const INTEGRATIONS_ROUTE_ID =
  '@nocobase/app-plugin-integrations:integrationsSettings';

/**
 * The address of Mail's page under System settings › Integrations, where mail services are set up, when the application
 * has that page; undefined without the Integrations plugin.
 */
export function useMailIntegrationsHref(): string | undefined {
  const { routes } = useClientApplication().runtime;
  const hasPage = routes.some(function visit(route): boolean {
    return route.id === INTEGRATIONS_ROUTE_ID || !!route.children?.some(visit);
  });
  return hasPage ? resolveAppUrl('/settings/integrations/mail') : undefined;
}

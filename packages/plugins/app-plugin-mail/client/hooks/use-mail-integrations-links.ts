import { resolveAppUrl, useClientApplication } from '@nocobase/app-client';

import {
  MAIL_INTEGRATION_CARDS,
  MAIL_INTEGRATION_PURPOSE,
} from '../../shared/integrations.js';

/** The Integrations plugin's page route, which the service cards' pages are below. */
const INTEGRATIONS_ROUTE_ID =
  '@nocobase/app-plugin-integrations:integrationsSettings';

/** Where mail services are set up under System settings › Integrations. */
export interface MailIntegrationsLinks {
  /** The Integrations page narrowed to mail services. */
  readonly page: string;
  /** The page of the card a service of this type is set up on; undefined for a type no card holds. */
  card(type: string): string | undefined;
}

/**
 * The addresses of System settings › Integrations where mail services are set up, when the application has that page;
 * undefined without the Integrations plugin.
 */
export function useMailIntegrationsLinks(): MailIntegrationsLinks | undefined {
  const { routes } = useClientApplication().runtime;
  const hasPage = routes.some(function visit(route): boolean {
    return route.id === INTEGRATIONS_ROUTE_ID || !!route.children?.some(visit);
  });
  if (!hasPage) return undefined;
  return {
    page: resolveAppUrl(
      `/settings/integrations?purpose=${MAIL_INTEGRATION_PURPOSE}`,
    ),
    card: (type) => {
      const card = Object.hasOwn(MAIL_INTEGRATION_CARDS, type)
        ? MAIL_INTEGRATION_CARDS[type as keyof typeof MAIL_INTEGRATION_CARDS]
        : undefined;
      return card ? resolveAppUrl(`/settings/integrations/${card}`) : undefined;
    },
  };
}

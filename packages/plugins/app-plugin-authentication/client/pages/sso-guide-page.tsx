import type { ReactElement } from 'react';
import { Navigate } from 'react-router';

/**
 * Providers are added on the Authentication page now, so an old address of the guide leads there. The route stays for
 * applications and editions that put their own page on it (`AUTHENTICATION_SSO_GUIDE_ROUTE_ID`).
 */
export default function SsoGuidePage(): ReactElement {
  return <Navigate replace relative='path' to='..' />;
}

import {
  defineLdapConfig,
  type LdapConfig,
} from '@nocobase/app-plugin-auth-ldap/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// Set the directory in config.yml (ldap) or with the LDAP_* environment variables. Signing in also needs ldap(runtime)
// among the auth plugins of server/config/auth.ts.
const ldap: AppConfigFactory<LdapConfig> = defineLdapConfig();

export default ldap;

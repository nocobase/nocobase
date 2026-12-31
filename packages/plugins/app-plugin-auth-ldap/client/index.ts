// The plugin's public client surface. The default export is the registration factory an application lists in
// its client/plugins.ts.
export { default } from './plugin.js';
export {
  useLdapLogin,
  useLdapSignInMethod,
  type LdapLoginInput,
  type LdapSignInMethod,
} from './sign-in.js';
export { LDAP_SETTINGS_ROUTE_ID } from './routes.js';
export {
  LDAP_CONNECTION_TEST_PERMISSION,
  useIssueText,
  useLdapSettings,
  useStageText,
} from './settings-hooks.js';
export { AUTH_LDAP_NAMESPACE } from './namespace.js';
export type {
  LdapConnectionTestResult,
  LdapConnectionTestStage,
  LdapSettingsIssue,
  LdapSettingsView,
} from '../shared/types.js';

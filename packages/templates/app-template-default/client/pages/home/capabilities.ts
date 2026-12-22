import {
  Bot,
  BookOpen,
  CalendarClock,
  Database,
  KeyRound,
  LogIn,
  Mail,
  Bell,
  Palette,
  Paperclip,
  ShieldCheck,
  Stamp,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

import { EDITION_CAPABILITIES } from './edition-capabilities.js';

/**
 * A built-in capability the homepage links to. Its title and description live in the locale files under
 * `home.capabilities.<id>`, or in `copy` for a capability whose wording comes with its plugin.
 *
 * `routes` names where the card leads, tried in order: the first registered route the viewer may open is the target,
 * and a card with none is left out. List the system settings page before the page that covers the same capability
 * for everyone else, so administrators reach the settings and other people their own pages. A route is named by its
 * id, `<package name>:<route name>` for a plugin's route, or by its bare name for one the application declares. Every
 * card leads to a page: a plugin with no page of its own, such as one that only adds Agent Skills, has no card.
 */
export interface Capability {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly routes: readonly string[];
  /** The commercial edition the capability's plugin belongs to, shown as a badge. */
  readonly edition?: 'pro' | 'enterprise';
  /**
   * The plugin whose pages the card leads to. While the application has it installed without enabling it, so none of
   * `routes` is registered, a viewer who may open System settings › Plugins sees the card marked as not enabled, and
   * it opens the command that enables the plugin instead of a page.
   */
  readonly packageName?: string;
  /** Title and description by locale, such as `en-US`; English stands in for a locale not listed. */
  readonly copy?: Readonly<Record<string, CapabilityCopy>>;
}

export interface CapabilityCopy {
  readonly title: string;
  readonly description: string;
}

/**
 * In the order of the System settings menu, each card titled like its entry there; a capability without an entry comes
 * last.
 */
const OPEN_SOURCE_CAPABILITIES: readonly Capability[] = [
  {
    id: 'users',
    icon: Users,
    packageName: '@nocobase/app-plugin-users',
    routes: ['@nocobase/app-plugin-users:settingsUsers'],
  },
  {
    id: 'authorization',
    icon: ShieldCheck,
    packageName: '@nocobase/app-plugin-authorization',
    routes: ['@nocobase/app-plugin-authorization:permissionManagement'],
  },
  {
    id: 'auth',
    icon: LogIn,
    packageName: '@nocobase/app-plugin-authentication',
    routes: [
      '@nocobase/app-plugin-authentication:authenticationSettings',
      '@nocobase/app-plugin-authentication:accountSecurity',
    ],
  },
  {
    id: 'apiKeys',
    icon: KeyRound,
    packageName: '@nocobase/app-plugin-api-keys',
    routes: [
      '@nocobase/app-plugin-api-keys:apiKeysSystem',
      '@nocobase/app-plugin-api-keys:apiKeysPersonal',
    ],
  },
  {
    id: 'agents',
    icon: Bot,
    packageName: '@nocobase/app-plugin-agents',
    routes: [
      '@nocobase/app-plugin-agents:agents',
      '@nocobase/app-plugin-agents:agentConversations',
    ],
  },
  {
    id: 'notification',
    icon: Bell,
    packageName: '@nocobase/app-plugin-notification',
    routes: [
      '@nocobase/app-plugin-notification:notificationSettings',
      '@nocobase/app-plugin-notification:notificationPreferences',
    ],
  },
  {
    id: 'mail',
    icon: Mail,
    packageName: '@nocobase/app-plugin-mail',
    routes: [
      '@nocobase/app-plugin-mail:mailSettings',
      '@nocobase/app-plugin-mail:mailAccounts',
    ],
  },
  // The application registers this module itself, with its first process.
  { id: 'workflow', icon: Workflow, routes: ['workflowManagement'] },
  {
    id: 'approvals',
    icon: Stamp,
    packageName: '@nocobase/app-plugin-approvals',
    routes: [
      '@nocobase/app-plugin-approvals:approvals-admin',
      '@nocobase/app-plugin-approvals:approvals',
    ],
  },
  {
    id: 'scheduler',
    icon: CalendarClock,
    packageName: '@nocobase/app-plugin-scheduler',
    routes: ['@nocobase/app-plugin-scheduler:schedules'],
  },
  {
    id: 'file',
    icon: Paperclip,
    packageName: '@nocobase/app-plugin-file',
    routes: ['@nocobase/app-plugin-file:fileStorage'],
  },
  // The application declares this page itself, around the plugin's components.
  { id: 'databaseExplorer', icon: Database, routes: ['databaseExplorer'] },
  {
    id: 'appearance',
    icon: Palette,
    packageName: '@nocobase/app-plugin-config',
    routes: ['@nocobase/app-plugin-config:appearance', 'personalAppearance'],
  },
  // No System settings entry, so after every card that has one.
  {
    id: 'knowledge',
    icon: BookOpen,
    packageName: '@nocobase/app-plugin-knowledge',
    routes: ['@nocobase/app-plugin-knowledge:knowledge'],
  },
];

export const CAPABILITIES: readonly Capability[] = [
  ...OPEN_SOURCE_CAPABILITIES,
  ...EDITION_CAPABILITIES,
];

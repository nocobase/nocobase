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
 * and a card with none is left out. List the system settings page before the personal page that covers the same
 * capability, so administrators reach the settings and everyone else their own preferences. A route is named by its
 * id, `<package name>:<route name>` for a plugin's route, or by its bare name for one the application declares.
 */
export interface Capability {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly routes: readonly string[];
  /** The commercial edition the capability's plugin belongs to, shown as a badge. */
  readonly edition?: 'pro' | 'enterprise';
  /** Title and description by locale, such as `en-US`; English stands in for a locale not listed. */
  readonly copy?: Readonly<Record<string, CapabilityCopy>>;
}

export interface CapabilityCopy {
  readonly title: string;
  readonly description: string;
}

const OPEN_SOURCE_CAPABILITIES: readonly Capability[] = [
  {
    id: 'agents',
    icon: Bot,
    routes: ['@nocobase/app-plugin-agents:agentConversations'],
  },
  {
    id: 'knowledge',
    icon: BookOpen,
    routes: ['@nocobase/app-plugin-knowledge:knowledge'],
  },
  {
    id: 'users',
    icon: Users,
    routes: ['@nocobase/app-plugin-users:settingsUsers'],
  },
  {
    id: 'authorization',
    icon: ShieldCheck,
    routes: ['@nocobase/app-plugin-authorization:permissionManagement'],
  },
  {
    id: 'auth',
    icon: LogIn,
    routes: [
      '@nocobase/app-plugin-authentication:authenticationSettings',
      '@nocobase/app-plugin-authentication:accountSecurity',
    ],
  },
  {
    id: 'apiKeys',
    icon: KeyRound,
    routes: [
      '@nocobase/app-plugin-api-keys:apiKeysSystem',
      '@nocobase/app-plugin-api-keys:apiKeysPersonal',
    ],
  },
  {
    id: 'notification',
    icon: Bell,
    routes: [
      '@nocobase/app-plugin-notification:notificationSettings',
      '@nocobase/app-plugin-notification:notificationPreferences',
    ],
  },
  {
    id: 'mail',
    icon: Mail,
    routes: [
      '@nocobase/app-plugin-mail:mailSettings',
      '@nocobase/app-plugin-mail:mailAccounts',
    ],
  },
  { id: 'workflow', icon: Workflow, routes: ['workflowManagement'] },
  {
    id: 'scheduler',
    icon: CalendarClock,
    routes: ['@nocobase/app-plugin-scheduler:schedules'],
  },
  {
    id: 'file',
    icon: Paperclip,
    routes: ['@nocobase/app-plugin-file:fileStorage'],
  },
  { id: 'databaseExplorer', icon: Database, routes: ['databaseExplorer'] },
  { id: 'appearance', icon: Palette, routes: ['personalAppearance'] },
];

export const CAPABILITIES: readonly Capability[] = [
  ...OPEN_SOURCE_CAPABILITIES,
  ...EDITION_CAPABILITIES,
];

import {
  actionAccess,
  pageAccess,
  type AccessCheck,
  type ResourceDefinition,
} from '@nocobase/authorization/core';

export const MAIL_ACCESS_NAMESPACE = '@nocobase/app-plugin-mail';

export const MAIL_PAGES: Readonly<
  Record<'workspace' | 'team' | 'settings', AccessCheck<'page'>>
> = {
  workspace: pageAccess('mail.workspace'),
  team: pageAccess('mail.team'),
  settings: pageAccess('settings.mail'),
};

export type MailAccessRequirement = AccessCheck<'resource'>;

export const MAIL_ACCESS: Readonly<
  Record<
    | 'workspace'
    | 'send'
    | 'teamView'
    | 'teamProcess'
    | 'settingsRead'
    | 'settingsManage'
    | 'settingsConfigure',
    MailAccessRequirement
  >
> = {
  workspace: actionAccess('mail.workspace', 'use'),
  send: actionAccess('mail.workspace', 'send'),
  teamView: actionAccess('mail.team', 'view'),
  teamProcess: actionAccess('mail.team', 'process'),
  settingsRead: actionAccess('mail.admin', 'read'),
  settingsManage: actionAccess('mail.admin', 'manage'),
  /** Apart from `mail.admin/manage`, which only retries and cancels jobs: it covers secrets and server addresses. */
  settingsConfigure: actionAccess('mail.settings', 'manage'),
};

export function mailAccessKey(access: MailAccessRequirement): string {
  return `${access.resource.id}/${access.action}`;
}

const text = (key: string) => ({
  key: `access.${key}`,
  ns: MAIL_ACCESS_NAMESPACE,
});

export const MAIL_RESOURCES: readonly ResourceDefinition[] = [
  {
    id: MAIL_ACCESS.workspace.resource.id,
    usedOn: [MAIL_PAGES.workspace.resource.id],
    title: text('workspace.title'),
    actions: {
      use: { title: text('workspace.actions.use'), agentDefault: true },
      send: { title: text('workspace.actions.send'), risk: 'sensitive' },
    },
  },
  {
    id: MAIL_ACCESS.teamView.resource.id,
    legacyAliases: [{ type: 'mail', id: 'mail.management' }],
    usedOn: [MAIL_PAGES.team.resource.id],
    title: text('team.title'),
    description: text('team.description'),
    actions: {
      view: { title: text('team.actions.view'), agentDefault: true },
      process: {
        title: text('team.actions.process'),
        description: text('team.actions.processDescription'),
      },
    },
  },
  {
    id: MAIL_ACCESS.settingsRead.resource.id,
    surface: 'settings',
    legacyAliases: [{ type: 'settings', id: 'mail.admin' }],
    usedOn: [MAIL_PAGES.settings.resource.id],
    title: text('settings.title'),
    actions: {
      read: { title: text('settings.actions.read') },
      manage: {
        title: text('settings.actions.manage'),
        description: text('settings.actions.manageDescription'),
        risk: 'sensitive',
      },
    },
  },
  {
    id: MAIL_ACCESS.settingsConfigure.resource.id,
    surface: 'settings',
    usedOn: [MAIL_PAGES.settings.resource.id],
    title: text('configuration.title'),
    actions: {
      manage: {
        title: text('configuration.actions.manage'),
        description: text('configuration.actions.manageDescription'),
        risk: 'high',
      },
    },
  },
];

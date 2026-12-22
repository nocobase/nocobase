import type { LocaleResource } from '@nocobase/i18n';

import accessEnUS from '../../shared/locales/access.en-US.js';
import notificationsEnUS from '../../shared/locales/notifications.en-US.js';
import admin from './admin.en-US.js';
import center from './center.en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import type { TaskCenterUiLocale } from '../extensions/nocobase-task-center-ui/locales/en-US.js';

const delivery = {
  pending: 'Never enabled',
  unpublished: 'V{{no}} unpublished',
};
const nav = {
  center: 'Approvals',
  groupApprovals: 'Approvals',
  admin: 'Approvals',
  administration: 'Approval administration',
  adminDescription: 'Review submitted approvals and manage approval flows.',
};

const enUS: typeof accessEnUS &
  typeof notificationsEnUS &
  TaskCenterUiLocale & {
    readonly delivery: typeof delivery;
    readonly nav: typeof nav;
    readonly center: typeof center;
    readonly admin: typeof admin;
    readonly timeControl: { readonly hour: string; readonly minute: string };
    /** What the shadcn primitives in `client/components/ui` say. */
    readonly actions: { readonly close: string; readonly done: string };
    readonly status: { readonly loading: string };
  } = {
  ...taskCenterUiEn,
  ...accessEnUS,
  ...notificationsEnUS,
  delivery,
  nav,
  center,
  admin,
  timeControl: { hour: 'Hour', minute: 'Minute' },
  actions: { close: 'Close', done: 'Done' },
  status: { loading: 'Loading' },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type ApprovalFlowsResource = LocaleResource<typeof enUS>;

export default enUS;

/** Approval management's page paths (ui.md 5), under System settings. */
import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';

/** The entry: it opens the flows tab with `flows/view`, otherwise the items tab. */
export const ADMIN_PATH: string = `${SYSTEM_SETTINGS_ROUTE_PATH}/approvals`;

/** The items tab (ui.md 5.15): every approval across flows; `?status=unassigned` lists those waiting for a handler. */
export const ADMIN_DOCUMENTS_PATH: string = `${ADMIN_PATH}/items`;

/** A single item opened from approval management (`/settings/approvals/items/:id`). */
export const adminDocumentPagePath = (documentId: string): string =>
  `${ADMIN_DOCUMENTS_PATH}/${encodeURIComponent(documentId)}`;

/** The flows tab (ui.md 5.1): the approval definitions, each opening its designer below. */
export const ADMIN_FLOWS_PATH: string = `${ADMIN_PATH}/flows`;

/** Current designer tabs and the legacy tab names still redirected to them. */
export const DESIGNER_TABS = [
  'basic',
  'fields',
  'flow',
  'settings',
  'notifications',
  'events',
  'people',
  'permissions',
  'layout',
  'display',
  'items',
  'versions',
] as const;
export type DesignerTab = (typeof DESIGNER_TABS)[number];

/** Sub-sections under the More settings tab. */
export const SETTINGS_SECTIONS = ['display', 'notifications', 'print'] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

/** The tab a designer opens on when its link names none. */
export const DEFAULT_DESIGNER_TAB: DesignerTab = 'flow';

export const adminPath = (): string => ADMIN_PATH;

/**
 * A designer page (ui.md 5.3): `/flows/:key` opens the current version, else the latest candidate, and
 * `/flows/:key/:version` that version, each on the default tab.
 */
export const designerPath = (
  key: string,
  versionNo?: number,
  tab: DesignerTab = DEFAULT_DESIGNER_TAB,
): string =>
  versionNo === undefined
    ? `${ADMIN_FLOWS_PATH}/${encodeURIComponent(key)}`
    : `${ADMIN_FLOWS_PATH}/${encodeURIComponent(key)}/${versionNo}/${tab}`;

/** A section under More settings (`/flows/:key/:version/settings?section=...`). */
export const settingsPath = (
  key: string,
  versionNo: number,
  section: SettingsSection = 'display',
): string =>
  `${designerPath(key, versionNo, 'settings')}?section=${encodeURIComponent(section)}`;

/** Marks a history entry added over the same view without a node, which closing the sheet goes back to. */
export const SHEET_ENTRY = { flowNodeSheet: true };
export const isSheetEntry = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'flowNodeSheet' in state;

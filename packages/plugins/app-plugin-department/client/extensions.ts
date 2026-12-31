import type { ComponentType, ReactNode } from 'react';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { AccessCheck } from '@nocobase/authorization/core/access';
import { registry, type AssignmentInput } from '../shared/contracts.js';
export type {
  AssignmentInput,
  DepartmentSummary,
} from '../shared/contracts.js';
export interface DepartmentRoutes<Page extends string> {
  routes?: {
    settings?: boolean | { pages: Page[] };
    menu?: { path: string; parent?: string; order?: number; pages: Page[] };
  };
}
export interface MemberListAction {
  key: string;
  order: number;
  /**
   * Also offer the action while the organization has no department, beside the button that adds the first one and,
   * like it, only to a viewer who may manage departments. Set it only for an action that works without a department,
   * such as an import; without it the action waits for one.
   */
  availableWhenEmpty?: boolean;
  render(props: { open: () => void }): ReactNode;
  /** The drawer's title; without one the drawer is titled "Member action". The drawer owns the only close button. */
  Title?: ComponentType;
  Panel: ComponentType<{ close: () => void; refresh: () => void }>;
}
export interface MemberEditorSection {
  key: string;
  order: number;
  Section: ComponentType<{
    userId: string;
    assignments: readonly AssignmentInput[];
    value: unknown;
    onChange: (extensionValue: unknown) => void;
    /** The viewer may not change the member: show the value without editing controls. */
    readOnly?: boolean;
    /**
     * Lets the next navigation leave the editor without "Discard unsaved changes?". Call it right before `navigate()`
     * when the section has saved `assignments` and its own `value`, or the viewer chose in its own question to leave
     * them unsaved. The editor still asks when another section has changes.
     */
    allowLeave?: () => void;
  }>;
}
/** A page of the Departments module another plugin registered as a route, shown as a tab of its tab bar. */
export interface DepartmentModuleTab {
  key: string;
  /** The plugin's own tabs are at 10 (members), 20 (job titles), 30, 40 and 50; a tab at the same place comes after. */
  order: number;
  /** The ID of the page's route in each entry; the tab shows only in the entries it names. */
  routes: { settings?: string; menu?: string };
  /** A check beyond the route's own; the tab shows only when the viewer passes both. */
  access?: AccessCheck;
}
interface Slot<T> {
  add(entry: T): () => void;
  list(): readonly T[];
}
export interface DepartmentClientExtensions {
  memberListActions: Slot<MemberListAction>;
  memberEditorSections: Slot<MemberEditorSection>;
  moduleTabs: Slot<DepartmentModuleTab>;
}
function slot<T extends { key: string; order: number }>(): Slot<T> {
  const entries = registry<T>();
  return {
    add: (entry) => entries.register(entry),
    list: () => [...entries.list()].sort((a, b) => a.order - b.order),
  };
}
export function createClientExtensions(): DepartmentClientExtensions {
  return {
    memberListActions: slot(),
    memberEditorSections: slot(),
    moduleTabs: slot(),
  };
}
export const departmentClientExtensionsToken: ServiceToken<DepartmentClientExtensions> =
  createServiceToken('@nocobase/app-plugin-department/client/extensions');

import type { ComponentType, ReactNode } from 'react';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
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
  }>;
}
interface Slot<T> {
  add(entry: T): () => void;
  list(): readonly T[];
}
export interface DepartmentClientExtensions {
  memberListActions: Slot<MemberListAction>;
  memberEditorSections: Slot<MemberEditorSection>;
}
function slot<T extends { key: string; order: number }>(): Slot<T> {
  const entries = registry<T>();
  return {
    add: (entry) => entries.register(entry),
    list: () => [...entries.list()].sort((a, b) => a.order - b.order),
  };
}
export function createClientExtensions(): DepartmentClientExtensions {
  return { memberListActions: slot(), memberEditorSections: slot() };
}
export const departmentClientExtensionsToken: ServiceToken<DepartmentClientExtensions> =
  createServiceToken('@nocobase/app-plugin-department/client/extensions');

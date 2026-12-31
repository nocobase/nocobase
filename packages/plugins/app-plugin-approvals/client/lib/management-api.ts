/**
 * Approval management's requests (`docs/approval/spec/api.md` section 6), through the host's API client: the list,
 * creating an approval, its overview and draft, the people of this environment, publishing and the enable switch.
 */
import type { ApiClient } from '@nocobase/app-client';

import type {
  ApprovalVersionEditor,
  ApprovalFlowListItem,
  ApprovalFlowOverview,
  ApprovalSettingsView,
  ApprovalVersionDetail,
  ApprovalRoleOption,
  ApprovalVersionView,
  EnvPatch,
} from '../../shared/management-views.js';
import type { ApplicationNoticeTemplates } from '../../shared/notifications/templates.js';

const data = async <T>(promise: Promise<{ data: T }>): Promise<T> =>
  (await promise).data;

const flowPath = (key: string, rest = ''): string =>
  `approvalFlows/${encodeURIComponent(key)}${rest}`;

export const ROLES_KEY: readonly string[] = ['approvalFlows', 'roles'];
export const FUNCTIONS_KEY: readonly string[] = ['approvalFlows', 'functions'];
export const NOTICE_TEMPLATES_KEY: readonly string[] = [
  'approvalFlows',
  'noticeTemplates',
];

export interface ApprovalFunctionTitle {
  readonly name: string;
  readonly title: string;
}

/** Approval management's list. */
export interface ApprovalFlowList {
  readonly flows: ApprovalFlowListItem[];
  readonly importFailures?: { key: string; reason: string }[];
}

export interface ManagementApi {
  list(query?: { category?: string; q?: string }): Promise<ApprovalFlowList>;
  /** The roles flows can name, with their titles. */
  roles(): Promise<ApprovalRoleOption[]>;
  /** The functions hooks can call, with their titles. */
  functions(): Promise<readonly ApprovalFunctionTitle[]>;
  /** The application's templates of the built-in notifications. */
  noticeTemplates(): Promise<ApplicationNoticeTemplates>;
  overview(key: string): Promise<ApprovalFlowOverview>;
  remove(key: string): Promise<unknown>;
  patchEnv(
    key: string,
    body: EnvPatch & { revision: number },
    no: number,
  ): Promise<ApprovalVersionEditor>;
  /** Copies a version with its people as a candidate. */
  copyVersion(key: string, no: number): Promise<ApprovalVersionView>;
  deleteVersion(key: string, no: number): Promise<unknown>;
  settings(key: string): Promise<ApprovalSettingsView>;
  patchSettings(
    key: string,
    body: { revision: number; enabled: boolean; currentVersionId?: string },
  ): Promise<ApprovalSettingsView>;
  /** How many people may start the version now; one page of one person, for its total. */
  initiators(key: string, no: number): Promise<{ meta: { total: number } }>;
  versions(
    key: string,
    query?: { page?: number; pageSize?: number },
  ): Promise<{ data: ApprovalVersionView[]; meta: PageMeta }>;
  version(key: string, no: number): Promise<ApprovalVersionDetail>;
  activate(
    key: string,
    no: number,
    revision: number,
    enableFlow?: boolean,
    reviewedTest?: string,
  ): Promise<ApprovalVersionView>;
}

/** One approval's result of an import (api.md section 6). */
export interface PageMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export function managementApi(client: ApiClient): ManagementApi {
  return {
    list: async (query = {}) => {
      const response = await client.request<{
        data: ApprovalFlowListItem[];
        meta?: Pick<ApprovalFlowList, 'importFailures'>;
      }>({ path: 'approvalFlows', query });
      return { flows: response.data, ...response.meta };
    },
    roles: () =>
      data(
        client.request<{ data: ApprovalRoleOption[] }>({
          path: 'approvalFlows/roles',
        }),
      ),
    functions: () =>
      data(
        client.request<{ data: ApprovalFunctionTitle[] }>({
          path: 'approvalFlows/functions',
        }),
      ),
    noticeTemplates: () =>
      data(
        client.request<{ data: ApplicationNoticeTemplates }>({
          path: 'approvalFlows/noticeTemplates',
        }),
      ),
    overview: (key) =>
      data(
        client.request<{ data: ApprovalFlowOverview }>({
          path: flowPath(key, '/overview'),
        }),
      ),
    remove: (key) => client.request({ path: flowPath(key), method: 'DELETE' }),
    patchEnv: (key, body, no) =>
      data(
        client.request<{ data: ApprovalVersionEditor }>({
          path: flowPath(key, `/versions/${no}/env`),
          method: 'PATCH',
          json: body,
        }),
      ),
    copyVersion: (key, no) =>
      data(
        client.request<{ data: ApprovalVersionView }>({
          path: flowPath(key, `/versions/${no}/copy`),
          method: 'POST',
        }),
      ),
    deleteVersion: (key, no) =>
      client.request({
        path: flowPath(key, `/versions/${no}`),
        method: 'DELETE',
      }),
    settings: (key) =>
      data(
        client.request<{ data: ApprovalSettingsView }>({
          path: flowPath(key, '/settings'),
        }),
      ),
    patchSettings: (key, body) =>
      data(
        client.request<{ data: ApprovalSettingsView }>({
          path: flowPath(key, '/settings'),
          method: 'PATCH',
          json: body,
        }),
      ),
    initiators: (key, no) =>
      client.request<{ meta: { total: number } }>({
        path: flowPath(key, '/initiators'),
        query: { from: no, pageSize: 1 },
      }),
    versions: (key, query = {}) =>
      client.request<{ data: ApprovalVersionView[]; meta: PageMeta }>({
        path: flowPath(key, '/versions'),
        query,
      }),
    version: (key, no) =>
      data(
        client.request<{ data: ApprovalVersionDetail }>({
          path: flowPath(key, `/versions/${no}`),
        }),
      ),
    activate: (key, no, revision, enableFlow, reviewedTest) =>
      data(
        client.request<{ data: ApprovalVersionView }>({
          path: flowPath(key, `/versions/${no}/enable`),
          json: { revision, enableFlow, reviewedTest },
          method: 'POST',
        }),
      ),
  };
}

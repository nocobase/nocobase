/**
 * Renders business components against an in-memory stand-in of `/api/organization/departmentSources/{source}`: the
 * options and resolveNames contract, with pages, search, hidden parents named only in paths, a revision and per-source grants. Every call
 * is recorded so a test can count requests. The source rules themselves stay with the server tests.
 */
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import type { ReactElement } from 'react';

import organization from '../../client/plugin.js';
import type {
  DepartmentLabelData,
  DepartmentNamesResult,
  DepartmentOption,
} from '../../shared/business.js';

export const uuid = (n: number): string =>
  `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;

export const D = {
  company: uuid(1),
  sales: uuid(2),
  east: uuid(3),
  west: uuid(4),
  support: uuid(5),
  /** Revoked: only ever returned as a history label. */
  legacy: uuid(6),
} as const;

interface Row {
  id: string;
  name: string;
  parentId: string | null;
  status: 'active' | 'revoked';
}

export interface FakeSource {
  /** Selectable departments. */
  ids: Set<string>;
  /** Additional display-only names. */
  labelIds?: Set<string>;
  memberships?: Map<string, boolean>;
  status?: number;
  reason?: string;
  /** Refuses only name requests, such as a source whose names need another action. */
  namesStatus?: number;
  /** Refuses only option requests. */
  optionsStatus?: number;
  /** Answers names in the shape servers sent before `selectable`, built from the original label type. */
  legacyNames?: boolean;
}

export class FakeDepartmentSources {
  public departments: Row[] = [
    { id: D.company, name: 'Company', parentId: null, status: 'active' },
    { id: D.sales, name: 'Sales', parentId: D.company, status: 'active' },
    { id: D.east, name: 'East', parentId: D.sales, status: 'active' },
    { id: D.west, name: 'West', parentId: D.sales, status: 'active' },
    { id: D.support, name: 'Support', parentId: D.company, status: 'active' },
    { id: D.legacy, name: 'Legacy', parentId: D.company, status: 'revoked' },
  ];
  public sources = new Map<string, FakeSource>();
  public revision = 'r1';
  public readonly calls: ApiCall[] = [];
  /** Runs before each answer, such as to change the organization between pages. */
  public before?: (call: ApiCall) => void;
  /** Holds answers until `release()`, to test fast switching. */
  public hold?: (call: ApiCall) => boolean;
  /** Computes answers at once but delivers them on `release()`, so they carry the revision of the time they were asked. */
  public freeze?: (call: ApiCall) => boolean;
  private readonly held: (() => void)[] = [];

  public release(): void {
    for (const resume of this.held.splice(0)) resume();
  }

  public addDepartments(
    count: number,
    parentId: string,
    prefix = 'Team',
  ): string[] {
    const ids: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const id = uuid(1000 + this.departments.length);
      ids.push(id);
      this.departments.push({
        id,
        name: `${prefix} ${String(i + 1).padStart(3, '0')}`,
        parentId,
        status: 'active',
      });
    }
    return ids;
  }

  // The names from the root, as the server answers them, whether or not the source offers the ancestors.
  private label(row: Row): DepartmentLabelData {
    const path = [row.name];
    for (
      let parent = this.departments.find((d) => d.id === row.parentId);
      parent;
      parent = this.departments.find((d) => d.id === parent!.parentId)
    )
      path.unshift(parent.name);
    return { id: row.id, name: row.name, path, status: row.status };
  }

  public requests(
    source: string,
    action: 'options' | 'resolveNames',
  ): ApiCall[] {
    return this.calls.filter(
      (call) =>
        call.path ===
        `organization/departmentSources/${encodeURIComponent(source)}/${action}`,
    );
  }

  public async answer(call: ApiCall): Promise<unknown> {
    const match =
      /^organization\/departmentSources\/([^/]+)\/(options|resolveNames)$/u.exec(
        call.path,
      );
    if (!match) return new Response('Not found', { status: 404 });
    this.calls.push(call);
    if (this.freeze?.(call)) {
      const frozen = this.respond(call, match);
      await new Promise<void>((resolve) => this.held.push(resolve));
      return frozen;
    }
    if (this.hold?.(call))
      await new Promise<void>((resolve) => this.held.push(resolve));
    return this.respond(call, match);
  }

  private respond(call: ApiCall, match: RegExpExecArray): unknown {
    this.before?.(call);
    const source = this.sources.get(decodeURIComponent(match[1]!));
    const status =
      source?.status ??
      (match[2] === 'resolveNames'
        ? source?.namesStatus
        : source?.optionsStatus);
    if (!source || status)
      return Response.json(
        {
          error: {
            reason: source?.reason ?? 'DEPARTMENT_ACCESS_DENIED',
            message: 'denied',
          },
        },
        { status: status ?? 403 },
      );
    const visible = new Set(
      [...source.ids].filter(
        (id) => this.departments.find((d) => d.id === id)?.status === 'active',
      ),
    );
    if (match[2] === 'options') {
      const q = String(call.query?.q ?? '').toLowerCase();
      const page = Number(call.query?.page ?? 1);
      const pageSize = Number(call.query?.pageSize ?? 20);
      const rows = this.departments.filter(
        (row) => visible.has(row.id) && row.name.toLowerCase().includes(q),
      );
      const data: DepartmentOption[] = rows
        .slice((page - 1) * pageSize, page * pageSize)
        .map((row) => ({
          ...this.label(row),
          status: 'active',
          parentId:
            row.parentId && visible.has(row.parentId) ? row.parentId : null,
          isMember: source.memberships?.has(row.id) ?? false,
          isMain: source.memberships?.get(row.id) ?? false,
        }));
      return {
        data,
        meta: { revision: this.revision, total: rows.length, page, pageSize },
      };
    }
    const ids = (call.json as { ids: string[] }).ids;
    const allowed = new Set([...visible, ...(source.labelIds ?? [])]);
    const rows = [...new Set(ids)].flatMap((id) => {
      const row = allowed.has(id) && this.departments.find((d) => d.id === id);
      return row ? [row] : [];
    });
    const meta = { revision: this.revision, total: rows.length };
    if (source.legacyNames) {
      // Code written against the original public types still compiles and is still read.
      const data: DepartmentLabelData[] = rows.map((row) => this.label(row));
      return { data, meta } satisfies DepartmentNamesResult;
    }
    const data = rows.map((row) => ({
      ...this.label(row),
      selectable: visible.has(row.id),
    }));
    return { data, meta } satisfies DepartmentNamesResult;
  }
}

const services = (app: ClientApplication) =>
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );

export async function renderBusiness(
  ui: ReactElement,
  fake: FakeDepartmentSources,
): Promise<
  Awaited<ReturnType<typeof renderWithApp>> & { switchIdentity: () => void }
> {
  const rendered = await renderWithApp(ui, {
    plugins: [organization()],
    services,
    fetch: answerApi((call) =>
      call.path === 'authorization/permissions'
        ? { data: { unrestricted: false, permissions: [] } }
        : fake.answer(call),
    ),
  });
  return {
    ...rendered,
    // What the authorization client does on sign-in, sign-out, an account switch or a permission change.
    switchIdentity: () =>
      rendered.app.container.resolve(authorizationClientToken).invalidate(),
  };
}

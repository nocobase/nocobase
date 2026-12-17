/**
 * Renders an organization page against an in-memory stand-in of `/api/organization`: a small tree, a few people and
 * their memberships. Writes change the stand-in, so a test sees what the page shows after reloading, and every call
 * is recorded. Rules beyond what the pages rely on stay with the server tests.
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
import { Route, Routes } from 'react-router';

import organization from '../../client/plugin.js';
import type { OrganizationRouteOptions } from '../../client/routes.js';
import type {
  DepartmentView,
  MemberView,
  UserDepartment,
} from '../../client/lib/api.js';

export const IDS = {
  root: '00000000-0000-4000-8000-000000000001',
  sales: '00000000-0000-4000-8000-000000000002',
  east: '00000000-0000-4000-8000-000000000003',
  support: '00000000-0000-4000-8000-000000000004',
} as const;

interface Person {
  readonly id: string;
  readonly nickname: string;
  readonly username: string;
}

export const PEOPLE: readonly Person[] = [
  { id: 'u1', nickname: 'Ada', username: 'ada' },
  { id: 'u2', nickname: 'Ben', username: 'ben' },
  { id: 'u3', nickname: 'Cy', username: 'cy' },
];

interface Membership {
  readonly userId: string;
  readonly departmentId: string;
  isHead: boolean;
  isMain: boolean;
}

export class FakeOrganization {
  public departments: { id: string; name: string; parentId: string | null }[] =
    [
      { id: IDS.root, name: 'Acme', parentId: null },
      { id: IDS.sales, name: 'Sales', parentId: IDS.root },
      { id: IDS.east, name: 'East', parentId: IDS.sales },
      { id: IDS.support, name: 'Support', parentId: IDS.root },
    ];
  public memberships: Membership[] = [
    { userId: 'u1', departmentId: IDS.sales, isHead: true, isMain: true },
    { userId: 'u2', departmentId: IDS.sales, isHead: false, isMain: true },
    { userId: 'u2', departmentId: IDS.east, isHead: false, isMain: false },
  ];
  public people: Person[] = [
    ...PEOPLE,
    { id: 'u4', nickname: 'Dee', username: 'dee' },
  ];
  public readonly calls: ApiCall[] = [];

  public view(): DepartmentView[] {
    return this.departments.map((row, sort) => {
      const head = this.memberships.find(
        (m) => m.departmentId === row.id && m.isHead,
      );
      const person = this.people.find((p) => p.id === head?.userId);
      return {
        ...row,
        sort,
        status: 'active',
        head: person ? { id: person.id, nickname: person.nickname } : null,
        memberCount: this.memberships.filter(
          (m) =>
            m.departmentId === row.id &&
            this.people.some((p) => p.id === m.userId),
        ).length,
        totalMemberCount: new Set(
          this.memberships
            .filter((m) => this.subtree(row.id).has(m.departmentId))
            .map((m) => m.userId),
        ).size,
        hasAssignments: this.memberships.some((m) => m.departmentId === row.id),
      };
    });
  }

  private subtree(id: string): Set<string> {
    const ids = new Set([id]);
    for (let grew = true; grew;) {
      grew = false;
      for (const row of this.departments)
        if (row.parentId && ids.has(row.parentId) && !ids.has(row.id)) {
          ids.add(row.id);
          grew = true;
        }
    }
    return ids;
  }

  private path(id: string): string[] {
    const names: string[] = [];
    for (
      let row = this.departments.find((d) => d.id === id);
      row;
      row = this.departments.find((d) => d.id === row!.parentId)
    )
      names.unshift(row.name);
    return names;
  }

  public departmentsOf(userId: string): UserDepartment[] {
    return this.memberships
      .filter((m) => m.userId === userId)
      .sort((a, b) => Number(b.isMain) - Number(a.isMain))
      .map((m) => ({
        id: m.departmentId,
        name: this.departments.find((d) => d.id === m.departmentId)!.name,
        path: this.path(m.departmentId),
        isMain: m.isMain,
        isHead: m.isHead,
      }));
  }

  private member(person: Person, scope?: Set<string>): MemberView {
    const own = this.memberships.filter(
      (m) => m.userId === person.id && (!scope || scope.has(m.departmentId)),
    );
    return {
      user: { ...person, email: `${person.username}@example.com` },
      isHead: own.some((m) => m.isHead),
      isMain: own.some((m) => m.isMain),
      departments: this.departmentsOf(person.id),
    };
  }

  private members(id: string, includeDescendants: boolean): MemberView[] {
    const scope = includeDescendants ? this.subtree(id) : new Set([id]);
    return this.people
      .filter((person) =>
        this.memberships.some(
          (m) => m.userId === person.id && scope.has(m.departmentId),
        ),
      )
      .map((person) => this.member(person, scope));
  }

  public answer(call: ApiCall): unknown {
    this.calls.push(call);
    const { method, path } = call;
    const body = (call.json ?? {}) as Record<string, unknown>;
    if (path === 'organization/departments' && method === 'GET')
      return { data: this.view() };
    if (path === 'organization/departments' && method === 'POST') {
      const row = {
        id: `00000000-0000-4000-8000-0000000001${this.departments.length}0`,
        name: String(body.name),
        parentId: (body.parentId as string | null) ?? null,
      };
      this.departments.push(row);
      return { data: { ...row, sort: 9, status: 'active' } };
    }
    if (path === 'organization/members' && method === 'GET') {
      const q = String(call.query?.q ?? '').toLowerCase();
      const matching = this.people.filter((p) =>
        [p.nickname, p.username, `${p.username}@example.com`].some((text) =>
          text.toLowerCase().includes(q),
        ),
      );
      const assigned = (p: Person) =>
        this.memberships.some((m) => m.userId === p.id);
      const rows =
        call.query?.unassigned === 'true'
          ? matching.filter((p) => !assigned(p))
          : matching;
      const page = Number(call.query?.page ?? 1);
      const pageSize = Number(call.query?.pageSize ?? 20);
      return {
        data: rows
          .slice((page - 1) * pageSize, page * pageSize)
          .map((p) => this.member(p)),
        meta: {
          total: rows.length,
          page,
          pageSize,
          counts: {
            all: matching.length,
            unassigned: matching.filter((p) => !assigned(p)).length,
          },
        },
      };
    }
    if (path === 'organization/members/transfer' && method === 'POST') {
      const target = String(body.departmentId);
      const done: string[] = [];
      const skipped: string[] = [];
      for (const userId of body.userIds as string[]) {
        const main = this.memberships.find(
          (m) => m.userId === userId && m.isMain,
        );
        if (main?.departmentId === target) {
          skipped.push(userId);
          continue;
        }
        done.push(userId);
        if (body.dryRun) continue;
        if (main) main.isMain = false;
        if (main && body.previousMain === 'end')
          this.memberships = this.memberships.filter((m) => m !== main);
        const there = this.memberships.find(
          (m) => m.userId === userId && m.departmentId === target,
        );
        if (there) there.isMain = true;
        else
          this.memberships.push({
            userId,
            departmentId: target,
            isHead: false,
            isMain: true,
          });
      }
      return {
        data: {
          done,
          skipped,
          changes: [...done, ...skipped].map((id) => `moved ${id}`),
          warnings: [],
        },
      };
    }
    const user = /^organization\/users\/([^/]+)\/departments$/u.exec(path);
    if (user && method === 'GET') {
      const data = this.departmentsOf(user[1]!);
      return { data, meta: { total: data.length } };
    }
    if (user && method === 'PUT') {
      const userId = user[1]!;
      const rows = body.rows as {
        departmentId: string;
        isMain: boolean;
        isHead: boolean;
      }[];
      const before = this.departmentsOf(userId);
      const changes = [
        ...rows
          .filter((row) => !before.some((d) => d.id === row.departmentId))
          .map((row) => `join ${row.departmentId}`),
        ...before
          .filter((d) => !rows.some((row) => row.departmentId === d.id))
          .map((d) => `leave ${d.id}`),
        ...rows
          .filter((row) =>
            before.some(
              (d) =>
                d.id === row.departmentId &&
                (d.isMain !== row.isMain || d.isHead !== row.isHead),
            ),
          )
          .map((row) => `change ${row.departmentId}`),
      ];
      if (!body.dryRun) {
        this.memberships = this.memberships.filter((m) => m.userId !== userId);
        for (const row of rows) {
          if (row.isHead)
            for (const m of this.memberships)
              if (m.departmentId === row.departmentId) m.isHead = false;
          this.memberships.push({ userId, ...row });
        }
      }
      return {
        data: {
          changes,
          warnings: rows.length ? [] : ['no departments left'],
          departments: this.departmentsOf(userId),
        },
      };
    }
    if (path === 'organization/search') {
      const q = String(call.query?.q ?? '').toLowerCase();
      return {
        data: {
          departments: [],
          users: this.people
            .filter((p) =>
              [p.nickname, p.username].some((text) =>
                text.toLowerCase().includes(q),
              ),
            )
            .slice(0, 20)
            .map((p) => ({
              ...p,
              email: `${p.username}@example.com`,
              departments: this.memberships
                .filter((m) => m.userId === p.id)
                .map((m) => ({
                  id: m.departmentId,
                  name: this.departments.find((d) => d.id === m.departmentId)!
                    .name,
                  path: [],
                  isMain: m.isMain,
                  isHead: m.isHead,
                })),
            })),
        },
      };
    }
    const match =
      /^organization\/departments\/([^/]+)(?:\/(move|members)(?:\/([^/]+))?)?$/u.exec(
        path,
      );
    if (!match) return new Response('Not found', { status: 404 });
    const [, id, sub, userId] = match;
    const department = this.departments.find((row) => row.id === id)!;
    if (!sub && method === 'PATCH') {
      department.name = String(body.name);
      return { data: department };
    }
    if (!sub && method === 'DELETE') {
      this.departments = this.departments.filter((row) => row.id !== id);
      return new Response(null, { status: 204 });
    }
    if (sub === 'move') {
      department.parentId = String(body.parentId);
      return { data: department };
    }
    if (sub === 'members' && !userId && method === 'GET') {
      const all = this.members(id!, call.query?.includeDescendants === 'true');
      const page = Number(call.query?.page ?? 1);
      const pageSize = Number(call.query?.pageSize ?? 20);
      return {
        data: all.slice((page - 1) * pageSize, page * pageSize),
        meta: {
          total: all.length,
          page,
          pageSize,
          counts: {
            withDescendants: this.members(id!, true).length,
            own: this.members(id!, false).length,
          },
          ...(call.query?.includePeopleTotal === 'true'
            ? { peopleTotal: this.people.length }
            : {}),
        },
      };
    }
    if (sub === 'members' && !userId && method === 'POST') {
      const added: string[] = [];
      const skipped: string[] = [];
      for (const user of body.userIds as string[]) {
        if (
          this.memberships.some(
            (m) => m.userId === user && m.departmentId === id,
          )
        ) {
          skipped.push(user);
          continue;
        }
        added.push(user);
        this.memberships.push({
          userId: user,
          departmentId: id!,
          isHead: false,
          isMain: !this.memberships.some((m) => m.userId === user),
        });
      }
      return { data: { added, skipped } };
    }
    const own = this.memberships.find(
      (m) => m.userId === userId && m.departmentId === id,
    );
    if (sub === 'members' && method === 'PATCH' && own) {
      if (body.isHead === true) {
        for (const m of this.memberships)
          if (m.departmentId === id) m.isHead = false;
        own.isHead = true;
      } else if (body.isHead === false) own.isHead = false;
      if (body.isMain === true) {
        for (const m of this.memberships)
          if (m.userId === userId) m.isMain = false;
        own.isMain = true;
      }
      return { data: {} };
    }
    if (sub === 'members' && method === 'DELETE') {
      this.memberships = this.memberships.filter((m) => m !== own);
      return new Response(null, { status: 204 });
    }
    return new Response('Not found', { status: 404 });
  }
}

const services = (app: ClientApplication) =>
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );

export function renderOrganizationPage(
  path: string,
  page: ReactElement,
  {
    actions = ['read', 'manage'],
    pages = ['departments', 'members'],
    fake = new FakeOrganization(),
    query = '',
    answer,
    routes,
    basePath,
    systemSettings,
  }: {
    readonly actions?: readonly string[];
    /** The settings pages the viewer may open. */
    readonly pages?: readonly ('departments' | 'members')[];
    readonly fake?: FakeOrganization;
    readonly query?: string;
    readonly answer?: (call: ApiCall) => unknown;
    /** Where the application mounts the pages, as `organization({ routes })` takes it. */
    readonly routes?: OrganizationRouteOptions;
    /** The application's base path, such as `/main`. */
    readonly basePath?: string;
    /** The Default template's `client.systemSettings`, such as `{ enabled: false }`. */
    readonly systemSettings?: {
      readonly enabled?: boolean;
      readonly entry?: string;
    };
  } = {},
) {
  const rendered = renderWithApp(
    <Routes>
      <Route path={path} element={page} />
    </Routes>,
    {
      plugins: [organization({ routes })],
      config: {
        ...(basePath ? { app: { basePath } } : {}),
        ...(systemSettings ? { systemSettings } : {}),
      },
      namespace: '@nocobase/app-plugin-organization',
      route: `${path}${query}`,
      services,
      fetch: answerApi((call) => {
        if (call.path === 'authorization/permissions')
          return {
            data: {
              unrestricted: false,
              permissions: [
                {
                  resource: { type: 'resource', id: 'organization' },
                  actions,
                },
                ...pages.map((page) => ({
                  resource: {
                    type: 'page',
                    id: `settings.organization.${page}`,
                  },
                  actions: ['access'],
                })),
              ],
            },
          };
        const custom = answer?.(call);
        if (custom !== undefined) return custom;
        return fake.answer(call);
      }),
    },
  );
  return { fake, rendered };
}

/** A drag event's data transfer, which jsdom does not provide. */
export function dataTransfer(): { dataTransfer: Record<string, unknown> } {
  return {
    dataTransfer: {
      setData: () => {},
      getData: () => '',
      effectAllowed: 'move',
      dropEffect: 'move',
    },
  };
}

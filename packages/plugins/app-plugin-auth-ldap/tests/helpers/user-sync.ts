// Runs user syncs of a test application the way the pages do, through the user sync API.
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { vi } from 'vitest';

import { ORIGIN } from './app.js';

export interface Answer {
  readonly status: number;
  readonly text: string;
  readonly body: any;
}

export interface Item {
  readonly externalId: string;
  readonly name: string;
  readonly result: string;
  readonly notes: readonly { readonly code: string }[];
}

export interface Synced {
  readonly id: string;
  readonly result: string | null;
  readonly phase: string | null;
  readonly users: Readonly<Record<string, Item>>;
  readonly departments: Readonly<Record<string, Item>>;
  readonly [field: string]: unknown;
}

/** What to do with everybody who may already have an account, and every department whose name is taken. */
export interface Choices {
  readonly users?: string;
  readonly departments?: 'rename' | 'ignoreOnce';
  /** Runs between the preview and the confirmation. */
  readonly beforeConfirm?: () => Promise<void>;
}

/** Fails with the whole answer when it is not one of `statuses`. */
function accepted(answer: Answer, ...statuses: readonly number[]): void {
  if (!statuses.includes(answer.status))
    throw new Error(`Answered ${answer.status}: ${answer.text}`);
}

/** A sync of a directory that is as it was the last time. */
export const NOTHING_TO_DO = {
  result: 'success',
  complete: true,
  users: {},
  departments: {},
};

export class SyncClient {
  private constructor(
    private readonly application: Application,
    private readonly admin: Awaited<ReturnType<typeof signIn>>,
  ) {}

  public static async signIn(app: {
    readonly application: Application;
    readonly fetch: (request: Request) => Response | Promise<Response>;
  }): Promise<SyncClient> {
    return new SyncClient(
      app.application,
      await signIn(app as never, DEFAULT_ADMIN_CREDENTIALS),
    );
  }

  public async send(
    method: string,
    path: string,
    json?: object,
  ): Promise<Answer> {
    const response = await this.admin.fetch(path, {
      method,
      headers: {
        origin: ORIGIN,
        ...(json ? { 'content-type': 'application/json' } : {}),
      },
      ...(json ? { body: JSON.stringify(json) } : {}),
    });
    const text = await response.text();
    return {
      status: response.status,
      text,
      body: text ? JSON.parse(text) : undefined,
    };
  }

  public async addSource(
    name: string,
    change: object = {},
  ): Promise<{ id: string }> {
    const answer = await this.send('POST', '/userSync/sources', {
      name,
      sourceType: 'ldap',
      connectionMode: 'authenticator',
      users: {
        enabled: true,
        linkByUsername: true,
        linkByEmail: true,
        createAccounts: true,
      },
      departments: {
        enabled: true,
        parentId: null,
        createDepartment: false,
        departmentName: null,
      },
      ...change,
    });
    accepted(answer, 201);
    return answer.body.data;
  }

  public async source(id: string): Promise<Record<string, unknown>> {
    return (await this.send('GET', `/userSync/sources/${id}`)).body.data;
  }

  public async updateSource(id: string, change: object): Promise<Answer> {
    const { version } = await this.source(id);
    return this.send('PATCH', `/userSync/sources/${id}`, {
      version,
      ...change,
    });
  }

  /** The defaults a form shows for an authenticator. */
  public async defaults(authenticator: string): Promise<object> {
    const answer = await this.send(
      'POST',
      '/userSync/sourceTypes/ldap/previewDefaults',
      { authenticator },
    );
    accepted(answer, 200);
    return answer.body.data.options;
  }

  public start(id: string): Promise<Answer> {
    return this.send('POST', `/userSync/sources/${id}/startSync`);
  }

  private async until(
    id: string,
    done: (run: Synced & { status: string }) => boolean,
  ): Promise<Synced & { status: string }> {
    return vi.waitFor(
      async () => {
        const run = (await this.send('GET', `/userSync/runs/${id}`)).body.data;
        if (!done(run)) throw new Error(`Not yet: ${JSON.stringify(run)}`);
        return run;
      },
      { timeout: 60_000, interval: 25 },
    );
  }

  /** A whole sync, or what is known of one that could not be read. */
  public async sync(
    { id: source }: { id: string },
    choices: Choices = {},
  ): Promise<Synced> {
    const started = await this.start(source);
    accepted(started, 202);
    const id = started.body.data.runId as string;
    let run = await this.until(
      id,
      (now) =>
        now.phase !== 'reading' &&
        (now.phase !== 'ready' ||
          Boolean(now.hasWrites) ||
          Number(now.reviewCount) + Number(now.departmentReviewCount) > 0),
    );
    if (run.status === 'draft' && run.phase === 'ready') {
      const review = (await this.send('GET', `/userSync/runs/${id}/review`))
        .body.data;
      const shown = await this.send('POST', `/userSync/runs/${id}/preview`, {
        users: review.users.map(({ position }: { position: number }) => ({
          item: position,
          action: choices.users ?? 'link',
        })),
        departments: review.departments.map(
          (item: { position: number; suggestedName: string }) => ({
            item: item.position,
            action: choices.departments ?? 'ignoreOnce',
            ...(choices.departments === 'rename'
              ? { newName: item.suggestedName }
              : {}),
          }),
        ),
      });
      accepted(shown, 200);
      await choices.beforeConfirm?.();
      const confirmed = await this.send(
        'POST',
        `/userSync/runs/${id}/confirm`,
        { planVersion: shown.body.data.planVersion },
      );
      accepted(confirmed, 200, 202);
      run = await this.until(id, ({ status }) => status === 'finished');
    }
    return {
      ...run,
      users: await this.items(id, 'user'),
      departments: await this.items(id, 'department'),
    };
  }

  private async items(id: string, kind: string): Promise<Record<string, Item>> {
    const { body } = await this.send(
      'GET',
      `/userSync/runs/${id}/items?pageSize=100&kind=${kind}`,
    );
    return Object.fromEntries(
      ((body?.data ?? []) as Item[]).map((item) => [item.name, item]),
    );
  }

  public select<T>(
    table: string,
    where: Readonly<Record<string, string>> = {},
  ): Promise<T[]> {
    let query = this.application.container
      .resolve(databaseManagerToken)
      .connection()
      .query.selectFrom(table)
      .selectAll();
    for (const [field, value] of Object.entries(where))
      query = query.where(field, '=', value);
    return query.execute<T>();
  }

  /** Every department by its path, such as `Sales/Retail`. */
  public async departments(): Promise<Record<string, string>> {
    const rows = (
      await this.select<{
        id: string;
        name: string;
        parentId: string | null;
        deletedAt: unknown;
      }>('departments')
    ).filter(({ deletedAt }) => !deletedAt);
    const path = (id: string | null): string => {
      const row = rows.find((other) => other.id === id);
      return row ? `${path(row.parentId)}/${row.name}` : '';
    };
    return Object.fromEntries(rows.map(({ id }) => [path(id).slice(1), id]));
  }

  /** The departments of a user, the primary one marked with `*`. */
  public async departmentsOf(userId: string): Promise<string[]> {
    const paths = Object.fromEntries(
      Object.entries(await this.departments()).map(([path, id]) => [id, path]),
    );
    return (
      await this.select<{
        departmentId: string;
        isPrimary: unknown;
        endedAt: unknown;
      }>('departmentAssignments', { userId })
    )
      .filter(({ endedAt }) => !endedAt)
      .map(
        ({ departmentId, isPrimary }) =>
          `${isPrimary ? '*' : ''}${paths[departmentId]}`,
      )
      .sort();
  }
}

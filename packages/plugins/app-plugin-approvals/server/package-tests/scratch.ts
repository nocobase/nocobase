/**
 * A throwaway approval engine for one test case (`docs/approval/spec/agent-and-dev.md` section 5.6): a SQLite database
 * in a temporary file with this plugin's migrations, the case's test users and roles, and the approval imported and
 * enabled. Nothing touches the application's own database. SQLite comes from `@nocobase/db-sqlite`, an optional peer:
 * without it `openScratch` throws `ScratchUnavailableError` and the runner reports the case as an error. A case that
 * starts nothing takes `openModelScratch` instead, which needs no database.
 */
import {
  scopeLookup,
  offlineUserParams,
  offlineRoleParams,
} from '../engine/assignees.js';
import { BUILT_IN_USER_SCOPE_TYPES } from '@nocobase/app-plugin-users/server/tokens';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  createDatabaseManager,
  createMigrator,
  type DatabaseManager,
} from '@nocobase/db';
import {
  createRepositoryLifecycleStore,
  LifecycleRuntime,
} from '@nocobase/lifecycle';

import { ServiceContainer } from '@nocobase/service-provider';

import { MAIN_CONNECTION } from '../../shared/definition/access.js';
import { ApprovalFunctions } from '../code/functions.js';
import { ApprovalHookRuntime } from '../code/hook-runtime.js';
import {
  seedHookReceipts,
  seedHookTables,
  type FunctionStubs,
  type RecordsFixture,
} from './hook-fixtures.js';
import { hasErrors } from '../../shared/definition/problems.js';
import type { Flow } from '../../shared/definition/types.js';
import { COLLECTIONS, USER_COLLECTION } from '../../shared/names.js';
import { compileVersion } from '../compiler/compile.js';
import { FlowCompiler } from '../compiler/index.js';
import type { FlowModel } from '../compiler/model.js';
import { checkApprovalPackageFully } from '../code/check.js';
import type {
  ApprovalCheckContext,
  ApprovalPackage,
} from '../definitions/check.js';
import { missingEnv, storeEnv, versionFiles } from '../definitions/env.js';
import {
  ApprovalDefinitionsService,
  type ImportResult,
} from '../definitions/service.js';
import { documentLifecycle } from '../documents/lifecycle.js';
import { ApprovalViews } from '../documents/views.js';
import { renderRecipientMessages } from '../notifications/index.js';
import { NOTICE_CHANNEL_ORDER } from '../../shared/notifications/templates.js';
import { ApprovalEngine } from '../engine/engine.js';
import {
  createPeopleDirectory,
  type ApprovalPeopleDirectory,
} from '../engine/people.js';
import type { TestPeople } from './cases.js';

export class ScratchUnavailableError extends Error {
  public constructor(cause: unknown) {
    super(
      `Test cases that run an approval need SQLite (@nocobase/db-sqlite), which this deployment does not have: ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    this.name = 'ScratchUnavailableError';
  }
}

/** What importing the approval gave, as far as a case needs it. */
export type ScratchImport = Pick<
  ImportResult,
  'status' | 'problems' | 'activated' | 'missingEnv'
>;

interface RecordedNotice {
  readonly documentId: string;
  readonly type: string;
  readonly to: string;
  readonly channel: string;
  readonly title: string;
  readonly body: string;
}

export interface Scratch {
  /** Absent on a scratch without a database (`openModelScratch`). */
  readonly database?: DatabaseManager;
  readonly views?: ApprovalViews;
  readonly notices?: readonly RecordedNotice[];
  readonly engine: ApprovalEngine;
  /** The extensions the engine runs with. */
  readonly runtime?: import('../spi.js').ApprovalExtensionRegistry | undefined;
  readonly calls?: readonly { name: string; args: unknown }[];
  readonly fixtures?: RecordsFixture;
  /** The approval as the engine runs it; undefined when it did not import. */
  readonly model: () => Promise<FlowModel | undefined>;
  /** The test user id of an alias. */
  readonly userId: (alias: string) => string;
  /** The alias of a test user id; the id itself for someone else. */
  readonly alias: (id: string) => string;
  readonly imported: ScratchImport;
  destroy(): Promise<void>;
}

/** The plugin's migrations, from the sources or from `dist/`. */
const MIGRATIONS = path.resolve(
  import.meta.dirname,
  '../../database/migrations',
);

const idOf = (alias: string): string => `t-${alias}`;

function fixtureDirectory(people: TestPeople) {
  const roles = new Map<string, string[]>();
  const byId = new Map<string, string>();
  for (const [alias, actor] of Object.entries(people.actors)) {
    const id = idOf(alias);
    byId.set(id, alias);
    for (const role of new Set(actor.roles)) {
      const members = roles.get(role) ?? [];
      members.push(id);
      roles.set(role, members);
    }
  }
  const resolveScope: NonNullable<
    ApprovalPeopleDirectory['resolveScope']
  > = async (conditions, _subjectId, nodeKey) => {
    const members = new Set<string>();
    for (const { type, params } of conditions) {
      const location = `User scope "${type}" at node "${nodeKey}".`;
      if (type === BUILT_IN_USER_SCOPE_TYPES.users) {
        const parsed = offlineUserParams.safeParse(params);
        if (!parsed.success)
          throw new Error(`${location} ${parsed.error.message}`);
        for (const entry of parsed.data.userIds) {
          const id = byId.has(entry) ? entry : idOf(entry);
          if (byId.has(id)) members.add(id);
        }
      } else if (type === BUILT_IN_USER_SCOPE_TYPES.role) {
        const parsed = offlineRoleParams.safeParse(params);
        if (!parsed.success)
          throw new Error(`${location} ${parsed.error.message}`);
        if (parsed.data.scope !== 'app')
          throw new Error(location + ' Unknown fixture role scope.');
        for (const role of parsed.data.roles) {
          const ids = roles.get(role);
          if (!ids)
            throw new Error(`${location} Unknown fixture role "${role}".`);
          for (const id of ids) members.add(id);
        }
      } else
        throw new Error(
          `${location} The fixture has no provider for this condition type.`,
        );
    }
    return [...members];
  };
  return { roles, byId, resolveScope };
}

export async function openScratch(options: {
  readonly pkg: ApprovalPackage;
  readonly userScopes?: ApprovalCheckContext['userScopes'];
  readonly people: TestPeople;
  readonly records: RecordsFixture;
  readonly stubs: FunctionStubs;
  readonly actions?: import('../engine/actions.js').ApprovalActions | undefined;
  readonly functions?: ApprovalFunctions | undefined;
  readonly clock: () => Date;
  /** The application's default language, which the locale keys are checked in; `en-US` when absent. */
  readonly defaultLocale?: string | undefined;
  readonly extensions?:
    readonly import('../spi.js').ApprovalCheckExtension[] | undefined;
}): Promise<Scratch> {
  let sqlite: typeof import('@nocobase/db-sqlite').sqlite;
  try {
    ({ sqlite } = await import('@nocobase/db-sqlite'));
  } catch (error) {
    throw new ScratchUnavailableError(error);
  }
  const calls: { name: string; args: unknown }[] = [];
  const functions = await (
    options.functions ?? new ApprovalFunctions()
  ).substitute(options.stubs, (call) => calls.push(call));
  const external = Object.entries(options.records.connections);
  if (Object.hasOwn(options.records.connections, MAIN_CONNECTION))
    throw new Error('Use collections for main database fixtures.');
  const main = MAIN_CONNECTION;
  const directory = await mkdtemp(path.join(tmpdir(), 'approval-flows-test-'));
  const database = createDatabaseManager({
    default: main,
    connections: {
      [main]: sqlite({ filename: path.join(directory, 'main.sqlite') }),
      ...Object.fromEntries(
        external.map(([name], index) => [
          name,
          sqlite({
            filename: path.join(directory, `external-${index}.sqlite`),
          }),
        ]),
      ),
    },
  });
  const destroy = async () => {
    await database.destroy().catch(() => undefined);
    await rm(directory, { recursive: true, force: true });
  };
  try {
    await createMigrator({
      database,
      connection: main,
      sources: [
        {
          packageName: '@nocobase/app-plugin-approvals',
          directory: MIGRATIONS,
        },
      ],
    }).latest();
    const connection = database.connection();
    await connection.builder.createCollection(USER_COLLECTION, (table) => {
      table.string('id', { length: 64 }).primary().notNull();
      table.string('username');
      table.string('name');
      table.string('nickname');
      table.string('email');
      table.datetimeTz('disabledAt');
      table.datetimeTz('deletedAt');
      table.string('kind').notNull().defaultTo('person');
    });
    const aliases = Object.keys(options.people.actors);
    const users = connection.repository(USER_COLLECTION);
    for (const alias of aliases)
      await users.createOne({
        values: {
          id: idOf(alias),
          username: alias,
          name: alias,
          nickname: alias,
          email: `${alias}@example.test`,
          disabledAt: null,
        },
      });
    const { roles, byId, resolveScope } = fixtureDirectory(options.people);

    await seedHookTables(connection, options.records.collections);
    for (const [name, collections] of external) {
      const db = database.connection(name);
      await seedHookTables(db, collections);
      await seedHookReceipts(db);
    }
    const holder: { engine?: ApprovalEngine } = {};
    const runtime = new LifecycleRuntime({
      store: createRepositoryLifecycleStore(database, {
        collections: {
          transitions: COLLECTIONS.transitions,
          effectRuns: COLLECTIONS.effectRuns,
        },
      }),
    });
    const outbox = options.extensions
      ?.find((ext) => ext.createTestOutbox)
      ?.createTestOutbox?.(database, async (id) => {
        await runtime.runEffect(id);
      });
    runtime.register(
      documentLifecycle(
        () => holder.engine?.hooks() ?? {},
        outbox?.effect(functions.deliveryHandler(new ServiceContainer())),
      ),
    );
    const definitions = new ApprovalDefinitionsService({
      database,
      compiler: new FlowCompiler(),
      usesScope: scopeLookup(options.extensions),
      nodeTypes: options.extensions?.[0]?.runtime.nodeTypes,
      lock: (_name, work) => work(),
      checkContext: () =>
        Promise.resolve({
          roles: new Set(roles.keys()),
          ...(options.actions
            ? {
                actionExtensions: options.actions.options(),
                noticeExtensions: options.actions.notices.list(),
              }
            : {}),

          hookDatabase: database,
          functions: functions.list(),
          ...(options.userScopes ? { userScopes: options.userScopes } : {}),
          ...(options.defaultLocale
            ? { defaultLocale: options.defaultLocale }
            : {}),
          ...(options.extensions ? { extensions: options.extensions } : {}),
        }),
      envFile: undefined,
      clock: options.clock,
    });
    const people = createPeopleDirectory({
      connection: () => database.connection(),
      resolveScope,
      roleMembers: (role) => Promise.resolve(roles.get(role) ?? []),
    });
    const notices: RecordedNotice[] = [];
    const engine = new ApprovalEngine({
      simulateNodes: true,
      extensions: options.extensions?.find((e) => e.runtime)?.runtime,
      actions: options.actions,
      notifier: () => ({
        channelTypes: NOTICE_CHANNEL_ORDER,
        async send(batch) {
          for (const notice of batch) {
            const locale = options.defaultLocale ?? 'en-US';
            for (const id of notice.userIds) {
              const person = (snapshot: typeof notice.applicant) =>
                snapshot?.id === id
                  ? snapshot
                  : snapshot?.nickname
                    ? { nickname: snapshot.nickname }
                    : undefined;
              const messages = renderRecipientMessages(
                notice,
                id,
                locale,
                locale,
                {},
                'https://app.example.test/approvals/' +
                  String(notice.document.id),
                person(notice.applicant),
                person(notice.actor),
                options.actions?.notices.defaults(),
              );
              for (const channel of notice.channelTypes)
                notices.push({
                  documentId: String(notice.document.id),
                  type: notice.extension?.event ?? notice.type,
                  to: byId.get(id) ?? id,
                  channel,
                  ...messages[channel],
                });
            }
          }
        },
      }),
      database,
      runtime,
      definitions,
      people,
      hookRuntime: new ApprovalHookRuntime({
        reserved: options.extensions?.find((e) => e.runtime)?.runtime
          .reservedHookCollections,
        functions,
        container: new ServiceContainer(),
        ...(outbox ? { outbox } : {}),

        ...(options.defaultLocale
          ? { defaultLocale: options.defaultLocale }
          : {}),
      }),
      clock: options.clock,
    });
    holder.engine = engine;

    // The package's own environment files name the people of a real environment; the test names its own.
    const files = testFiles(options.pkg, options.people);
    const imported = await definitions.importPackage(
      { key: options.pkg.key, files },
      { activate: true, source: 'import' },
    );
    await connection.repository(COLLECTIONS.settings).updateMany({
      filter: { key: options.pkg.key },
      values: { enabled: true },
    });
    return {
      database,
      engine,
      views: new ApprovalViews({ database, engine, definitions }),
      notices,
      calls,
      fixtures: options.records,
      runtime: options.extensions?.find((e) => e.runtime)?.runtime,
      model: () => definitions.versionFor(options.pkg.key),
      userId: idOf,
      alias: (id) => byId.get(id) ?? id,
      imported,
      destroy,
    };
  } catch (error) {
    await destroy();
    throw error;
  }
}

/** The package's files with the test people's environment in place of its own environment files. */
function testFiles(
  pkg: ApprovalPackage,
  people: TestPeople,
): Map<string, string> {
  const files = new Map(
    [...pkg.files].filter(([file]) => !/^env(?:\.[^/]+)?\.json$/.test(file)),
  );
  if (people.env) files.set('env.json', JSON.stringify(people.env));
  return files;
}

/**
 * A scratch without a database, for cases that start nothing (`path`, `visible`): the approval checked and compiled
 * in memory, the test people answering for roles and users. Needs no SQLite, so these cases run everywhere.
 */
export async function openModelScratch(options: {
  readonly pkg: ApprovalPackage;
  readonly userScopes?: ApprovalCheckContext['userScopes'];
  readonly people: TestPeople;
  readonly clock: () => Date;
  /** The application's default language, which the locale keys are checked in; `en-US` when absent. */
  readonly defaultLocale?: string | undefined;
  readonly extensions?:
    readonly import('../spi.js').ApprovalCheckExtension[] | undefined;
}): Promise<Scratch> {
  const { roles, byId, resolveScope } = fixtureDirectory(options.people);
  const files = testFiles(options.pkg, options.people);
  const problems = await checkApprovalPackageFully(
    { key: options.pkg.key, files },
    {
      roles: new Set(roles.keys()),
      ...(options.userScopes ? { userScopes: options.userScopes } : {}),
      ...(options.defaultLocale
        ? { defaultLocale: options.defaultLocale }
        : {}),
      ...(options.extensions ? { extensions: options.extensions } : {}),
    },
  );
  let model: FlowModel | undefined;
  let missing: ScratchImport['missingEnv'] = [];
  if (!hasErrors(problems)) {
    const { env } = await storeEnv(people(files), (usernames) =>
      Promise.resolve(
        new Map(
          usernames
            .filter((username) => byId.has(idOf(username)))
            .map((username) => [username, idOf(username)]),
        ),
      ),
    );
    const usesScope = scopeLookup(options.extensions);
    missing = missingEnv(
      JSON.parse(files.get('flow.json')!) as Flow,
      env,
      usesScope,
    );
    if (missing.length === 0)
      model = compileVersion(
        {
          id: 'test',
          key: options.pkg.key,
          hash: 'test',
          envHash: 'test',
          files: versionFiles(files),
          env,
        },
        usesScope,
        options.extensions?.[0]?.runtime.nodeTypes,
      );
  }
  const directory: ApprovalPeopleDirectory = {
    resolveScope,
    usersInRole: (role) => Promise.resolve(roles.get(role) ?? []),
    isActive: (userId) => Promise.resolve(byId.has(userId)),
  };
  // The engine reads the applicant's fields for conditions on `applicant.*`; nothing else of the database.
  const users = {
    connection: () => ({
      repository: () => ({
        findOne: ({ filter }: { filter: { id: string } }) => {
          const alias = byId.get(filter.id);
          return Promise.resolve(
            alias
              ? {
                  id: filter.id,
                  username: alias,
                  name: alias,
                  nickname: alias,
                  email: `${alias}@example.test`,
                }
              : undefined,
          );
        },
      }),
    }),
  };
  const engine = new ApprovalEngine({
    simulateNodes: true,
    extensions: options.extensions?.find((e) => e.runtime)?.runtime,
    database: users as never,
    runtime: {
      transaction: () =>
        Promise.reject(
          new Error('This case has no database: it cannot start a document.'),
        ),
    },
    definitions: {
      model: () => Promise.reject(new Error('No stored versions here.')),
      versionFor: () => Promise.resolve(model),
    },
    people: directory,
    clock: options.clock,
  });
  return {
    engine,
    runtime: options.extensions?.find((e) => e.runtime)?.runtime,
    model: () => Promise.resolve(model),
    userId: idOf,
    alias: (id) => byId.get(id) ?? id,
    imported: {
      status: hasErrors(problems) ? 'invalid' : 'created',
      problems,
      activated: model !== undefined,
      missingEnv: missing,
    },
    destroy: () => Promise.resolve(),
  };
}

function people(files: ReadonlyMap<string, string>) {
  const text = files.get('env.json');
  return text === undefined
    ? undefined
    : (JSON.parse(text) as Parameters<typeof storeEnv>[0]);
}

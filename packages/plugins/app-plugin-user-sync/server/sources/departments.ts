import type {
  DirectoryChange,
  DirectoryDraft,
} from '@nocobase/app-plugin-department/server/tokens';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';

/** A current membership, as the department plugin stores it. */
export interface DirectoryAssignment {
  readonly id: string;
  readonly userId: string;
  readonly departmentId: string;
  readonly isPrimary: boolean;
  readonly isLeader: boolean;
  readonly startedAt: string;
}

/** What user sync needs from the department plugin, which is optional. */
export interface DepartmentDirectory {
  /** The departments that exist, each with its ancestors. */
  find(ids: readonly string[]): Promise<ReadonlyMap<string, readonly string[]>>;
  /** Every department, in no particular order. */
  list(): Promise<
    readonly {
      readonly id: string;
      readonly name: string;
      readonly ancestorIds: readonly string[];
    }[]
  >;
  /** The current memberships of these people, or of everybody. */
  assignments(
    db: DatabaseConnection,
    userIds?: readonly string[],
  ): Promise<readonly DirectoryAssignment[]>;
  /** The people who would report to each other after `change`, in order; nothing is written. */
  findCycle(
    db: DatabaseConnection,
    change: (draft: DirectoryDraft) => void,
  ): Promise<readonly string[] | undefined>;
  /**
   * Changes the directory in one transaction, under its lock. `saved` runs in it once everything is written; an error
   * of either rolls all of it back. The change log of departments sums a change of the `operation` `userSync` up as one
   * sync.
   */
  write(
    actorId: string,
    change: (draft: DirectoryDraft, db: DatabaseConnection) => Promise<void>,
    saved: (change: DirectoryChange, db: DatabaseConnection) => Promise<void>,
    operation?: 'userSync',
  ): Promise<void>;
}

/** How many people one statement names. */
const USER_BATCH = 500;

/** The department plugin's directory, or `undefined` while the application does not have or enable the plugin. */
export async function connectDepartments(
  container: ServiceContainer,
): Promise<DepartmentDirectory | undefined> {
  const loaded = await Promise.all([
    import('@nocobase/app-plugin-department/server/tokens'),
    import('@nocobase/app-plugin-department/server/directory-operations'),
  ]).catch((error: unknown) => {
    if (isNotInstalled(error)) return undefined;
    throw error;
  });
  if (!loaded) return undefined;
  const [
    { departmentExtensionsToken, departmentQueryServiceToken },
    { readDirectory, checkDirectory },
  ] = loaded;
  if (!container.has(departmentExtensionsToken)) return undefined;
  return {
    async find(ids) {
      if (ids.length === 0) return new Map();
      const found = await container
        .resolve(departmentQueryServiceToken)
        .departmentsById(ids);
      return new Map(
        Object.values(found).map(({ id, ancestorIds }) => [id, ancestorIds]),
      );
    },
    async list() {
      const { departments } = await readDirectory(
        container,
        container.resolve(databaseManagerToken).connection(),
      );
      return [...departments.values()];
    },
    assignments: readAssignments,
    async findCycle(db, change) {
      const before = await readDirectory(container, db);
      const after = structuredClone(before);
      change(after);
      return checkDirectory(before, after).find(
        ({ reason }) => reason === 'REPORTING_CYCLE',
      )?.ids;
    },
    async write(actorId, change, saved, operation) {
      const extensions = container.resolve(departmentExtensionsToken);
      let own: DatabaseConnection | undefined;
      // Listeners hear of everybody's changes; the transaction tells which one is this.
      const remove = extensions.changeListeners.add(async (written, db) => {
        if (db === own) await saved(written, db);
      });
      try {
        await extensions.mutate(
          actorId,
          async (draft, db) => {
            own = db;
            await change(draft, db);
          },
          { operation },
        );
      } finally {
        remove();
      }
    },
  };
}

/**
 * Read from the table: the plugin's services return either the ID of a membership or the time it started, and only to
 * the day, while the earliest one has to be found among several of a day.
 */
async function readAssignments(
  db: DatabaseConnection,
  userIds?: readonly string[],
): Promise<readonly DirectoryAssignment[]> {
  const select = () =>
    db.query
      .selectFrom('departmentAssignments')
      .select([
        'id',
        'userId',
        'departmentId',
        'isPrimary',
        'isLeader',
        'startedAt',
      ])
      .where('endedAt', 'is', null);
  type Row = Omit<DirectoryAssignment, 'startedAt'> & {
    readonly startedAt: Date;
  };
  const rows: Row[] = [];
  if (!userIds) rows.push(...(await select().execute<Row>()));
  else
    for (let start = 0; start < userIds.length; start += USER_BATCH)
      rows.push(
        ...(await select()
          .where('userId', 'in', userIds.slice(start, start + USER_BATCH))
          .execute<Row>()),
      );
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    departmentId: row.departmentId,
    isPrimary: Boolean(row.isPrimary),
    isLeader: Boolean(row.isLeader),
    startedAt: new Date(row.startedAt).toISOString(),
  }));
}

function isNotInstalled(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error.code === 'ERR_MODULE_NOT_FOUND' ||
      error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') &&
    error.message.includes('@nocobase/app-plugin-department')
  );
}

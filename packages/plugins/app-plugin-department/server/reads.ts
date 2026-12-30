import type { DatabaseConnection as Db } from '@nocobase/db';
import type { NodeRow } from '../shared/rules.js';
import type { Input } from './routes/schemas.js';
import {
  current,
  ancestors,
  group,
  readTree,
  persons,
  version,
  fail,
  type Person,
  type Assignment,
  type JobTitle,
} from './storage.js';
import type { DepartmentExtensions } from './tokens.js';

function person(p: Person) {
  return {
    id: p.id,
    name: p.name,
    username: p.username ?? '',
    disabled: !!p.disabledAt,
  };
}
function path(tree: Map<string, NodeRow>, id: string) {
  return [...ancestors(tree, id), id].map((k) => tree.get(k)?.name).join('/');
}
function activePeople(db: Db) {
  return db.query
    .selectFrom('user')
    .where('kind', '=', 'person')
    .where('deletedAt', 'is', null);
}
async function leaders(db: Db, rows: Assignment[]) {
  const names = new Map(
    (
      await persons(db, [
        ...new Set(rows.filter((r) => r.isLeader).map((r) => r.userId)),
      ])
    ).map((p) => [p.id, person(p)]),
  );
  const result = new Map<string, ReturnType<typeof person>[]>();
  for (const r of rows) {
    const user = names.get(r.userId);
    if (!user || !r.isLeader) continue;
    const list = result.get(r.departmentId) ?? [];
    list.push(user);
    result.set(r.departmentId, list);
  }
  return result;
}
export async function department(db: Db, id: string): Promise<unknown> {
  const tree = await readTree(db);
  const r = tree.get(id);
  if (!r || r.deletedAt) fail('NOT_FOUND');
  const rows = await current(db, { departmentId: id });
  return {
    data: {
      id,
      name: r.name,
      parentId: r.parentId,
      path: path(tree, id),
      leaders: (await leaders(db, rows)).get(id) ?? [],
      memberCount: rows.length,
      membersVersion: version(rows),
    },
  };
}
export async function directory(db: Db): Promise<unknown> {
  const tree = await readTree(db);
  const rows = await db.query
    .selectFrom('departmentAssignments')
    .select(['userId', 'departmentId', 'isLeader'])
    .where('endedAt', 'is', null)
    .execute<Assignment>();
  const heads = await leaders(db, rows);
  const active = [...tree.values()]
    .filter((r) => !r.deletedAt)
    .sort((a, b) => a.sort - b.sort);
  const counts = new Map(active.map((d) => [d.id, new Set<string>()]));
  for (const r of rows) counts.get(r.departmentId)?.add(r.userId);
  for (const [id, set] of counts)
    for (const parent of ancestors(tree, id))
      for (const user of set) counts.get(parent)?.add(user);
  const all = Number(
    (
      await activePeople(db)
        .select((eb) => [eb.fn.countAll().as('total')])
        .executeTakeFirst()
    )?.total ?? 0,
  );
  const assigned = new Set(rows.map((r) => r.userId)).size;
  return {
    data: {
      departments: active.map(({ id, name, parentId, sort }) => ({
        id,
        name,
        parentId,
        sort,
        headcount: counts.get(id)!.size,
        leaders: heads.get(id) ?? [],
      })),
      totals: { all, assigned, unassigned: all - assigned },
    },
    meta: { total: active.length },
  };
}
async function memberViews(
  db: Db,
  tree: Map<string, NodeRow>,
  people: Person[],
  scope?: Set<string>,
) {
  const rows = people.length
    ? await db.query
        .selectFrom('departmentAssignments')
        .selectAll()
        .where('endedAt', 'is', null)
        .where(
          'userId',
          'in',
          people.map((p) => p.id),
        )
        .execute<Assignment>()
    : [];
  const assignments = group(
    scope ? rows.filter((r) => scope.has(r.departmentId)) : rows,
  );
  const jobTitles = new Map(
    (await db.repository<JobTitle>('departmentJobTitles').findMany()).map(
      (p) => [p.id, p],
    ),
  );
  return people.map((p) => ({
    user: person(p),
    assignments: (assignments.get(p.id) ?? [])
      .map((r) => {
        const pos = jobTitles.get(r.jobTitleId ?? '');
        return {
          id: r.id,
          departmentId: r.departmentId,
          departmentPath: path(tree, r.departmentId),
          jobTitleId: r.jobTitleId,
          jobTitleName: pos?.name ?? null,
          jobTitleEnabled: pos?.enabled ?? null,
          isPrimary: !!r.isPrimary,
          isLeader: !!r.isLeader,
        };
      })
      .sort(
        (a, b) =>
          Number(b.isPrimary) - Number(a.isPrimary) ||
          a.departmentPath.localeCompare(b.departmentPath),
      ),
  }));
}
export async function editor(
  db: Db,
  id: string,
  ext: DepartmentExtensions,
): Promise<unknown> {
  const people = await persons(db, [id]);
  if (!people.length) fail('NOT_FOUND');
  const [item] = await memberViews(db, await readTree(db), people);
  const extensions: Record<string, unknown> = Object.create(null) as Record<
    string,
    unknown
  >;
  for (const entry of ext.memberEditor.list())
    extensions[entry.key] = await entry.load(id, db);
  return { data: { ...item, extensions } };
}
type Filter = Input<'ListMembers'> & Partial<Input<'ListPeople'>>;
type PeopleQuery = ReturnType<typeof activePeople>;
type PeoplePage = { people: Person[]; total: number };
const personColumns = ['id', 'name', 'username', 'disabledAt', 'departmentId'];
/** One page of the matching people by name across all of them, as the viewer's language orders names. */
async function peopleByName(
  query: PeopleQuery,
  { page, pageSize }: Filter,
  descending: boolean,
  locale?: string,
): Promise<PeoplePage> {
  // Databases collate names differently, so only the IDs and names are read and ordered here.
  const names = await query
    .select(['id', 'name'])
    .execute<Pick<Person, 'id' | 'name'>>();
  const { compare } = new Intl.Collator(locale);
  const direction = descending ? -1 : 1;
  const ids = names
    .sort(
      (a, b) => direction * compare(a.name, b.name) || (a.id < b.id ? -1 : 1),
    )
    .slice((page - 1) * pageSize, page * pageSize)
    .map((p) => p.id);
  const rows = ids.length
    ? await query.where('id', 'in', ids).select(personColumns).execute<Person>()
    : [];
  const byId = new Map(rows.map((p) => [p.id, p]));
  return {
    people: ids.flatMap((id) => byId.get(id) ?? []),
    total: names.length,
  };
}
/** One page of the matching people by primary department path and then name, unassigned people first. */
async function peopleByDepartment(
  query: PeopleQuery,
  tree: Map<string, NodeRow>,
  { page, pageSize }: Filter,
): Promise<PeoplePage> {
  // Locate the page by ordered primary-department buckets before loading any personal details.
  const buckets = await query
    .select((eb) => ['departmentId', eb.fn.countAll().as('n')])
    .groupBy('departmentId')
    .execute<{ departmentId: string | null; n: number }>();
  const sorted = buckets
    .map((b) => ({
      ...b,
      path: b.departmentId ? path(tree, b.departmentId) : '',
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
  const total = sorted.reduce((n, b) => n + Number(b.n), 0);
  let skip = (page - 1) * pageSize;
  const people: Person[] = [];
  for (const b of sorted) {
    if (skip >= Number(b.n)) {
      skip -= Number(b.n);
      continue;
    }
    const part = query.where(
      'departmentId',
      b.departmentId ? '=' : 'is',
      b.departmentId,
    );
    people.push(
      ...(await part
        .select(personColumns)
        .orderBy('name')
        .orderBy('id')
        .offset(skip)
        .limit(pageSize - people.length)
        .execute<Person>()),
    );
    skip = 0;
    if (people.length === pageSize) break;
  }
  return { people, total };
}
async function page(
  db: Db,
  tree: Map<string, NodeRow>,
  q: Filter,
  candidates: boolean,
  locale?: string,
) {
  const { page, pageSize, departmentId } = q;
  const filter = !candidates || q.scope === 'department';
  if (q.scope === 'department' && !departmentId) fail('INVALID_INPUT');
  if (
    departmentId &&
    (!tree.has(departmentId) || tree.get(departmentId)?.deletedAt)
  )
    fail('NOT_FOUND');
  const scope =
    departmentId && filter
      ? new Set(
          [...tree.values()]
            .filter(
              (r) =>
                !r.deletedAt &&
                (r.id === departmentId ||
                  (q.includeDescendants === 'true' &&
                    ancestors(tree, r.id).includes(departmentId))),
            )
            .map((r) => r.id),
        )
      : undefined;
  let query = activePeople(db);
  if (q.userId) query = query.where('id', '=', q.userId);
  const search = q.search;
  const pattern = search
    ? `%${search.replace(db.dialect === 'mssql' ? /[!%_[]/gu : /[!%_]/gu, '!$&')}%`
    : undefined;
  if (pattern)
    query = query.where((eb) =>
      eb.or([
        eb.fn.escapedLike(eb.fn.lower('name'), eb.fn.lower(eb.val(pattern))),
        eb.fn.escapedLike(
          eb.fn.lower('username'),
          eb.fn.lower(eb.val(pattern)),
        ),
      ]),
    );
  if (q.assignment === 'unassigned' || q.scope === 'unassigned')
    query = query.where('departmentId', 'is', null);
  if (q.assignment === 'assigned')
    query = query.where('departmentId', 'is not', null);
  if (scope)
    query = query.where((eb) => {
      let sub = eb
        .selectFrom('departmentAssignments')
        .select('id')
        .whereRef('departmentAssignments.userId', '=', 'user.id')
        .where('endedAt', 'is', null);
      if (q.includeDescendants === 'true')
        sub = sub.where((eb) =>
          eb.exists(
            eb
              .selectFrom('departmentScopeEntries')
              .select('id')
              .where('ancestorId', '=', departmentId!)
              .whereRef(
                'departmentScopeEntries.departmentId',
                '=',
                'departmentAssignments.departmentId',
              ),
          ),
        );
      else sub = sub.where('departmentId', '=', departmentId!);
      return eb.exists(sub);
    });
  const { people, total } = q.orderBy
    ? await peopleByName(query, q, q.orderBy === 'name desc', locale)
    : await peopleByDepartment(query, tree, q);
  const members = await memberViews(
    db,
    tree,
    people,
    candidates ? undefined : scope,
  );
  return {
    data: candidates
      ? members.map(({ user, assignments }) => {
          const primary = assignments.find((r) => r.isPrimary);
          return {
            ...user,
            primaryDepartmentPath: primary?.departmentPath ?? null,
            jobTitleName: primary?.jobTitleName ?? null,
            ...(departmentId
              ? {
                  inDepartment: assignments.some(
                    (a) => a.departmentId === departmentId,
                  ),
                }
              : {}),
          };
        })
      : members,
    meta: { total, page, pageSize },
  };
}
export async function list(
  db: Db,
  q: Filter,
  candidates: boolean,
  locale?: string,
): Promise<unknown> {
  return page(db, await readTree(db), q, candidates, locale);
}
export async function search(
  db: Db,
  q: Input<'SearchDirectory'>,
): Promise<unknown> {
  const tree = await readTree(db);
  const rows = [...tree.values()].filter(
    (r) => !r.deletedAt && r.name.toLowerCase().includes(q.q.toLowerCase()),
  );
  const people = await page(
    db,
    tree,
    { page: 1, pageSize: q.limit, search: q.q },
    true,
  );
  return {
    data: {
      departments: {
        items: rows
          .slice(0, q.limit)
          .map(({ id, name }) => ({ id, name, path: path(tree, id) })),
        total: rows.length,
      },
      people: { items: people.data, total: people.meta.total },
    },
  };
}
export async function jobTitles(
  db: Db,
  q: Input<'ListJobTitles'>,
  locale?: string,
): Promise<unknown> {
  const all = await db.repository<JobTitle>('departmentJobTitles').findMany();
  const enabled = all.filter((r) => r.enabled).length;
  // Counted for every job title before the page is cut, so a count can order all of them.
  const usage = db.query
    .selectFrom('departmentAssignments')
    .where('jobTitleId', 'is not', null)
    .groupBy('jobTitleId');
  const used = new Set(
    (await usage.select('jobTitleId').execute<{ jobTitleId: string }>()).map(
      (r) => r.jobTitleId,
    ),
  );
  const holders = new Map(
    (
      await usage
        .where('endedAt', 'is', null)
        .select((eb) => [
          'jobTitleId',
          eb.fn.count('userId').distinct().as('people'),
          eb.fn.count('departmentId').distinct().as('departments'),
        ])
        .execute<{ jobTitleId: string; people: number; departments: number }>()
    ).map((r) => [r.jobTitleId, r]),
  );
  const rows = all
    .filter(
      (p) =>
        (!q.status || p.enabled === (q.status === 'enabled')) &&
        (!q.search || p.name.toLowerCase().includes(q.search.toLowerCase())),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ id, name, enabled }) => ({
      id,
      name,
      enabled,
      activeCount: Number(holders.get(id)?.people ?? 0),
      departmentCount: Number(holders.get(id)?.departments ?? 0),
      everUsed: used.has(id),
    }));
  if (q.orderBy) {
    const [field, descending] = q.orderBy.split(' ') as [
      'name' | 'activeCount' | 'departmentCount',
      'desc'?,
    ];
    const { compare } = new Intl.Collator(locale);
    const direction = descending ? -1 : 1;
    // Equal counts are by name, ascending in both directions.
    rows.sort((a, b) =>
      field === 'name'
        ? direction * compare(a.name, b.name)
        : direction * (a[field] - b[field]) || compare(a.name, b.name),
    );
  }
  const { page, pageSize } = q;
  return {
    data: rows.slice((page - 1) * pageSize, page * pageSize),
    meta: {
      total: rows.length,
      page,
      pageSize,
      counts: { all: all.length, enabled, disabled: all.length - enabled },
    },
  };
}

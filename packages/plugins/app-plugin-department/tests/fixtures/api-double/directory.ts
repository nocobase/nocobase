/**
 * An in-memory stand-in for the community department directory behind `/api/departments`, answering the request and
 * response shapes of the design's section 7 (`departmentGetTree` ... `departmentDeleteJobTitle`). The management
 * pages are developed and verified against it until the transactional directory service is integrated; it keeps the
 * observable rules the pages depend on (multi-root tree, unique names, one primary department, enabled job titles,
 * member dispositions with an expected version, cycle refusal) and nothing more: no persistence, locks or permissions.
 */

export interface DirectoryPerson {
  readonly id: string;
  name: string;
  readonly username: string;
  disabled: boolean;
  /** Service accounts and deleted accounts cannot join departments. */
  readonly kind?: 'person' | 'service';
}

export interface DirectoryDepartment {
  readonly id: string;
  name: string;
  parentId: string | null;
  sort: number;
  deleted?: boolean;
}

export interface DirectoryJobTitle {
  readonly id: string;
  name: string;
  enabled: boolean;
}

export interface DirectoryAssignment {
  readonly id: string;
  readonly userId: string;
  departmentId: string;
  jobTitleId: string | null;
  isPrimary: boolean;
  isLeader: boolean;
  readonly startedAt: number;
  endedAt: number | null;
}

export interface DirectorySeed {
  readonly people: readonly DirectoryPerson[];
  readonly departments: readonly DirectoryDepartment[];
  readonly jobTitles: readonly DirectoryJobTitle[];
  readonly assignments: readonly Omit<
    DirectoryAssignment,
    'endedAt' | 'startedAt'
  >[];
}

/**
 * A refusal with the standard error body's status, reason and metadata. The metadata matches the directory service:
 * `name` (the job title) for JOB_TITLE_DISABLED, `chain` for REPORTING_CYCLE, `count` for MEMBER_DISPOSITION_REQUIRED.
 */
export class DirectoryError extends Error {
  public readonly status: number;
  public readonly reason: string;
  public readonly metadata: Readonly<Record<string, unknown>>;
  public constructor(
    status: number,
    reason: string,
    message: string,
    metadata: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'DirectoryError';
    this.status = status;
    this.reason = reason;
    this.metadata = metadata;
  }
}

export type Target = 'leave' | { readonly departmentId: string };

export interface RemoveInput {
  readonly members: {
    readonly default?: Target;
    readonly groups: readonly {
      readonly to: Target;
      readonly assignmentIds: readonly string[];
    }[];
    readonly expected: { readonly count: number; readonly version: string };
  };
  readonly records:
    | { readonly mode: 'transfer'; readonly departmentId: string }
    | { readonly mode: 'archive' };
}

export interface AssignmentView {
  readonly id: string;
  readonly departmentId: string;
  readonly departmentPath: string;
  readonly jobTitleId: string | null;
  readonly jobTitleName: string | null;
  readonly jobTitleEnabled: boolean;
  readonly isPrimary: boolean;
  readonly isLeader: boolean;
}

export interface UserView {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly disabled: boolean;
}

export interface ListMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface PersonRef {
  readonly id: string;
  readonly name: string;
  readonly disabled: boolean;
}

export interface TreeView {
  readonly departments: readonly {
    readonly id: string;
    readonly name: string;
    readonly parentId: string | null;
    readonly sort: number;
    readonly headcount: number;
    readonly leaders: readonly PersonRef[];
  }[];
  readonly totals: {
    readonly all: number;
    readonly assigned: number;
    readonly unassigned: number;
  };
}

export interface SearchView {
  readonly departments: {
    readonly items: readonly {
      readonly id: string;
      readonly name: string;
      readonly path: string;
    }[];
    readonly total: number;
  };
  readonly people: {
    readonly items: readonly (UserView & {
      readonly primaryDepartmentPath: string | null;
    })[];
    readonly total: number;
  };
}

export interface MemberPageView {
  readonly data: readonly {
    readonly user: UserView;
    readonly assignments: readonly AssignmentView[];
  }[];
  readonly meta: ListMeta;
}

export interface DepartmentView {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly path: string;
  readonly leaders: readonly PersonRef[];
  readonly memberCount: number;
  readonly membersVersion: string;
}

export interface PersonOptionView extends UserView {
  readonly primaryDepartmentPath: string | null;
  readonly jobTitleName: string | null;
  readonly inDepartment?: boolean;
}

export interface MemberView {
  readonly user: UserView;
  readonly assignments: readonly AssignmentView[];
  readonly extensions: Readonly<Record<string, unknown>>;
}

export interface JobTitleView {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly activeCount: number;
  readonly departmentCount: number;
  readonly everUsed: boolean;
}

export interface JobTitlePageView {
  readonly data: readonly JobTitleView[];
  readonly meta: ListMeta & {
    readonly counts: {
      readonly all: number;
      readonly enabled: number;
      readonly disabled: number;
    };
  };
}

const bad = (
  reason: string,
  message: string,
  metadata?: Record<string, unknown>,
): DirectoryError => new DirectoryError(400, reason, message, metadata);

/** A small stable hash, standing in for the server's SHA-256 prefix of the sorted assignment ids. */
function version(ids: readonly string[]): string {
  let hash = 2166136261;
  for (const char of [...ids].sort().join(',')) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export class DirectoryDouble {
  private readonly persons = new Map<string, DirectoryPerson>();
  private readonly departments = new Map<string, DirectoryDepartment>();
  private readonly jobTitles = new Map<string, DirectoryJobTitle>();
  private assignments: DirectoryAssignment[] = [];
  private sequence = 0;
  private clock = 1;
  /** Where the records of deleted departments went, for inspection in tests. */
  public readonly recordDispositions: Map<string, RemoveInput['records']> =
    new Map();

  public constructor(seed: DirectorySeed) {
    for (const person of seed.people)
      this.persons.set(person.id, { ...person });
    for (const department of seed.departments)
      this.departments.set(department.id, { ...department });
    for (const jobTitle of seed.jobTitles)
      this.jobTitles.set(jobTitle.id, { ...jobTitle });
    this.assignments = seed.assignments.map((assignment) => ({
      ...assignment,
      startedAt: this.clock++,
      endedAt: null,
    }));
  }

  private id(prefix: string): string {
    this.sequence += 1;
    return `${prefix}-${Date.now().toString(36)}-${this.sequence}`;
  }

  private active(): DirectoryAssignment[] {
    return this.assignments.filter((assignment) => assignment.endedAt === null);
  }

  private live(): DirectoryDepartment[] {
    return [...this.departments.values()].filter(
      (department) => !department.deleted,
    );
  }

  private requireDepartment(id: string, status = 404): DirectoryDepartment {
    const department = this.departments.get(id);
    if (!department || department.deleted)
      throw new DirectoryError(
        status,
        status === 404 ? 'NOT_FOUND' : 'REFERENCED_RESOURCE_NOT_FOUND',
        'Department not found.',
        { departmentId: id },
      );
    return department;
  }

  private path(id: string): string {
    const names: string[] = [];
    const seen = new Set<string>();
    for (
      let current = this.departments.get(id);
      current && !seen.has(current.id);
      current = current.parentId
        ? this.departments.get(current.parentId)
        : undefined
    ) {
      seen.add(current.id);
      names.unshift(current.name);
    }
    return names.join('/');
  }

  private descendants(id: string): Set<string> {
    const result = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const department of this.live())
        if (
          department.parentId &&
          result.has(department.parentId) &&
          !result.has(department.id)
        ) {
          result.add(department.id);
          grew = true;
        }
    }
    return result;
  }

  private person(id: string): DirectoryPerson {
    const person = this.persons.get(id);
    if (!person)
      throw new DirectoryError(404, 'NOT_FOUND', 'Person not found.', {
        userId: id,
      });
    return person;
  }

  private userView(person: DirectoryPerson): UserView {
    return {
      id: person.id,
      name: person.name,
      username: person.username,
      disabled: person.disabled,
    };
  }

  private realPeople(): DirectoryPerson[] {
    return [...this.persons.values()].filter(
      (person) => person.kind !== 'service',
    );
  }

  private assignmentView(assignment: DirectoryAssignment): AssignmentView {
    const jobTitle = assignment.jobTitleId
      ? this.jobTitles.get(assignment.jobTitleId)
      : undefined;
    return {
      id: assignment.id,
      departmentId: assignment.departmentId,
      departmentPath: this.path(assignment.departmentId),
      jobTitleId: assignment.jobTitleId,
      jobTitleName: jobTitle?.name ?? null,
      jobTitleEnabled: jobTitle?.enabled ?? true,
      isPrimary: assignment.isPrimary,
      isLeader: assignment.isLeader,
    };
  }

  /** Primary first, then by department path. */
  private ordered(
    assignments: readonly DirectoryAssignment[],
  ): DirectoryAssignment[] {
    return [...assignments].sort(
      (a, b) =>
        Number(b.isPrimary) - Number(a.isPrimary) ||
        this.path(a.departmentId).localeCompare(this.path(b.departmentId)),
    );
  }

  private paginate<T>(
    items: readonly T[],
    page: number,
    pageSize: number,
  ): { data: T[]; meta: ListMeta } {
    return {
      data: items.slice((page - 1) * pageSize, page * pageSize),
      meta: { total: items.length, page, pageSize } satisfies ListMeta,
    };
  }

  /** Refuses a head relation that would make someone their own superior (the department edges of the design). */
  private assertNoCycle(): void {
    const active = this.active();
    const superiorsOf = (userId: string): string[] => {
      const primary = active.find((a) => a.userId === userId && a.isPrimary);
      if (!primary) return [];
      let department: DirectoryDepartment | undefined = this.departments.get(
        primary.departmentId,
      );
      const leads = (id: string) =>
        active
          .filter((a) => a.departmentId === id && a.isLeader)
          .map((a) => a.userId);
      // A head of their own primary department reports to the heads above it.
      if (primary.isLeader)
        department = department?.parentId
          ? this.departments.get(department.parentId)
          : undefined;
      while (department) {
        const heads = leads(department.id).filter((id) => id !== userId);
        if (heads.length) return heads;
        department = department.parentId
          ? this.departments.get(department.parentId)
          : undefined;
      }
      return [];
    };
    for (const start of new Set(active.map((a) => a.userId))) {
      const chain = [start];
      const seen = new Set([start]);
      let current = superiorsOf(start)[0];
      while (current) {
        chain.push(current);
        if (current === start)
          throw new DirectoryError(
            400,
            'REPORTING_CYCLE',
            'This change would create a reporting loop.',
            {
              chain: chain.map((id) => this.persons.get(id)?.name ?? id),
            },
          );
        if (seen.has(current)) break;
        seen.add(current);
        current = superiorsOf(current)[0];
      }
    }
  }

  /** Runs a write; a refusal anywhere restores the state before it (the transaction of the real directory). */
  private write<T>(change: () => T): T {
    const before = {
      departments: new Map(
        [...this.departments].map(([key, value]) => [key, { ...value }]),
      ),
      jobTitles: new Map(
        [...this.jobTitles].map(([key, value]) => [key, { ...value }]),
      ),
      assignments: this.assignments.map((assignment) => ({ ...assignment })),
    };
    try {
      const result = change();
      this.assertNoCycle();
      return result;
    } catch (error) {
      this.departments.clear();
      for (const [key, value] of before.departments)
        this.departments.set(key, value);
      this.jobTitles.clear();
      for (const [key, value] of before.jobTitles)
        this.jobTitles.set(key, value);
      this.assignments = before.assignments;
      throw error;
    }
  }

  // ---- Reads -------------------------------------------------------------------------------------------------------

  public tree(): TreeView {
    const active = this.active();
    const people = this.realPeople();
    const assigned = new Set(active.map((a) => a.userId));
    return {
      departments: this.live().map((department) => {
        const scope = this.descendants(department.id);
        return {
          id: department.id,
          name: department.name,
          parentId: department.parentId,
          sort: department.sort,
          headcount: new Set(
            active
              .filter((a) => scope.has(a.departmentId))
              .map((a) => a.userId),
          ).size,
          leaders: active
            .filter((a) => a.departmentId === department.id && a.isLeader)
            .map((a) => {
              const person = this.person(a.userId);
              return {
                id: person.id,
                name: person.name,
                disabled: person.disabled,
              };
            }),
        };
      }),
      totals: {
        all: people.length,
        assigned: people.filter((person) => assigned.has(person.id)).length,
        unassigned: people.filter((person) => !assigned.has(person.id)).length,
      },
    };
  }

  public search(q: string, limit = 5): SearchView {
    const needle = q.trim().toLowerCase();
    const departments = this.live().filter((department) =>
      department.name.toLowerCase().includes(needle),
    );
    const people = this.realPeople().filter(
      (person) =>
        person.name.toLowerCase().includes(needle) ||
        person.username.toLowerCase().includes(needle),
    );
    return {
      departments: {
        items: departments.slice(0, limit).map((department) => ({
          id: department.id,
          name: department.name,
          path: this.path(department.id),
        })),
        total: departments.length,
      },
      people: {
        items: people.slice(0, limit).map((person) => {
          const primary = this.active().find(
            (a) => a.userId === person.id && a.isPrimary,
          );
          return {
            ...this.userView(person),
            primaryDepartmentPath: primary
              ? this.path(primary.departmentId)
              : null,
          };
        }),
        total: people.length,
      },
    };
  }

  public members(query: {
    departmentId?: string;
    includeDescendants?: boolean;
    assignment?: 'all' | 'assigned' | 'unassigned';
    userId?: string;
    orderBy?: string;
    page: number;
    pageSize: number;
  }): MemberPageView {
    const active = this.active();
    let people = this.realPeople();
    let shown = (assignment: DirectoryAssignment) => assignment.userId !== '';
    if (query.userId)
      people = people.filter((person) => person.id === query.userId);
    else if (query.departmentId) {
      if (
        !this.departments.get(query.departmentId) ||
        this.departments.get(query.departmentId)?.deleted
      )
        throw bad('REFERENCED_RESOURCE_NOT_FOUND', 'Department not found.', {
          departmentId: query.departmentId,
        });
      const scope =
        query.includeDescendants === false
          ? new Set([query.departmentId])
          : this.descendants(query.departmentId);
      shown = (assignment) => scope.has(assignment.departmentId);
      const inScope = new Set(active.filter(shown).map((a) => a.userId));
      people = people.filter((person) => inScope.has(person.id));
    } else if (
      query.assignment === 'assigned' ||
      query.assignment === 'unassigned'
    ) {
      const assigned = new Set(active.map((a) => a.userId));
      people = people.filter(
        (person) =>
          assigned.has(person.id) === (query.assignment === 'assigned'),
      );
    }
    const primaryPath = (person: DirectoryPerson) => {
      const primary = active.find((a) => a.userId === person.id && a.isPrimary);
      return primary ? this.path(primary.departmentId) : '￿';
    };
    // Heads of the department first when one is selected, then by primary department path and name.
    const leads = (person: DirectoryPerson) =>
      query.departmentId
        ? Number(
            active.some(
              (a) =>
                a.userId === person.id &&
                a.departmentId === query.departmentId &&
                a.isLeader,
            ),
          )
        : 0;
    people.sort(
      (a, b) =>
        leads(b) - leads(a) ||
        Number(primaryPath(a) === '￿') - Number(primaryPath(b) === '￿') ||
        primaryPath(a).split('/').length - primaryPath(b).split('/').length ||
        primaryPath(a).localeCompare(primaryPath(b)) ||
        a.name.localeCompare(b.name),
    );
    if (query.orderBy) {
      const direction = query.orderBy.endsWith(' desc') ? -1 : 1;
      people.sort((a, b) => direction * a.name.localeCompare(b.name));
    }
    const page = this.paginate(people, query.page, query.pageSize);
    return {
      data: page.data.map((person) => ({
        user: this.userView(person),
        assignments: this.ordered(
          active.filter((a) => a.userId === person.id && shown(a)),
        ).map((a) => this.assignmentView(a)),
      })),
      meta: page.meta,
    };
  }

  public department(id: string): DepartmentView {
    const department = this.requireDepartment(id);
    const current = this.active().filter((a) => a.departmentId === id);
    return {
      id: department.id,
      name: department.name,
      parentId: department.parentId,
      path: this.path(department.id),
      leaders: current
        .filter((a) => a.isLeader)
        .map((a) => {
          const person = this.person(a.userId);
          return {
            id: person.id,
            name: person.name,
            disabled: person.disabled,
          };
        }),
      memberCount: current.length,
      membersVersion: version(current.map((a) => a.id)),
    };
  }

  public people(query: {
    search?: string;
    scope?: 'all' | 'unassigned' | 'department';
    departmentId?: string;
    includeDescendants?: boolean;
    page: number;
    pageSize: number;
  }): { readonly data: readonly PersonOptionView[]; readonly meta: ListMeta } {
    const active = this.active();
    const needle = query.search?.trim().toLowerCase() ?? '';
    let people = this.realPeople().filter(
      (person) =>
        !needle ||
        person.name.toLowerCase().includes(needle) ||
        person.username.toLowerCase().includes(needle),
    );
    if (query.scope === 'unassigned') {
      const assigned = new Set(active.map((a) => a.userId));
      people = people.filter((person) => !assigned.has(person.id));
    } else if (query.scope === 'department' && query.departmentId) {
      const scope = query.includeDescendants
        ? this.descendants(query.departmentId)
        : new Set([query.departmentId]);
      const members = new Set(
        active.filter((a) => scope.has(a.departmentId)).map((a) => a.userId),
      );
      people = people.filter((person) => members.has(person.id));
    }
    people.sort((a, b) => a.name.localeCompare(b.name));
    const page = this.paginate(people, query.page, query.pageSize);
    return {
      data: page.data.map((person) => {
        const primary = active.find(
          (a) => a.userId === person.id && a.isPrimary,
        );
        const jobTitle = primary?.jobTitleId
          ? this.jobTitles.get(primary.jobTitleId)
          : undefined;
        return {
          ...this.userView(person),
          primaryDepartmentPath: primary
            ? this.path(primary.departmentId)
            : null,
          jobTitleName: jobTitle?.name ?? null,
          ...(query.departmentId
            ? {
                inDepartment: active.some(
                  (a) =>
                    a.userId === person.id &&
                    a.departmentId === query.departmentId,
                ),
              }
            : {}),
        };
      }),
      meta: page.meta,
    };
  }

  /**
   * The business people list (`departmentListPeopleCandidates`): enabled people only, by name then ID, each with
   * nothing beyond who they are. The department and its descendants, the IDs and the search narrow one list, and its
   * total counts that list. The double has no row policy: every enabled person counts as viewable.
   */
  public candidates(query: {
    departmentId?: string;
    includeDescendants: boolean;
    q?: string;
    ids?: readonly string[];
    page: number;
    pageSize: number;
  }): {
    readonly data: readonly { id: string; name: string; username: string }[];
    readonly meta: ListMeta;
  } {
    const needle = query.q?.trim().toLowerCase() ?? '';
    let people = this.realPeople().filter(
      (person) =>
        !person.disabled &&
        (!needle ||
          person.name.toLowerCase().includes(needle) ||
          person.username.toLowerCase().includes(needle)),
    );
    if (query.departmentId !== undefined) {
      this.requireDepartment(query.departmentId);
      const scope = query.includeDescendants
        ? this.descendants(query.departmentId)
        : new Set([query.departmentId]);
      const members = new Set(
        this.active()
          .filter((a) => scope.has(a.departmentId))
          .map((a) => a.userId),
      );
      people = people.filter((person) => members.has(person.id));
    }
    if (query.ids) {
      const ids = new Set(query.ids);
      people = people.filter((person) => ids.has(person.id));
    }
    people.sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
    // Looking people up by ID answers one page of up to 50, as the directory does.
    const page = query.ids
      ? this.paginate(people, 1, 50)
      : this.paginate(people, query.page, query.pageSize);
    return {
      data: page.data.map(({ id, name, username }) => ({ id, name, username })),
      meta: page.meta,
    };
  }

  public member(userId: string): MemberView {
    const person = this.person(userId);
    return {
      user: this.userView(person),
      assignments: this.ordered(
        this.active().filter((a) => a.userId === userId),
      ).map((a) => this.assignmentView(a)),
      extensions: {},
    };
  }

  public jobTitlesList(query: {
    page: number;
    pageSize: number;
    status?: 'enabled' | 'disabled';
    search?: string;
    orderBy?: string;
  }): JobTitlePageView {
    const all = [...this.jobTitles.values()];
    const needle = query.search?.trim().toLowerCase() ?? '';
    const matching = all.filter(
      (jobTitle) => !needle || jobTitle.name.toLowerCase().includes(needle),
    );
    const filtered = matching.filter(
      (jobTitle) =>
        !query.status || jobTitle.enabled === (query.status === 'enabled'),
    );
    if (query.orderBy) {
      const [field, descending] = query.orderBy.split(' ') as [
        'name' | 'activeCount' | 'departmentCount',
        string?,
      ];
      const views = new Map(
        filtered.map((item) => [item.id, this.jobTitleView(item)]),
      );
      filtered.sort((left, right) => {
        const a = views.get(left.id)!;
        const b = views.get(right.id)!;
        const order =
          field === 'name' ? a.name.localeCompare(b.name) : a[field] - b[field];
        return descending ? -order : order;
      });
    }
    const page = this.paginate(filtered, query.page, query.pageSize);
    // The counts cover every job title whatever the search, as the directory service's do.
    return {
      data: page.data.map((jobTitle) => this.jobTitleView(jobTitle)),
      meta: {
        ...page.meta,
        counts: {
          all: all.length,
          enabled: all.filter((jobTitle) => jobTitle.enabled).length,
          disabled: all.filter((jobTitle) => !jobTitle.enabled).length,
        },
      },
    };
  }

  private jobTitleView(jobTitle: DirectoryJobTitle): JobTitleView {
    const holders = this.active().filter((a) => a.jobTitleId === jobTitle.id);
    return {
      id: jobTitle.id,
      name: jobTitle.name,
      enabled: jobTitle.enabled,
      activeCount: new Set(holders.map((a) => a.userId)).size,
      departmentCount: new Set(holders.map((a) => a.departmentId)).size,
      everUsed: this.assignments.some((a) => a.jobTitleId === jobTitle.id),
    };
  }

  // ---- Writes ------------------------------------------------------------------------------------------------------

  private assertName(
    name: string,
    parentId: string | null,
    except?: string,
  ): string {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 100)
      throw bad('INVALID_INPUT', 'Name is required (1-100 characters).');
    if (trimmed.includes('/'))
      throw bad(
        'DEPARTMENT_NAME_INVALID',
        'Department names cannot contain "/".',
      );
    if (
      this.live().some(
        (department) =>
          department.id !== except &&
          department.parentId === parentId &&
          department.name === trimmed,
      )
    )
      throw new DirectoryError(
        409,
        'DEPARTMENT_NAME_TAKEN',
        'A department with this name exists.',
        { name: trimmed },
      );
    return trimmed;
  }

  public createDepartment(input: { name: string; parentId: string | null }): {
    readonly id: string;
    readonly name: string;
    readonly parentId: string | null;
  } {
    return this.write(() => {
      if (input.parentId) this.requireDepartment(input.parentId, 400);
      const name = this.assertName(input.name, input.parentId);
      const department: DirectoryDepartment = {
        id: this.id('d'),
        name,
        parentId: input.parentId,
        sort: Math.max(0, ...this.live().map((item) => item.sort)) + 1,
      };
      this.departments.set(department.id, department);
      return {
        id: department.id,
        name: department.name,
        parentId: department.parentId,
      };
    });
  }

  public updateDepartment(
    id: string,
    input: { name?: string; parentId?: string | null; leaderIds?: string[] },
  ): DepartmentView {
    return this.write(() => {
      const department = this.requireDepartment(id);
      const parentId =
        input.parentId === undefined ? department.parentId : input.parentId;
      if (parentId) {
        this.requireDepartment(parentId, 400);
        if (this.descendants(id).has(parentId))
          throw bad(
            'DEPARTMENT_PARENT_INVALID',
            'The parent cannot be this department or below it.',
          );
      }
      if (input.name !== undefined || parentId !== department.parentId)
        department.name = this.assertName(
          input.name ?? department.name,
          parentId,
          id,
        );
      department.parentId = parentId;
      if (input.leaderIds) {
        const wanted = new Set(input.leaderIds);
        for (const userId of wanted) {
          const person = this.person(userId);
          if (person.kind === 'service')
            throw bad(
              'USER_NOT_ELIGIBLE',
              'This account cannot join departments.',
            );
        }
        const current = this.active().filter((a) => a.departmentId === id);
        for (const assignment of current)
          assignment.isLeader = wanted.has(assignment.userId);
        for (const userId of wanted)
          if (!current.some((a) => a.userId === userId)) {
            const hasAny = this.active().some((a) => a.userId === userId);
            this.assignments.push({
              id: this.id('a'),
              userId,
              departmentId: id,
              jobTitleId: null,
              isPrimary: !hasAny,
              isLeader: true,
              startedAt: this.clock++,
              endedAt: null,
            });
          }
      }
      return this.department(id);
    });
  }

  public removeDepartment(id: string, input: RemoveInput): void {
    this.write(() => {
      const department = this.requireDepartment(id);
      if (this.live().some((item) => item.parentId === id))
        throw bad(
          'DEPARTMENT_HAS_CHILDREN',
          'Move or delete the sub-departments first.',
        );
      const current = this.active().filter((a) => a.departmentId === id);
      if (
        input.members.expected.count !== current.length ||
        input.members.expected.version !== version(current.map((a) => a.id))
      )
        throw new DirectoryError(
          409,
          'MEMBERS_CHANGED',
          'Members have changed.',
        );
      const targetOf = new Map<string, Target>();
      for (const group of input.members.groups)
        for (const assignmentId of group.assignmentIds) {
          if (targetOf.has(assignmentId))
            throw bad('INVALID_INPUT', 'An assignment appears in two groups.');
          if (!current.some((a) => a.id === assignmentId))
            throw bad(
              'REFERENCED_RESOURCE_NOT_FOUND',
              'The assignment is not in this department.',
            );
          targetOf.set(assignmentId, group.to);
        }
      const missing = current.filter((a) => !targetOf.has(a.id)).length;
      if (!input.members.default && missing > 0)
        throw bad(
          'MEMBER_DISPOSITION_REQUIRED',
          'Choose where every member goes.',
          { count: missing },
        );
      const checkTarget = (target: Target) => {
        if (target !== 'leave') {
          if (target.departmentId === id)
            throw bad(
              'INVALID_INPUT',
              'Members cannot stay in a deleted department.',
            );
          this.requireDepartment(target.departmentId, 400);
        }
      };
      if (input.members.default) checkTarget(input.members.default);
      for (const target of targetOf.values()) checkTarget(target);
      if (input.records.mode === 'transfer') {
        if (input.records.departmentId === id)
          throw bad('INVALID_INPUT', 'Records cannot go to this department.');
        this.requireDepartment(input.records.departmentId, 400);
      }
      const now = this.clock++;
      for (const assignment of current) {
        const target = targetOf.get(assignment.id) ?? input.members.default!;
        const wasPrimary = assignment.isPrimary;
        assignment.endedAt = now;
        assignment.isPrimary = false;
        assignment.isLeader = false;
        if (target === 'leave') {
          if (wasPrimary) {
            const next = this.active()
              .filter((a) => a.userId === assignment.userId)
              .sort((a, b) => a.startedAt - b.startedAt)[0];
            if (next) next.isPrimary = true;
          }
          continue;
        }
        const existing = this.active().find(
          (a) =>
            a.userId === assignment.userId &&
            a.departmentId === target.departmentId,
        );
        if (existing) {
          if (wasPrimary) existing.isPrimary = true;
          existing.jobTitleId ??= assignment.jobTitleId;
        } else
          this.assignments.push({
            id: this.id('a'),
            userId: assignment.userId,
            departmentId: target.departmentId,
            jobTitleId: assignment.jobTitleId,
            isPrimary: wasPrimary,
            isLeader: false,
            startedAt: now,
            endedAt: null,
          });
      }
      department.deleted = true;
      this.recordDispositions.set(id, input.records);
    });
  }

  public addMembers(
    departmentId: string,
    members: readonly {
      userId: string;
      jobTitleId: string | null;
      isLeader: boolean;
    }[],
  ): { readonly added: number } {
    return this.write(() => {
      this.requireDepartment(departmentId);
      for (const member of members) {
        const person = this.person(member.userId);
        if (person.kind === 'service')
          throw bad(
            'USER_NOT_ELIGIBLE',
            'This account cannot join departments.',
          );
        if (
          this.active().some(
            (a) =>
              a.userId === member.userId && a.departmentId === departmentId,
          )
        )
          throw bad('ASSIGNMENT_DUPLICATED', 'Already in this department.');
        if (member.jobTitleId) {
          const jobTitle = this.jobTitles.get(member.jobTitleId);
          if (!jobTitle)
            throw bad('REFERENCED_RESOURCE_NOT_FOUND', 'Job title not found.');
          if (!jobTitle.enabled)
            throw bad('JOB_TITLE_DISABLED', 'The job title is disabled.', {
              name: jobTitle.name,
            });
        }
        const hasAny = this.active().some((a) => a.userId === member.userId);
        this.assignments.push({
          id: this.id('a'),
          userId: member.userId,
          departmentId,
          jobTitleId: member.jobTitleId,
          isPrimary: !hasAny,
          isLeader: member.isLeader,
          startedAt: this.clock++,
          endedAt: null,
        });
      }
      return { added: members.length };
    });
  }

  public replaceAssignments(
    userId: string,
    input: {
      assignments: readonly {
        departmentId: string;
        jobTitleId: string | null;
        isPrimary: boolean;
        isLeader: boolean;
      }[];
    },
  ): MemberView {
    return this.write(() => {
      this.person(userId);
      const rows = input.assignments;
      if (new Set(rows.map((row) => row.departmentId)).size !== rows.length)
        throw bad('INVALID_INPUT', 'A department appears twice.');
      if (rows.length && rows.filter((row) => row.isPrimary).length !== 1)
        throw bad(
          'PRIMARY_DEPARTMENT_REQUIRED',
          'Exactly one primary department is required.',
        );
      const current = this.active().filter((a) => a.userId === userId);
      const now = this.clock++;
      for (const row of rows) {
        this.requireDepartment(row.departmentId, 400);
        const existing = current.find(
          (a) => a.departmentId === row.departmentId,
        );
        if (row.jobTitleId && row.jobTitleId !== existing?.jobTitleId) {
          const jobTitle = this.jobTitles.get(row.jobTitleId);
          if (!jobTitle)
            throw bad('REFERENCED_RESOURCE_NOT_FOUND', 'Job title not found.');
          if (!jobTitle.enabled)
            throw bad('JOB_TITLE_DISABLED', 'The job title is disabled.', {
              name: jobTitle.name,
            });
        }
        if (existing) {
          existing.jobTitleId = row.jobTitleId;
          existing.isPrimary = row.isPrimary;
          existing.isLeader = row.isLeader;
        } else
          this.assignments.push({
            id: this.id('a'),
            userId,
            departmentId: row.departmentId,
            jobTitleId: row.jobTitleId,
            isPrimary: row.isPrimary,
            isLeader: row.isLeader,
            startedAt: now,
            endedAt: null,
          });
      }
      for (const assignment of current)
        if (!rows.some((row) => row.departmentId === assignment.departmentId)) {
          assignment.endedAt = now;
          assignment.isPrimary = false;
          assignment.isLeader = false;
        }
      return this.member(userId);
    });
  }

  private assertJobTitleName(name: string, except?: string): string {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 50)
      throw bad('INVALID_INPUT', 'Name is required (1-50 characters).');
    if (
      [...this.jobTitles.values()].some(
        (jobTitle) => jobTitle.id !== except && jobTitle.name === trimmed,
      )
    )
      throw new DirectoryError(
        409,
        'JOB_TITLE_NAME_TAKEN',
        'A job title with this name exists.',
        { name: trimmed },
      );
    return trimmed;
  }

  public createJobTitle(name: string): JobTitleView {
    return this.write(() => {
      const jobTitle: DirectoryJobTitle = {
        id: this.id('p'),
        name: this.assertJobTitleName(name),
        enabled: true,
      };
      this.jobTitles.set(jobTitle.id, jobTitle);
      return this.jobTitleView(jobTitle);
    });
  }

  public updateJobTitle(
    id: string,
    input: { name?: string; enabled?: boolean },
  ): JobTitleView {
    return this.write(() => {
      const jobTitle = this.jobTitles.get(id);
      if (!jobTitle)
        throw new DirectoryError(404, 'NOT_FOUND', 'Job title not found.');
      if (input.name !== undefined)
        jobTitle.name = this.assertJobTitleName(input.name, id);
      if (input.enabled !== undefined) jobTitle.enabled = input.enabled;
      return this.jobTitleView(jobTitle);
    });
  }

  public deleteJobTitle(id: string): void {
    this.write(() => {
      if (!this.jobTitles.has(id))
        throw new DirectoryError(404, 'NOT_FOUND', 'Job title not found.');
      if (this.assignments.some((a) => a.jobTitleId === id))
        throw bad('JOB_TITLE_IN_USE', 'Already used; you can only disable it.');
      this.jobTitles.delete(id);
    });
  }
}

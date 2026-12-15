import { describe, expect, it } from 'vitest';
import {
  addMembers,
  createDepartment,
  moveDepartment,
  OrganizationIndex,
  removeDepartment,
  removeMember,
  renameDepartment,
  captureMemberships,
  describeMembershipChanges,
  setDepartmentHead,
  setMainDepartment,
  setUserDepartments,
  transferMembers,
  validateOrganization,
  type OrganizationModel,
} from '../../shared/index.js';

function setup() {
  let id = 0;
  const defaults = {
    today: '2026-12-10',
    createdAt: '2026-12-10T09:00:00.000Z',
    newId: () => String(++id),
    head: '负责人',
    member: '成员',
  };
  const model: OrganizationModel = {
    departments: [],
    positions: [],
    assignments: [],
  };
  const create = (name: string, parentId: string | null = null) =>
    createDepartment(model, { name, parentId }, defaults);
  const add = (departmentId: string, ...users: string[]) =>
    addMembers(model, departmentId, users, defaults);
  const promote = (departmentId: string, user: string, isHead = true) =>
    setDepartmentHead(model, departmentId, user, isHead, defaults);
  return { model, defaults, create, add, promote };
}

describe('organization rules', () => {
  it('allows one root, only permits renaming it and requires an active parent for the first child', () => {
    const { model, create } = setup();
    expect(() => create('Orphan', 'missing')).toThrow('active parent');
    const root = create('Organization');
    expect(() => create('Second root')).toThrow('already exists');
    expect(() => moveDepartment(model, root.id, root.id)).toThrow(
      'root department',
    );
    expect(() => removeDepartment(model, root.id)).toThrow('root department');
    expect(renameDepartment(model, root.id, 'Renamed root').name).toBe(
      'Renamed root',
    );
  });

  it('trims names, bounds the length and enforces uniqueness among active siblings', () => {
    const { model, create } = setup();
    const root = create('Organization');
    const first = create(' Team ', root.id);
    expect(first.name).toBe('Team');
    expect(() => create('Team', root.id)).toThrow('same parent');
    expect(() => create(' '.repeat(2), root.id)).toThrow('100 characters');
    expect(() => create('a'.repeat(101), root.id)).toThrow('100 characters');
    expect(create('Team', first.id).name).toBe('Team');
    first.status = 'revoked';
    expect(create('Team', root.id).name).toBe('Team');
    expect(() => renameDepartment(model, root.id, ' ')).toThrow(
      '100 characters',
    );
  });

  it('rejects self, descendants and revoked targets and appends to the new parent', () => {
    const { model, create } = setup();
    const root = create('Org');
    const first = create('First', root.id);
    const child = create('Child', first.id);
    const second = create('Second', root.id);
    create('Existing', second.id);
    expect(() => moveDepartment(model, first.id, first.id)).toThrow('outside');
    expect(() => moveDepartment(model, first.id, child.id)).toThrow('outside');
    child.status = 'revoked';
    expect(() => moveDepartment(model, second.id, child.id)).toThrow(
      'active parent',
    );
    expect(moveDepartment(model, first.id, second.id)).toMatchObject({
      parentId: second.id,
      sort: 1,
    });
    expect(
      new OrganizationIndex(model)
        .tree()[0]
        ?.children[0]?.children.map(({ name }) => name),
    ).toEqual(['Existing', 'First']);
  });

  it('blocks active assignments and even revoked children, then removes positions and ended assignments', () => {
    const { model, create, add, defaults } = setup();
    const root = create('Org');
    const department = create('Team', root.id);
    const child = create('Child', department.id);
    child.status = 'revoked';
    expect(() => removeDepartment(model, department.id)).toThrow(
      'child departments',
    );
    removeDepartment(model, child.id);
    add(department.id, 'user');
    expect(() => removeDepartment(model, department.id)).toThrow('members');
    removeMember(model, department.id, 'user', defaults.today);
    removeDepartment(model, department.id);
    expect(model.assignments).toEqual([]);
    expect(model.positions).toHaveLength(2);
  });

  it('promotes the oldest date, then oldest creation timestamp, then lowest ID', () => {
    const { model, create, add, defaults } = setup();
    const root = create('Org');
    const departments = [
      'Early date',
      'Early creation B',
      'Early creation A',
      'Later creation',
    ].map((name) => create(name, root.id));
    add(root.id, 'user');
    for (const department of departments) add(department.id, 'user');
    const [primary, early, tiedB, tiedA, later] = model.assignments;
    expect(primary?.isPrimary).toBe(true);
    Object.assign(early!, {
      id: 'z',
      startDate: '2026-12-08',
      createdAt: '2026-12-10T10:00:00Z',
    });
    Object.assign(tiedB!, {
      id: 'b',
      startDate: '2026-12-09',
      createdAt: '2026-12-10T08:00:00Z',
    });
    Object.assign(tiedA!, {
      id: 'a',
      startDate: '2026-12-09',
      createdAt: '2026-12-10T08:00:00Z',
    });
    Object.assign(later!, {
      id: '0',
      startDate: '2026-12-09',
      createdAt: '2026-12-10T09:00:00Z',
    });
    removeMember(model, root.id, 'user', defaults.today);
    expect(early?.isPrimary).toBe(true);
    removeMember(model, departments[0]!.id, 'user', defaults.today);
    expect(tiedA?.isPrimary).toBe(true);
    expect(tiedB?.isPrimary).toBe(false);
    expect(later?.isPrimary).toBe(false);
  });

  it('derives one head and counts a member once across the subtree', () => {
    const { model, create, add, promote } = setup();
    const root = create('Org');
    const child = create('Child', root.id);
    add(root.id, 'alex');
    add(child.id, 'alex', 'sam');
    promote(child.id, 'sam');
    const index = new OrganizationIndex(model);
    expect(index.head(child.id)?.userId).toBe('sam');
    expect(index.members(root.id).size).toBe(1);
    expect([...index.members(root.id, true).keys()]).toEqual(['alex', 'sam']);
  });

  it('creates two default positions with the supplied localized names', () => {
    const { model, create } = setup();
    const { id } = create('Org');
    expect(model.positions).toEqual([
      expect.objectContaining({
        departmentId: id,
        name: '负责人',
        isHead: true,
        isDefault: true,
      }),
      expect.objectContaining({
        departmentId: id,
        name: '成员',
        isHead: false,
        isDefault: true,
      }),
    ]);
  });

  it('skips existing members, checks the member position and ends all assignments in the department', () => {
    const { model, create, add, promote, defaults } = setup();
    const root = create('Org');
    expect(add(root.id, 'sam', 'sam')).toEqual({ added: ['sam'], skipped: [] });
    expect(add(root.id, 'sam', 'alex')).toEqual({
      added: ['alex'],
      skipped: ['sam'],
    });
    promote(root.id, 'sam');
    expect(model.assignments.at(-1)).toMatchObject({
      startDate: defaults.today,
      endDate: null,
    });
    removeMember(model, root.id, 'sam', defaults.today);
    expect(model.assignments.filter((row) => row.userId === 'sam')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: 'ended', endDate: defaults.today }),
      ]),
    );
    expect(new OrganizationIndex(model).members(root.id).has('sam')).toBe(
      false,
    );
    model.positions = model.positions.filter((row) => row.isHead);
    expect(() => add(root.id, 'another')).toThrow('no member position');
  });

  it('atomically replaces the head, preserves both primary departments and supports cancellation', () => {
    const { model, create, add, promote } = setup();
    const root = create('Org');
    add(root.id, 'sam', 'alex');
    expect(() => promote(root.id, 'outsider')).toThrow('does not belong');
    promote(root.id, 'sam');
    promote(root.id, 'alex');
    const index = new OrganizationIndex(model);
    expect(index.head(root.id)?.userId).toBe('alex');
    expect(index.members(root.id).get('sam')).toEqual({
      isMain: true,
      isHead: false,
    });
    expect(index.members(root.id).get('alex')).toEqual({
      isMain: true,
      isHead: true,
    });
    promote(root.id, 'alex', false);
    expect(new OrganizationIndex(model).head(root.id)).toBeUndefined();
    expect(validateOrganization(model)).toEqual([]);
  });

  it('changes the sole primary assignment and prefers the head in the destination department', () => {
    const { model, create, add, promote } = setup();
    const root = create('Org');
    const child = create('Child', root.id);
    add(root.id, 'sam');
    add(child.id, 'sam');
    promote(child.id, 'sam');
    setMainDepartment(model, child.id, 'sam');
    const index = new OrganizationIndex(model);
    expect(index.head(child.id)?.isPrimary).toBe(true);
    expect(index.members(root.id).get('sam')?.isMain).toBe(false);
    expect(() => setMainDepartment(model, child.id, 'outsider')).toThrow(
      'does not belong',
    );
  });

  it('detects active namesakes within the same scope regardless of load order', () => {
    const { model, create } = setup();
    const root = create('Org');
    const team = create('Team', root.id);
    create('Team', team.id);
    const peer = create('Other', root.id);
    peer.name = team.name;
    const copy = { ...model.positions[1], id: 'copy' };
    model.positions.push(copy);
    const problems = validateOrganization(model);
    expect(problems.map(({ reason }) => reason)).toEqual([
      'DEPARTMENT_NAME_TAKEN',
      'POSITION_NAME_TAKEN',
    ]);
    model.departments.reverse();
    model.positions.reverse();
    expect(validateOrganization(model)).toEqual(problems);
    peer.status = 'revoked';
    for (const row of model.positions)
      if (row.departmentId === peer.id || row === copy) row.status = 'revoked';
    expect(validateOrganization(model)).toEqual([]);
  });

  it('identifies primary and structural errors, including multiple active heads', () => {
    const { model, create, add, promote } = setup();
    const root = create('Org');
    const child = create('Child', root.id);
    add(child.id, 'sam', 'alex');
    promote(child.id, 'sam');
    const head = new OrganizationIndex(model).head(child.id)!;
    model.assignments.push({ ...head, id: 'invalid', userId: 'alex' });
    root.status = 'revoked';
    expect(
      validateOrganization(model).map((problem) => JSON.parse(problem.key)[0]),
    ).toEqual(
      expect.arrayContaining([
        'multiplePrimary',
        'multipleHeads',
        'inactiveParent',
        'inactiveDepartment',
      ]),
    );
  });

  describe('saves a person’s whole list of departments', () => {
    function org() {
      const context = setup();
      const root = context.create('Org');
      const sales = context.create('Sales', root.id);
      const hr = context.create('HR', root.id);
      return { ...context, root, sales, hr };
    }
    const row = (departmentId: string, isMain = false, isHead = false) => ({
      departmentId,
      isMain,
      isHead,
    });
    const memberships = (model: OrganizationModel, user: string) =>
      new OrganizationIndex(model)
        .memberships(user)
        .map(({ department, isMain, isHead }) => ({
          name: department.name,
          isMain,
          isHead,
        }));

    it('gives someone without departments several, joins with today’s date and marks the primary one', () => {
      const { model, defaults, sales, hr } = org();
      const before = captureMemberships(model, ['sam']);
      setUserDepartments(
        model,
        'sam',
        [row(sales.id), row(hr.id, true)],
        defaults,
      );
      expect(memberships(model, 'sam')).toEqual([
        { name: 'HR', isMain: true, isHead: false },
        { name: 'Sales', isMain: false, isHead: false },
      ]);
      expect(validateOrganization(model)).toEqual([]);
      expect(describeMembershipChanges(before, model)).toEqual({
        changes: [
          {
            type: 'join',
            userId: 'sam',
            departmentId: hr.id,
            isMain: true,
            isHead: false,
          },
          {
            type: 'join',
            userId: 'sam',
            departmentId: sales.id,
            isMain: false,
            isHead: false,
          },
        ],
        warnings: [],
      });
    });

    it('leaves an unchanged department’s assignment untouched, start date included', () => {
      const { model, defaults, add, sales, hr } = org();
      add(sales.id, 'sam');
      const original = structuredClone(model.assignments[0]!);
      original.startDate = '2020-01-01';
      model.assignments[0]!.startDate = '2020-01-01';
      setUserDepartments(
        model,
        'sam',
        [row(sales.id, true), row(hr.id)],
        defaults,
      );
      expect(model.assignments[0]).toEqual(original);
      // Saving the same rows again changes nothing.
      const snapshot = structuredClone(model);
      setUserDepartments(
        model,
        'sam',
        [row(sales.id, true), row(hr.id)],
        defaults,
      );
      expect(model).toEqual(snapshot);
    });

    it('moves the primary department to another row and keeps exactly one', () => {
      const { model, defaults, add, sales, hr } = org();
      add(sales.id, 'sam');
      add(hr.id, 'sam');
      const before = captureMemberships(model, ['sam']);
      setUserDepartments(
        model,
        'sam',
        [row(sales.id), row(hr.id, true)],
        defaults,
      );
      expect(memberships(model, 'sam')[0]).toEqual({
        name: 'HR',
        isMain: true,
        isHead: false,
      });
      expect(describeMembershipChanges(before, model).changes).toEqual([
        { type: 'main', userId: 'sam', departmentId: hr.id },
      ]);
      expect(validateOrganization(model)).toEqual([]);
    });

    it('replaces another department manager, who stays as a regular member, and warns about it', () => {
      const { model, defaults, add, promote, sales } = org();
      add(sales.id, 'alex', 'sam');
      promote(sales.id, 'alex');
      const before = captureMemberships(model, ['sam']);
      setUserDepartments(model, 'sam', [row(sales.id, true, true)], defaults);
      const index = new OrganizationIndex(model);
      expect(index.head(sales.id)?.userId).toBe('sam');
      expect(index.members(sales.id).get('alex')).toEqual({
        isMain: true,
        isHead: false,
      });
      expect(describeMembershipChanges(before, model)).toEqual({
        changes: [
          { type: 'head', userId: 'sam', departmentId: sales.id, isHead: true },
        ],
        warnings: [
          { type: 'headReplaced', departmentId: sales.id, userId: 'alex' },
        ],
      });
    });

    it('warns that a department loses its department manager when the manager leaves it', () => {
      const { model, defaults, add, promote, sales, hr } = org();
      add(sales.id, 'sam');
      promote(sales.id, 'sam');
      add(hr.id, 'sam');
      const before = captureMemberships(model, ['sam']);
      setUserDepartments(model, 'sam', [row(hr.id, true)], defaults);
      expect(new OrganizationIndex(model).head(sales.id)).toBeUndefined();
      expect(describeMembershipChanges(before, model)).toEqual({
        changes: [
          { type: 'main', userId: 'sam', departmentId: hr.id },
          { type: 'leave', userId: 'sam', departmentId: sales.id },
        ],
        warnings: [{ type: 'noHead', departmentId: sales.id }],
      });
      expect(validateOrganization(model)).toEqual([]);
    });

    it('with an empty list removes the person from every department and warns about it', () => {
      const { model, defaults, add, sales, hr } = org();
      add(sales.id, 'sam');
      add(hr.id, 'sam');
      const before = captureMemberships(model, ['sam']);
      setUserDepartments(model, 'sam', [], defaults);
      expect(memberships(model, 'sam')).toEqual([]);
      expect(
        model.assignments.every(
          (assignment) =>
            assignment.status === 'ended' &&
            assignment.endDate === defaults.today,
        ),
      ).toBe(true);
      expect(describeMembershipChanges(before, model).warnings).toEqual([
        { type: 'noDepartment', userId: 'sam' },
      ]);
    });

    it('refuses no primary or several primary departments, and an inactive department', () => {
      const { model, defaults, sales, hr } = org();
      expect(() =>
        setUserDepartments(model, 'sam', [row(sales.id), row(hr.id)], defaults),
      ).toThrow(expect.objectContaining({ reason: 'PRIMARY_REQUIRED' }));
      expect(() =>
        setUserDepartments(
          model,
          'sam',
          [row(sales.id, true), row(hr.id, true)],
          defaults,
        ),
      ).toThrow(expect.objectContaining({ reason: 'PRIMARY_REQUIRED' }));
      hr.status = 'revoked';
      expect(() =>
        setUserDepartments(model, 'sam', [row(hr.id, true)], defaults),
      ).toThrow(expect.objectContaining({ reason: 'DEPARTMENT_NOT_FOUND' }));
    });

    it('keeps the person’s other positions in a department when only the department manager flag changes', () => {
      const { model, defaults, add, sales } = org();
      add(sales.id, 'sam');
      // A position an extension added in the same department, outside the two default ones.
      model.positions.push({
        id: 'engineer',
        departmentId: sales.id,
        name: 'Engineer',
        isHead: false,
        isDefault: false,
        sort: 2,
        status: 'active',
      });
      model.assignments.push({
        ...model.assignments[0]!,
        id: 'engineer-assignment',
        positionId: 'engineer',
        isPrimary: false,
      });
      const engineer = structuredClone(model.assignments.at(-1)!);
      setUserDepartments(model, 'sam', [row(sales.id, true, true)], defaults);
      expect(
        model.assignments.find((row) => row.id === 'engineer-assignment'),
      ).toEqual(engineer);
      expect(validateOrganization(model)).toEqual([]);
    });

    it('makes the department manager position primary when the primary moves to a department with an earlier other position', () => {
      const { model, defaults, add, promote, sales, hr } = org();
      add(hr.id, 'sam');
      // An earlier position an extension added in Sales, then the department manager position there as well.
      model.positions.push({
        id: 'engineer',
        departmentId: sales.id,
        name: 'Engineer',
        isHead: false,
        isDefault: false,
        sort: 2,
        status: 'active',
      });
      model.assignments.push({
        ...model.assignments[0]!,
        id: 'engineer-assignment',
        positionId: 'engineer',
        isPrimary: false,
        startDate: '2020-01-01',
      });
      add(sales.id, 'sam');
      promote(sales.id, 'sam');
      const primary = () =>
        model.assignments
          .filter((row) => row.status === 'active' && row.isPrimary)
          .map((row) => model.positions.find((p) => p.id === row.positionId)!);
      const singleChange = structuredClone(model);
      setUserDepartments(
        singleChange,
        'sam',
        [row(sales.id, true, true)],
        defaults,
      );
      const bulkMove = structuredClone(model);
      transferMembers(bulkMove, ['sam'], sales.id, 'end', defaults);
      for (const result of [singleChange, bulkMove]) {
        model.assignments = result.assignments;
        expect(primary()).toEqual([
          expect.objectContaining({ departmentId: sales.id, isHead: true }),
        ]);
        expect(validateOrganization(result)).toEqual([]);
      }
    });
  });

  describe('moves several people’s primary department', () => {
    function org() {
      const context = setup();
      const root = context.create('Org');
      const sales = context.create('Sales', root.id);
      const hr = context.create('HR', root.id);
      return { ...context, root, sales, hr };
    }
    const main = (model: OrganizationModel, user: string) =>
      new OrganizationIndex(model)
        .memberships(user)
        .filter((row) => row.isMain)
        .map((row) => row.department.name);
    const names = (model: OrganizationModel, user: string) =>
      new OrganizationIndex(model)
        .memberships(user)
        .map((row) => row.department.name);

    it('leaves the previous primary department by default and keeps it when asked, other departments unchanged', () => {
      const { model, defaults, add, root, sales, hr } = org();
      add(sales.id, 'sam', 'alex');
      add(root.id, 'sam', 'alex');
      expect(transferMembers(model, ['sam'], hr.id, 'end', defaults)).toEqual({
        done: ['sam'],
        skipped: [],
      });
      expect(main(model, 'sam')).toEqual(['HR']);
      expect(names(model, 'sam').sort()).toEqual(['HR', 'Org']);
      transferMembers(model, ['alex'], hr.id, 'keep', defaults);
      expect(main(model, 'alex')).toEqual(['HR']);
      expect(names(model, 'alex').sort()).toEqual(['HR', 'Org', 'Sales']);
      expect(validateOrganization(model)).toEqual([]);
    });

    it('skips people already primary there, promotes an existing membership, keeps a department manager and adds people without departments', () => {
      const { model, defaults, add, promote, sales, hr } = org();
      add(hr.id, 'kim');
      add(sales.id, 'sam');
      add(hr.id, 'sam');
      promote(hr.id, 'sam');
      const before = captureMemberships(model, ['kim', 'sam', 'new']);
      expect(
        transferMembers(model, ['kim', 'sam', 'new'], hr.id, 'end', defaults),
      ).toEqual({ done: ['sam', 'new'], skipped: ['kim'] });
      const index = new OrganizationIndex(model);
      expect(index.head(hr.id)?.userId).toBe('sam');
      expect(main(model, 'sam')).toEqual(['HR']);
      expect(names(model, 'sam')).toEqual(['HR']);
      expect(main(model, 'new')).toEqual(['HR']);
      expect(describeMembershipChanges(before, model).warnings).toEqual([]);
      expect(validateOrganization(model)).toEqual([]);
    });

    it('warns when leaving the previous primary department leaves it without a department manager', () => {
      const { model, defaults, add, promote, sales, hr } = org();
      add(sales.id, 'sam');
      promote(sales.id, 'sam');
      const before = captureMemberships(model, ['sam']);
      transferMembers(model, ['sam'], hr.id, 'end', defaults);
      expect(describeMembershipChanges(before, model).warnings).toEqual([
        { type: 'noHead', departmentId: sales.id },
      ]);
    });

    it('moves a hundred people in an organization of thousands with one index for the whole batch', () => {
      const { model, defaults, create, root, hr } = org();
      const teams = Array.from({ length: 200 }, (_, i) =>
        create(`Team ${i}`, root.id),
      );
      const people = Array.from({ length: 4000 }, (_, i) => `user-${i}`);
      for (const [i, user] of people.entries())
        addMembers(model, teams[i % teams.length]!.id, [user], defaults);
      const moved = people.slice(0, 100);
      expect(
        transferMembers(model, moved, hr.id, 'end', defaults).done,
      ).toEqual(moved);
      const index = new OrganizationIndex(model);
      for (const user of moved)
        expect(index.memberships(user).map((row) => row.department.id)).toEqual(
          [hr.id],
        );
      expect(index.members(hr.id).size).toBe(100);
      expect(validateOrganization(model)).toEqual([]);
    });

    it('changes nothing when everyone is skipped', () => {
      const { model, defaults, add, hr } = org();
      add(hr.id, 'sam');
      const snapshot = structuredClone(model);
      expect(transferMembers(model, ['sam'], hr.id, 'end', defaults)).toEqual({
        done: [],
        skipped: ['sam'],
      });
      expect(model).toEqual(snapshot);
    });
  });
});

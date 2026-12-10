import { describe, expect, it } from 'vitest';
import {
  addMembers,
  createDepartment,
  moveDepartment,
  OrganizationIndex,
  removeDepartment,
  removeMember,
  renameDepartment,
  setDepartmentHead,
  setMainDepartment,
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
  it('R1 allows one root, only permits renaming it and requires an active parent for the first child', () => {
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

  it('R2 trims names, bounds the length and enforces uniqueness among active siblings', () => {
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

  it('R3 rejects self, descendants and revoked targets and appends to the new parent', () => {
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

  it('R4 blocks active assignments and even revoked children, then removes positions and ended assignments', () => {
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

  it('R5 promotes the oldest date, then oldest creation timestamp, then lowest ID', () => {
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

  it('R6 derives one head and counts a member once across the subtree', () => {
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

  it('R7 creates two default positions with the supplied localized names', () => {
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

  it('R8 skips existing members, checks the member position and ends all assignments in the department', () => {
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

  it('R9 atomically replaces the head, preserves both primary departments and supports cancellation', () => {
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

  it('R10 changes the sole primary assignment and prefers the head in the destination department', () => {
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

  it('R22 identifies primary and structural errors, including multiple active heads', () => {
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
});

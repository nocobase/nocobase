import type {
  DepartmentNameView,
  DepartmentOption,
  DepartmentPerson,
  DepartmentTreeView,
  MyDepartment,
} from '../../client/index.js';

/** The agreed response shapes of the directory endpoints, standing in for the server in component tests. */
export const options: DepartmentOption[] = [
  { id: 'rd', name: 'R&D', parentId: null, path: 'R&D', selectable: false },
  {
    id: 'platform',
    name: 'Platform',
    parentId: 'rd',
    path: 'R&D/Platform',
    selectable: true,
  },
  {
    id: 'testing',
    name: 'Testing',
    parentId: 'rd',
    path: 'R&D/Testing',
    selectable: true,
  },
  {
    id: 'sales',
    name: 'Sales',
    parentId: null,
    path: 'Sales',
    selectable: false,
  },
];

export const mine: MyDepartment[] = [
  {
    id: 'platform',
    name: 'Platform',
    path: 'R&D/Platform',
    isPrimary: true,
    isLeader: false,
    positionName: 'Engineer',
  },
  {
    id: 'testing',
    name: 'Testing',
    path: 'R&D/Testing',
    isPrimary: false,
    isLeader: true,
    positionName: null,
  },
];

export const names: DepartmentNameView[] = [
  { id: 'platform', name: 'Platform', path: 'R&D/Platform', deleted: false },
  { id: 'old', name: 'Legacy', path: 'Legacy', deleted: true },
];

export const tree: DepartmentTreeView = {
  departments: [
    { id: 'rd', name: 'R&D', parentId: null, headcount: 3 },
    { id: 'platform', name: 'Platform', parentId: 'rd', headcount: 2 },
    { id: 'testing', name: 'Testing', parentId: 'rd', headcount: 1 },
  ],
  totals: { all: 4, assigned: 3, unassigned: 1 },
};

export const people: DepartmentPerson[] = [
  {
    id: 'alice',
    name: 'Alice',
    username: 'alice',
    disabled: false,
    primaryDepartmentPath: 'R&D/Platform',
    positionName: 'Engineer',
    inDepartment: true,
  },
  {
    id: 'bob',
    name: 'Bob',
    username: 'bob',
    disabled: true,
    primaryDepartmentPath: 'R&D/Testing',
    positionName: null,
    inDepartment: false,
  },
  {
    id: 'carol',
    name: 'Carol',
    username: 'carol',
    disabled: false,
    primaryDepartmentPath: null,
    positionName: null,
    inDepartment: false,
  },
];

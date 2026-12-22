import type { LocaleResource } from '@nocobase/i18n';

const messages = {
  Departments: 'Departments',
  Read: 'Read',
  Manage: 'Manage',

  recordAccess: {
    myDepartment: 'My departments',
    myDepartmentHint: 'Records assigned to any of your departments.',
    myDepartmentAndBelow: 'My departments and subdepartments',
    myDepartmentAndBelowHint:
      'Records assigned to any of your departments or their descendants.',
  },
  userScopes: {
    members: 'Department members',
    leaders: 'Department leaders',
    subjectLeaders: "Reference person's primary department leaders",
    subjectSuperiors: "Reference person's superiors",
  },
  choose: 'Choose departments',
  noDepartmentOptions: 'No departments found',
  missing: 'Missing department ({{id}})',
  loadError: 'Could not load departments.',
  below: 'Include subdepartments',
  level: 'Level',
  direct: 'Prefer direct superiors',
};
export type DirectoryResource = LocaleResource<typeof messages>;

const enUS: typeof messages = messages;

export default enUS;

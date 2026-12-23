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
    subjectLeaders: 'Leaders of the primary department',
    subjectSuperiors: 'Superiors',
    fixedLeaders: 'Leaders of specific departments',
    fixedMembers: 'Members of specific departments',
    edit: {
      department: 'Department of {{subject}}',
      own: 'Own department',
      up: 'Parent department, level {{up}}',
      onVacant: 'When nobody leads it',
      ascend: 'Look further up',
      stop: 'Treat as vacant',
      ledBySubject:
        'If {{subject}} leads this department, the one above it is used instead.',
      superior: 'Superior of {{subject}}',
      directSuperior: 'Direct superior',
      superiorLevel: 'Superior, level {{level}}',
      otherLevel: 'Other level…',
      level: 'Level',
      levelRange: 'Enter a whole number from 1 to {{max}}.',
      levelMinimum: 'Enter a whole number of 1 or more.',
      findBy: 'Find superiors by',
      byDepartment: 'Department structure',
      direct: 'Direct superiors first',
      primaryOnly:
        'Only the primary department of {{subject}} is used, even when nobody leads it.',
    },
    describe: {
      leadersOwn: "Leaders of {{subject}}'s department",
      leadersUp: "Leaders of {{subject}}'s level-{{up}} parent department",
      leadersPrimary: "Leaders of {{subject}}'s primary department",
      membersOwn: "Members of {{subject}}'s department",
      membersUp: "Members of {{subject}}'s level-{{up}} parent department",
      below: '{{people}} (including subdepartments)',
      stop: '{{people}} (vacant when nobody leads it)',
      superior: 'Direct superior of {{subject}}',
      superiorLevel: 'Level-{{level}} superior of {{subject}}',
      direct: '{{people}} (direct superiors first)',
      fixedLeaders: 'Leaders of {{departments}}',
      fixedMembers: 'Members of {{departments}}',
      separator: ', ',
    },
  },
  peopleTrace: {
    up: 'Parent department, level {{up}}: {{department}}',
    level: 'Superior, level {{level}}',
    directSuperior: 'Direct superior',
    vacant: 'no leader',
    self: 'leads it in person',
    below: 'including subdepartments',
    noPrimary: 'No primary department',
    beyondRoot: 'No parent department at level {{up}}',
    noSuperior: 'none',
    byDepartment: 'no direct superior set, found by department',
  },
  choose: 'Choose departments',
  noDepartmentOptions: 'No departments found',
  missing: 'Missing department ({{id}})',
  loadError: 'Could not load departments.',
  below: 'Include subdepartments',
};
export type DirectoryResource = LocaleResource<typeof messages>;

const enUS: typeof messages = messages;

export default enUS;

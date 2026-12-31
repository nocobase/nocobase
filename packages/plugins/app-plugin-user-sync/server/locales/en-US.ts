import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  errors: {
    sourceNotFound: 'This sync source no longer exists.',
    nameTaken: 'Another source already has this name.',
    authenticatorTaken: 'Another source already uses this authenticator.',
    sourceChanged:
      'The settings were changed by someone else. Reopen them and try again.',
    writing: '"{{name}}" is being written. Try again once it finishes.',
    identityLocked:
      'Data has been written, so the connection mode, authenticator and external ID settings cannot be changed.',
    secretRequired: 'The server address changed. Enter the password again.',
    readOnly: 'This application cannot save settings.',
    inDeployment:
      'This source is defined by the deployment and can only be removed there.',
    testLimit: 'Too many connection tests. Try again in a minute.',
    testUnsupported: 'This source type cannot test its connection.',
    typeUnknown: 'The plugin of this source type is not enabled.',
    modeUnsupported: 'This source type does not support this connection mode.',
    authenticatorRequired: 'Choose an authenticator.',
    authenticatorMissing: 'This authenticator no longer exists.',
    nothingToSync: 'Turn on "Sync users" or "Sync departments".',
    createAccountsRequired:
      '"Create accounts for new users" must be on while both ways of linking are off.',
    departmentsUnavailable:
      'Departments cannot be synced because the department plugin is not enabled.',
    parentMissing: 'The parent department was deleted. Choose another.',
    parentOwn:
      'The parent department cannot be one this source syncs, or one below it.',
    parentRequired: 'Choose a parent department to create a department.',
    departmentNameInvalid:
      'Enter a department name of at most 100 characters without "/".',
    departmentNameTaken:
      'The parent department already has a department with this name. Enter another name.',
    departmentToCreateTaken:
      'The parent department already has another department with the name of the one to create for this source. Rename that department, or change the name in the settings of the source, then sync again.',
    fieldRequired: 'Enter {{label}}.',
    fieldInvalid: '{{label}} is not valid.',
    fieldUnknown: 'The source type has no setting "{{field}}".',
    runSuperseded: 'This sync is no longer valid.',
    runSourceChanged: 'The source changed, so this sync is no longer valid.',
    planOutdated: 'The preview was updated in another tab. Review it again.',
    runNotFound: 'This sync no longer exists.',
    sourceUnavailable:
      'This source has a problem and cannot be synced. Check its settings.',
    configBusy: 'Other settings are being saved. Try again.',
    choiceInvalid: 'Some choices are no longer possible. Choose again.',
  },
  connection: {
    tooManyUsers:
      'The source has more than 10,000 users. Split it into several sources.',
    tooManyDepartments:
      'The source has more than 2,500 departments. Split it into several sources.',
    CONFIG_INVALID:
      'The source settings are incomplete or unusable. Check them.',
    UNREACHABLE: 'Cannot reach the source. Check the address and network.',
    ACCESS_DENIED: 'The credentials are wrong or lack read permission.',
    INCOMPLETE:
      'The data could not be read completely. Try again later or narrow the scope.',
    INVALID_DATA:
      'The source returned invalid data. Contact the provider of the source plugin.',
    UNKNOWN: 'The connection failed. See the service log.',
  },
  review: {
    renamed: ' (old)',
    renamedAgain: ' (old {{number}})',
  },
};

export type UserSyncServerResource = LocaleResource<typeof enUS>;

export default enUS;

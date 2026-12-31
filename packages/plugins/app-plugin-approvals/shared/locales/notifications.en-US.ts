/**
 * What the plugin's notifications say (server), how the notification settings describe them and the names of its
 * audited operations (both sides).
 */
const notificationsEnUS = {
  noticeKinds: {
    contributor: 'Approvals',
    category: 'Approvals',
    todo: {
      name: 'Approval tasks',
      trigger: 'An approval waits for you or a task needs an assignee.',
    },
    cc: {
      name: 'Approval copies',
      trigger: 'An approval is copied to you.',
    },
    result: {
      name: 'Approval results',
      trigger:
        'Your approval request is approved, rejected, returned or terminated.',
    },
    recipients:
      'The assignees, the copied people or the applicant; administrators for a task nobody was found for.',
    businessRule:
      'Sent once per task or result through the channels selected by the approval administrator.',
    languagePolicy:
      'Each recipient receives the notification in their preferred language.',
    variables: {
      title: 'Event summary',
      body: 'Notification text',
    },
  },
  audit: {
    operations: {
      executeAction: 'Execute a custom approval action',
      terminate: 'Terminate an approval',
      handover: 'Hand over approval tasks',
      publish: 'Publish an approval flow',
      createVersion: 'Create an approval version',
      editVersion: 'Edit an approval version',
      deleteVersion: 'Delete an approval version',
      activate: 'Use an approval version',
      rollback: 'Roll back an approval flow',
      deleteFlow: 'Delete an approval flow',
      settings: 'Change an approval flow’s settings',
      copyVersion: 'Copy an approval version',
      versionEnv: 'Set the people of an approval version',
      importPackages: 'Import approval packages',
      retryExternalSync: 'Retry an external approval sync',
    },
  },
};

export default notificationsEnUS;

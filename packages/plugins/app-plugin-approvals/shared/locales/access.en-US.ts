/**
 * The titles this plugin registers with the authorization plugin (`{ key, ns }` descriptors under `access.*`). The
 * server and the client locales both spread them.
 */
const accessEnUS = {
  access: {
    retainedAction:
      'Takes effect only with Approvals Pro. It is kept so roles granted it while Approvals Pro was installed still load; turn it off if you will not reinstall Approvals Pro.',
    businesses: {
      flows: {
        title: 'Approval flows',
        description:
          'Approval flow definitions, their drafts, versions and settings.',
        actions: {
          view: { title: 'View approval flows' },
          manage: {
            title: 'Manage approval flows',
            description:
              'Create and design approval flows, write their code, run tests, import versions, and choose which version to use. The holder, or an Agent acting for them, can write hooks that run inside the approval transaction with system-level database privileges and can read and write any table except the approval tables themselves. This makes it equivalent to a system administrator: grant it only to system administrators.',
          },
          configure: {
            title: 'Configure approval participants',
          },
          delete: {
            title: 'Delete approval flows',
          },
        },
      },
      documents: {
        title: 'Approvals',
        description:
          'Every approval submitted from every flow, and the administrator actions on them.',
        actions: {
          view: { title: 'View all approvals' },
          manage: {
            title: 'Manage approvals',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Hand over approval tasks' },
        },
      },
    },
  },
};

export default accessEnUS;

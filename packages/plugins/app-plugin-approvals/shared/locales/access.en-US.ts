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
              'Create and design flows, run tests, and import candidates without code.',
          },
          code: {
            title: 'Edit approval code',
            description:
              'Write or import custom pages and hooks with system-level database access.',
          },
          publish: {
            title: 'Publish approval flows',
            description:
              'Switch versions, enable or disable flows, and allow direct edits to the active version.',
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

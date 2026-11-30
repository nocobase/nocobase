/** The skills pages (`client/pages/skills/`): the library, a new skill, importing one, a skill's page and its editor. */
const skillsPageEnUS = {
  skillsPage: {
    description:
      'Reusable instructions with their files. Agents read a skill when a task needs it, which is easier to keep up and reuse than a prompt.',
    importZip: 'Import zip',
    newSkill: 'New skill',
    tabs: {
      label: 'Filter skills',
      all: 'All',
      global: 'Global',
      unused: 'Unused',
    },
    search: 'Search name or description',
    noMatch: 'No skill matches.',
    columns: {
      skill: 'Skill',
      usedBy: 'Used by',
      files: 'Files',
      version: 'Version',
      updated: 'Last changed',
    },
    globalAll: 'Global · every agent',
    unused: 'Unused',
    elsewhere: 'Other attachments',
    fileCount_one: '{{count}} file',
    fileCount_other: '{{count}} files',
    actionsFor: 'Actions for {{name}}',
    menu: {
      open: 'Details',
      edit: 'Edit',
      export: 'Export',
    },
    empty: {
      title: 'No skills yet',
      description:
        'Write down how things are done as skills, such as the steps of an export or the rules of a code review. Agents read them when they need them.',
    },
    new: {
      title: 'New skill',
      description:
        "The name and description go into SKILL.md's front matter; no YAML to write by hand.",
      name: 'Name',
      nameHint:
        "Lowercase letters, digits and hyphens. It is the skill's directory name.",
      nameInvalid:
        'Use lowercase letters, digits and single hyphens, such as export-orders.',
      descriptionLabel: 'Description',
      descriptionHint:
        'Say what it does and when to use it. Agents decide from it whether to read the skill.',
      descriptionRequired: 'Describe the skill.',
      start: 'Start from',
      template: 'Template',
      templateHint: 'With "When to use", "Steps" and "Examples"',
      zip: 'Import zip',
      zipHint: 'An existing skill directory with SKILL.md',
      create: 'Create and edit',
      chooseZip: 'Choose zip',
    },
    import: {
      title: 'Import skill',
      description:
        'Upload the zip of a skill directory; it must hold SKILL.md.',
      choose: 'Choose a zip file',
      change: 'Change file',
      chosen: '{{size}} · ready to import',
      hint: 'A skill with the same name is refused; to update one, use "Import new version" on its page.',
      import: 'Import',
    },
    detail: {
      modified: '{{name}} changed it {{time}}',
      modifiedNoName: 'Changed {{time}}',
      usedBy: 'Used by {{list}}',
      usedByAll: 'every agent',
      more: 'More',
      tabs: {
        content: 'Content',
        usage: 'Usage',
        versions: 'Versions · {{version}}',
      },
    },
    usage: {
      globalTitle: 'Global skill',
      globalHint:
        'When on, every conversation of every agent includes it. Suits a skill of rules.',
      agents: 'Agents',
      agentsHint: 'Only these agents read it.',
      add: 'Add to agent',
      remove: 'Remove',
      removeFrom: 'Remove from {{name}}',
      noAgents: 'No agent reads it yet.',
      noneToAdd: 'Every agent already reads it.',
      online: 'Model API',
      added: 'Added to {{name}}',
      removed: 'Removed from {{name}}',
      others: 'Other mounts',
      othersHint: 'Included when work runs in these places.',
    },
    versions: {
      noNote: 'No note',
      compareCurrent: 'Compare with current',
      footer:
        'Every save is a new version and agents always use the current one. Restoring saves an old version again as the newest.',
      restoreVersion: 'Restore v{{version}}',
      close: 'Close',
      unchangedFiles: '{{files}} unchanged',
      exportVersion: 'Export v{{version}}',
    },
    edit: {
      title: 'Edit',
      unsaved: 'Unsaved changes',
      hint: 'Saving makes v{{version}}; agents using it get it at once.',
      discard: 'Discard changes',
      save: 'Save as v{{version}}',
    },
  },
};

export type SkillsPageLocale = typeof skillsPageEnUS;

export default skillsPageEnUS;

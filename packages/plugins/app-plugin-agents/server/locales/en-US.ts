import accessEnUS from '../../shared/locales/access.en-US.js';

const enUS: typeof accessEnUS & {
  scheduler: Record<
    'skills' | 'runs' | 'archived',
    { title: string; description: string }
  >;
  runnerConversation: { title: string; other: string; untitled: string };
} = {
  scheduler: {
    skills: {
      title: 'Clean up skill files',
      description: 'Delete unreferenced skill files after the grace period.',
    },
    runs: {
      title: 'Clean up run data',
      description: 'Remove expired process data from finished agent runs.',
    },
    archived: {
      title: 'Delete archived conversations',
      description: 'Remove archived conversations after the retention period.',
    },
  },
  ...accessEnUS,
  runnerConversation: {
    title: 'Conversation: {{title}}',
    other: "Someone else's conversation",
    untitled: 'New conversation',
  },
};

export default enUS;

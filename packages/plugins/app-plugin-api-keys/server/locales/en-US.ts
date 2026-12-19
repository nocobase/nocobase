import audit from '../../locales/en-US.js';

const resource: typeof audit & {
  scheduler: { idle: { title: string; description: string } };
} = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Maintain API keys',
      description:
        'Disable idle keys according to key rules and send reminders about inactivity and expiry.',
    },
  },
};

export default resource;

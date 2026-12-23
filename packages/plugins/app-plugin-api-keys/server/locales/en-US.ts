import audit from '../../locales/en-US.js';

interface Message {
  readonly title: string;
  readonly body: string;
}

const resource: typeof audit & {
  scheduler: { idle: { title: string; description: string } };
  reminders: { unnamedKey: string; expiry: Message; idle: Message };
} = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Maintain API keys',
      description:
        'Disable idle keys according to key rules and send reminders about inactivity and expiry.',
    },
  },
  // The in-app notifications a key's person or owner receives, in their own language.
  reminders: {
    unnamedKey: 'API key',
    expiry: {
      title: 'The API key “{{name}}” expires soon',
      body: '“{{name}}” expires on {{date}}. Rotate it before then to keep it working.',
    },
    idle: {
      title: 'The API key “{{name}}” will be disabled',
      body: '“{{name}}” has not been used for a while. Unless it is used, it is disabled on {{date}}.',
    },
  },
};

export default resource;

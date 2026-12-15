import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import BuildCli from './build-cli.js';
import RunnerToken from './runner-token.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-agents',
  description:
    "Manage the agents and the runners that run this application's work.",
  commands: {
    'build-cli': BuildCli,
    'runner-token': RunnerToken,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Build application CLI',
        command: ['pnpm', 'exec', 'nocobase', 'agents', 'build-cli'],
      },
    ],
  },
});

export default cliPlugin;

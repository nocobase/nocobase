import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import { List, Versions, Import, Enable, Disable } from './management.ts';
import ApprovalFlowsBuild from './build.ts';
import ApprovalFlowsVerify from './verify.ts';
import ApprovalFlowsCheck from './check.ts';
import ApprovalFlowsTest from './test.ts';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-approvals',
  description: 'Commands contributed by @nocobase/app-plugin-approvals.',
  commands: { check: ApprovalFlowsCheck },
  topics: { versions: 'Inspect approval versions.' },
  devCommands: {
    list: List,
    'versions:list': Versions,
    import: Import,
    enable: Enable,
    disable: Disable,
    build: ApprovalFlowsBuild,
    verify: ApprovalFlowsVerify,
    test: ApprovalFlowsTest,
  },
  // The approvals travel with the build: checked offline, copied into dist/approvals/ with
  // their manifest. After the server build, so an error stops the build before the long dependency install.
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Check and copy the approvals',
        command: ['pnpm', 'nocobase', 'approvals', 'build'],
      },
    ],
  },
});

export default cliPlugin;

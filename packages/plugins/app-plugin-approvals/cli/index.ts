import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ApprovalFlowsBuild from './build.ts';
import ApprovalFlowsVerify from './verify.ts';
import ApprovalFlowsCheck from './check.ts';
import ApprovalFlowsTest from './test.ts';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-approvals',
  description: 'Commands contributed by @nocobase/app-plugin-approvals.',
  commands: { check: ApprovalFlowsCheck },
  devCommands: {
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

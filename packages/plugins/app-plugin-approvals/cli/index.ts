import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ApprovalFlowsBuild from './build.ts';
import ApprovalFlowsVerify from './verify.ts';
import ApprovalFlowsCheck from './check.ts';
import { Options, DataOptions, Versions, SetEnv, People } from './inspect.ts';
import PluginInfo from './info.ts';
import ApprovalFlowsTest from './test.ts';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-approvals',
  description: 'Commands contributed by @nocobase/app-plugin-approvals.',
  commands: {
    'versions:list': Versions,
    'versions:env:set': SetEnv,

    options: Options,
    'data:options': DataOptions,
    people: People,
    build: ApprovalFlowsBuild,
    verify: ApprovalFlowsVerify,
    check: ApprovalFlowsCheck,
    info: PluginInfo,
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

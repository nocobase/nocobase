import path from 'node:path';

// Check the optional plugin against Default without registering it in generated applications.
export default async function extend(
  definition,
  { loadPackage, withPlugins, withConfigs },
) {
  const { default: approvals, defineApprovalsConfig } = await loadPackage(
    path.resolve(
      import.meta.dirname,
      '../packages/plugins/app-plugin-approvals',
    ),
    './server',
  );
  return withConfigs(withPlugins(definition, [approvals]), {
    approvals: defineApprovalsConfig(),
  });
}

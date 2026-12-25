import path from 'node:path';

// Check preinstalled optional plugins against Default without registering them in generated applications.
export default async function extend(
  definition,
  { loadPackage, withPlugins, withConfigs },
) {
  const [
    { default: approvals, defineApprovalsConfig },
    { default: mail, mailConfig },
  ] = await Promise.all([
    loadPackage(
      path.resolve(
        import.meta.dirname,
        '../packages/plugins/app-plugin-approvals',
      ),
      './server',
    ),
    loadPackage(
      path.resolve(import.meta.dirname, '../packages/plugins/app-plugin-mail'),
      './server',
    ),
  ]);
  return withConfigs(withPlugins(definition, [approvals, mail]), {
    approvals: defineApprovalsConfig(),
    mail: mailConfig,
  });
}

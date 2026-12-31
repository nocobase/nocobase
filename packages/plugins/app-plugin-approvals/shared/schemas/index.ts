/**
 * The published schemas of an approval package's files (flow-json.md section 1): one copy shared by the editor (a file's
 * `$schema`), `approval-flows check`, the designer, the agent and the draft APIs. The first phase has only official
 * node types, so the schemas are fixed rather than generated from the registered node types.
 */
export { approvalSchema } from './approval.js';
export { envSchema } from './env.js';
export { flowSchema } from './flow.js';
export { permissionsSchema } from './permissions.js';
export type { JsonSchema } from './types.js';
export { notificationsSchema } from './notifications.js';

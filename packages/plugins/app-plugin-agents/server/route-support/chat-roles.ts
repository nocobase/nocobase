/** Shared schemas and request helpers for the Agents chatRoles API. */

export type { ChatRole } from '../../shared/agents.js';
export { forbidden } from '../kernel/errors.js';
export { domainRouter } from '../kernel/http.js';
export type { AdminEnv } from './admin.js';
export { tags } from './openapi.js';
export { ChatRoleSchema } from './schemas.js';

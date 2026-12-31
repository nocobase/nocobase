import { createGetDispatchRoute } from '@nocobase/app-plugin-notification/server/route-kit/dispatches';
const route: ReturnType<typeof createGetDispatchRoute> =
  createGetDispatchRoute(true);
export default route;

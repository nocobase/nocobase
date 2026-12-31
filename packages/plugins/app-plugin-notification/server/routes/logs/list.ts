import { createListDispatchesRoute } from '@nocobase/app-plugin-notification/server/route-kit/dispatches';
const route: ReturnType<typeof createListDispatchesRoute> =
  createListDispatchesRoute(true);
export default route;

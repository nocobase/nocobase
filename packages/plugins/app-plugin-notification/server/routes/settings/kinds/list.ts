import { createListTemplatesRoute } from '@nocobase/app-plugin-notification/server/route-kit/templates';
const route: ReturnType<typeof createListTemplatesRoute> =
  createListTemplatesRoute(true);
export default route;

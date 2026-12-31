import { createGetTemplateRoute } from '@nocobase/app-plugin-notification/server/route-kit/templates';
const route: ReturnType<typeof createGetTemplateRoute> =
  createGetTemplateRoute(true);
export default route;

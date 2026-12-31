import { createGetTemplateRoute } from '@nocobase/app-plugin-notification/server/route-kit/templates';
const route: ReturnType<typeof createGetTemplateRoute> =
  createGetTemplateRoute();
export default route;

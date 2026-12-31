import { createUpdateTemplateRoute } from '@nocobase/app-plugin-notification/server/route-kit/templates';
const route: ReturnType<typeof createUpdateTemplateRoute> =
  createUpdateTemplateRoute(true);
export default route;

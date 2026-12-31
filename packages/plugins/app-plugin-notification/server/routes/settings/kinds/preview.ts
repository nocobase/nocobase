import { createPreviewTemplateRoute } from '@nocobase/app-plugin-notification/server/route-kit/templates';
const route: ReturnType<typeof createPreviewTemplateRoute> =
  createPreviewTemplateRoute(true);
export default route;

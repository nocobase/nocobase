import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { listContacts } from '../../index.js';

export default defineApiRoutes(() => {
  const router = new Hono();
  router.get('/contacts', (c) => c.json(listContacts()));
  return router;
});

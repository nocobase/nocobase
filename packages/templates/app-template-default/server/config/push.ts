import { pushConfig } from '@nocobase/app-plugin-notification-web-push/server';

// `WEB_PUSH_PRIVATE_KEY` turns browser push on; without it the application starts and the devices page says push is
// not configured. Set `WEB_PUSH_CONTACT` to an address the push services can reach.
export default pushConfig;

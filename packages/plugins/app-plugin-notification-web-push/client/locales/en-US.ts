const messages = {
  'push.deviceCount': 'Registered: {{total}} · Enabled: {{active}}',
  'push.active': 'Enabled',
  'push.paused': 'Paused',
  'push.pause': 'Pause',
  'push.resume': 'Resume',
  'push.title': 'Push devices',
  'push.name': 'Device name',
  'push.empty': 'No subscribed devices',
  'push.unavailable':
    'Push is not configured. Ask an administrator to configure VAPID and the secrets key.',
  'push.current': 'This device',
  'push.more': 'Device actions',
  'push.remove': 'Remove',
  'push.removeTitle': 'Remove device “{{name}}”?',
  'push.removeHint':
    'This device will stop receiving push notifications. You can subscribe again from that device.',
  'push.cancel': 'Cancel',
  'push.saved': 'Device settings saved',
  'push.saving': 'Saving device settings',
  'push.testSent': 'The push service accepted the test notification.',
  'push.invalid':
    'The browser returned invalid subscription details. Try subscribing again.',
  'push.endpoint':
    'This browser uses a push service the server does not support.',
  'push.owned':
    'This browser subscription belongs to another account. Remove it from that account before subscribing again.',
  'push.browserFailed':
    'The browser could not create a push subscription. Check its notification settings and connection.',
  'push.expired':
    'This device subscription has expired or been removed. Subscribe again on that device.',
  'push.testPaused': 'Resume push for this device before sending a test.',
  'push.testLimited': 'Wait 30 seconds between test notifications.',
  'push.testNetwork':
    'The server could not reach the push service. Ask an administrator to check the network and Web Push proxy.',
  'push.testGatewayAuth':
    'The push service rejected the server’s credentials. Ask an administrator to check the VAPID key.',
  'push.testGatewayLimited':
    'The push service is limiting requests. Try again later.',
  'push.testGateway':
    'The push service could not accept the test notification. Try again later.',
  'push.deviceLimit':
    'You have reached the maximum number of devices. Remove a device you no longer use, then try again.',
  'push.failed': 'Unable to update push notifications. Please try again.',
  'push.loadingFailed': 'Unable to load devices. Please try again.',
  'push.retry': 'Retry',
  'push.description':
    'Turn push on separately on each device that should receive it. Once on, reminders arrive even when the app is closed.',
  'push.subscribe': 'Turn on push on this device',
  'push.test': 'Send test',
  'push.emptyHint':
    'Turn this device on above, or open this page on another device to turn it on there.',
  'push.nameHint': 'Leave the name empty to use the browser and system name.',
  'push.subscribed': 'Push is on for this device.',
  'push.removed': 'Device removed',
  'push.subscribedAt': 'Subscribed {{date}}',
  'push.emptyBlocked':
    'Once notifications are allowed, you can turn push on for this device.',
  'push.recheck': 'Check again',
  'push.blocked.unconfigured.title': 'Push is not configured',
  'push.blocked.unconfigured.hint':
    'Ask an administrator to configure the browser push channel (VAPID and secrets) in config.yml.',
  'push.blocked.unsupported.title': 'This browser cannot receive push',
  'push.blocked.unsupported.hint':
    'Push needs HTTPS and a browser with Web Push support. Open this page over HTTPS in a current browser.',
  'push.blocked.ios.title': 'Add the app to the Home Screen first',
  'push.blocked.ios.hint':
    'On iPhone or iPad (iOS 16.4 or later), open Safari’s Share menu, choose Add to Home Screen, then open the app from its icon and turn push on there.',
  'push.blocked.denied.title': 'This browser blocks notifications',
  'push.blocked.denied.hint':
    'Allow notifications in your browser’s site settings, then reload the page. On iPhone or iPad, add the app to the Home Screen and open it from there first.',
  'push.status.unavailable': 'Unavailable',
  'push.status.unavailableDetail': 'Push is not configured by an administrator',
  'push.status.denied': 'This browser blocks notifications',
  'push.status.unsupported': 'This browser cannot receive push',
  'push.status.otherDevices': 'Other devices with push on are not affected',
  'push.status.active': 'Devices on: {{n}}',
  'push.status.none': 'No devices on yet',
  'push.status.thisDevice': 'Including this device',
  'push.status.notThisDevice': 'Not on for this device',
  'push.status.notOnThisBrowser': 'Not on this browser',
  'channelType.title': 'Browser push',
  'channelType.testHint':
    'Sends a test notification to the browsers you turned push on for. Turn it on under Personal settings › Notifications first.',
};

export default messages;

import { dates, type Fixtures } from './fixtures.js';
export function inbox(data: Fixtures, userId: string, n: number) {
  const id = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const title = 'Fixture message ' + n;
  const notificationId = 'notice-' + n,
    deliveryId = 'delivery-' + n;
  data.add(
    'notification_dispatches',
    { id: notificationId, source_type: 'application', ...dates },
    { id: notificationId },
  );
  data.add(
    'notification_deliveries',
    {
      id: deliveryId,
      notification_id: notificationId,
      recipient_snapshot: JSON.stringify({ userId }),
      message_snapshot: JSON.stringify({
        title,
        body: 'Local inbox example ' + n,
      }),
      channel_name: 'in-app',
      channel_type: 'in-app',
      provider_type: 'in-app',
      status: 'accepted',
      attempt_count: 1,
      ...dates,
    },
    { id: deliveryId, notificationId, userId },
  );
  data.add(
    'notification_in_app_items',
    {
      id,
      user_id: userId,
      delivery_id: deliveryId,
      notification_id: notificationId,
      title,
      body: 'Local inbox example ' + n,
      ...dates,
    },
    { id, userId, deliveryId, notificationId },
  );
  return { id, title };
}

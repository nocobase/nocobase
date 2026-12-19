import type { ReactNode } from 'react';

import { Button } from '#components/button';
import { useContacts } from '@acme/app-plugin-crm/client';

export default function ContactsPage(): ReactNode {
  const contacts = useContacts();
  return <Button>{contacts.length}</Button>;
}

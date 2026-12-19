import type { ReactNode } from 'react';

import { Button } from '#components/button';
import { PhoneInput } from '#components/phone-input';

export default function ContactForm(): ReactNode {
  return (
    <form>
      <PhoneInput />
      <Button>Save</Button>
    </form>
  );
}

import { useTranslation } from '@nocobase/i18n/client';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState, type ComponentProps, type ReactElement } from 'react';

import { AUTH_LDAP_NAMESPACE } from '../namespace.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from './ui/input-group.js';

/** A password input with a button that shows or hides what was typed. */
export function PasswordInput({
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type'>): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const [visible, setVisible] = useState(false);
  return (
    <InputGroup className={className} data-disabled={props.disabled}>
      <InputGroupInput {...props} type={visible ? 'text' : 'password'} />
      <InputGroupAddon align='inline-end'>
        <InputGroupButton
          size='icon-xs'
          disabled={props.disabled}
          aria-label={t(visible ? 'login.hidePassword' : 'login.showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

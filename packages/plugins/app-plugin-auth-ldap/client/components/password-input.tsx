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
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';

/** A password input with a button that shows or hides what was typed. */
export function PasswordInput({
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type'>): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const [visible, setVisible] = useState(false);
  const action = t(visible ? 'login.hidePassword' : 'login.showPassword');
  return (
    <InputGroup className={className} data-disabled={props.disabled}>
      <InputGroupInput {...props} type={visible ? 'text' : 'password'} />
      <InputGroupAddon align='inline-end'>
        <Tooltip>
          <TooltipTrigger
            closeOnClick={false}
            render={
              <InputGroupButton
                size='icon-xs'
                className='size-7'
                disabled={props.disabled}
                aria-label={action}
                aria-pressed={visible}
                onClick={() => setVisible((value) => !value)}
              />
            }
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </TooltipTrigger>
          <TooltipContent>{action}</TooltipContent>
        </Tooltip>
      </InputGroupAddon>
    </InputGroup>
  );
}

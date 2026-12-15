// An application's ejected copy of client/pages/users/user-form.tsx with a Phone field saved with the rest of the
// form. Kept as close to the plugin's page as an application's copy would be. The Phone label is the application's own
// key, in the application's locale files, so it is called with `{ ns: APP_NS }`.
import {
  UserFormFrame,
  UserFormRoleFields,
  UserFormTextField,
  useUserForm,
  type ManagedUser,
} from '@nocobase/app-plugin-users/client';
import { APP_NS, useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { useParams } from 'react-router';

/** The user this form edits: what `GET /users/:userId` returns. Widen it with the fields an application's routes add. */
type User = ManagedUser & { readonly phone: string | null };

function UserFormContent(): ReactElement {
  // The plugin's namespace, written out so that an application's locale checks see these keys are the plugin's.
  const { t } = useTranslation('@nocobase/app-plugin-users');
  const form = useUserForm<User, { phone: string }>({
    extraFields: (user) => ({ phone: user?.phone ?? '' }),
  });
  return (
    <UserFormFrame form={form}>
      <UserFormTextField
        form={form}
        name='name'
        label={t('management.name')}
        required
      />
      <UserFormTextField
        form={form}
        name='username'
        label={t('management.username')}
        description={t('management.usernameHint')}
      />
      <UserFormTextField
        form={form}
        name='email'
        label={t('management.email')}
        type='email'
        required
      />
      {form.creating && (
        <UserFormTextField
          form={form}
          name='password'
          label={t('management.password')}
          type='password'
          autoComplete='new-password'
          required
        />
      )}
      <UserFormTextField
        form={form}
        name='phone'
        label={t('userManagement.phone', { ns: APP_NS })}
        type='tel'
      />
      <UserFormRoleFields form={form} />
    </UserFormFrame>
  );
}

/**
 * The New user dialog (a route without `:userId`) and the Edit user drawer (a route with `:userId`): name, username,
 * email, a password when creating, and the roles of each role scope. It closes back to its parent route and refreshes
 * the list through the parent's `<Outlet context={{ reload }} />` when one is given.
 */
export default function UserForm(): ReactElement {
  const { userId } = useParams();
  // A fresh form for every user, so nothing typed for one carries over to the next.
  return <UserFormContent key={userId ?? '$new'} />;
}

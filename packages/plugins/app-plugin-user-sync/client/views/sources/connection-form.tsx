import { useTranslation } from '@nocobase/i18n/client';
import {
  Component,
  createElement,
  lazy,
  Suspense,
  useState,
  type ComponentType,
  type LazyExoticComponent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Loading } from '../../components/loading.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import type {
  ClientUserSyncSourceType,
  UserSyncConnectionFormProps,
} from '../../source-types.js';

type Loader = NonNullable<ClientUserSyncSourceType['connectionForm']>;
type Form = LazyExoticComponent<ComponentType<UserSyncConnectionFormProps>>;

// One component for each loader, so showing the form again keeps its state.
const forms = new WeakMap<Loader, Form>();

function formOf(loader: Loader): Form {
  const form = forms.get(loader) ?? lazy(loader);
  forms.set(loader, form);
  return form;
}

/** A source plugin's own connection form. One that cannot be loaded or shown offers another try. */
export function ConnectionForm({
  loader,
  ...props
}: UserSyncConnectionFormProps & { readonly loader: Loader }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const [attempt, setAttempt] = useState(0);
  return (
    <FormBoundary
      key={attempt}
      fallback={
        <Alert variant='destructive'>
          <AlertDescription className='flex flex-wrap items-center gap-3'>
            {t('form.connectionFormFailed')}
            <Button
              size='sm'
              variant='outline'
              onClick={() => {
                forms.delete(loader);
                setAttempt((value) => value + 1);
              }}
            >
              {t('listFeedback.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      }
    >
      <Suspense fallback={<Loading className='py-6' />}>
        {createElement(formOf(loader), props)}
      </Suspense>
    </FormBoundary>
  );
}

class FormBoundary extends Component<
  { readonly fallback: ReactNode; readonly children: ReactNode },
  { readonly failed: boolean }
> {
  public override state: { readonly failed: boolean } = { failed: false };

  public static getDerivedStateFromError(): { readonly failed: boolean } {
    return { failed: true };
  }

  public override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

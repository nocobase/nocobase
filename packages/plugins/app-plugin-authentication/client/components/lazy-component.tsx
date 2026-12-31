import {
  Component,
  lazy,
  Suspense,
  useState,
  type ComponentType,
  type LazyExoticComponent,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { LazyComponentLoader } from '../authenticators.js';
import { useAuthenticationTranslation } from '../pages/i18n.js';
import { Button } from './ui/button.js';
import { Spinner } from './ui/spinner.js';

// One lazy component for each loader, so showing it again neither loads nor mounts it anew.
const components = new WeakMap<object, unknown>();

function componentOf<P>(
  loader: LazyComponentLoader<P>,
): LazyExoticComponent<ComponentType<P>> {
  const known = components.get(loader);
  if (known) return known as LazyExoticComponent<ComponentType<P>>;
  const component = lazy(loader as LazyComponentLoader<object>);
  components.set(loader, component);
  return component as unknown as LazyExoticComponent<ComponentType<P>>;
}

/**
 * A component an authenticator type loads only when it is shown. One that cannot be loaded says so in its own place and
 * offers another try, so the rest of the page, such as the password form, keeps working.
 */
export function LazyComponent<P extends object>({
  loader,
  props,
}: {
  readonly loader: LazyComponentLoader<P>;
  readonly props: P;
}): ReactElement {
  const [attempt, setAttempt] = useState(0);
  const Loaded = componentOf(loader) as ComponentType<P>;
  return (
    <LoadBoundary
      key={attempt}
      fallback={
        <LoadFailed
          onRetry={() => {
            components.delete(loader);
            setAttempt((value) => value + 1);
          }}
        />
      }
    >
      <Suspense
        fallback={
          <div className='flex justify-center py-6'>
            <Spinner />
          </div>
        }
      >
        <Loaded {...props} />
      </Suspense>
    </LoadBoundary>
  );
}

function LoadFailed({
  onRetry,
}: {
  readonly onRetry: () => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <div
      role='alert'
      className='flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm'
    >
      {t('authenticatorUi.loadFailed')}
      <Button size='sm' variant='outline' onClick={onRetry}>
        {t('settings.retry')}
      </Button>
    </div>
  );
}

class LoadBoundary extends Component<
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

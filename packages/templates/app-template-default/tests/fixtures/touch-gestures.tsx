import { NavigationGuardProvider } from '@nocobase/app-client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Link,
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from 'react-router';

import { FeedbackForm } from '../../client/components/feedback-form';
import { RouteDrawer } from '../../client/components/route-drawer';
import { Button } from '../../client/components/ui/button';
import { Input } from '../../client/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../../client/components/ui/sheet';
import enUS from '../../client/locales/en-US';
import '../../client/styles.css';

// The installed drawers with the real application stylesheet, for real touch input. No backend is needed.
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/app-template-default', resources: enUS },
});

function Side({
  side,
}: {
  readonly side: 'left' | 'right' | 'bottom';
}): ReactElement {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant='outline' />}>
        Open {side}
      </SheetTrigger>
      <SheetContent side={side}>
        <SheetHeader>
          <SheetTitle>Panel {side}</SheetTitle>
        </SheetHeader>
        <p className='h-60 px-6'>Plain text to select</p>
      </SheetContent>
    </Sheet>
  );
}

function Orders(): ReactElement {
  return (
    <main className='flex flex-col items-start gap-4 p-6'>
      <h1>Orders</h1>
      <Link to='/orders/edit'>Edit order</Link>
      <Side side='right' />
      <Side side='left' />
      <Side side='bottom' />
      <Outlet />
    </main>
  );
}

function EditOrder(): ReactElement {
  const navigate = useNavigate();
  const [picked, setPicked] = useState('none');
  const [name, setName] = useState('Original');
  return (
    <RouteDrawer title='Edit order'>
      <FeedbackForm
        id='order'
        values={() => ({ name })}
        savedValues={{ name: 'Original' }}
        onSubmit={async () => {
          await new Promise<void>((resolve) => {
            window.addEventListener('order-saved', () => resolve(), {
              once: true,
            });
          });
          await navigate('/orders');
        }}
      >
        <div className='space-y-4'>
          <Input
            aria-label='Name'
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type='submit'>Save</Button>
          <div data-testid='wide' className='overflow-x-auto border'>
            <div className='h-24 w-[1200px]'>A table wider than the drawer</div>
          </div>
          <output>Picked: {picked}</output>
          <Sheet>
            <SheetTrigger render={<Button variant='outline' />}>
              Choose
            </SheetTrigger>
            <SheetContent side='bottom'>
              <SheetHeader>
                <SheetTitle>Choose a department</SheetTitle>
              </SheetHeader>
              <Button className='m-6' onClick={() => setPicked('Product')}>
                Product
              </Button>
              <p className='h-60' />
            </SheetContent>
          </Sheet>
        </div>
      </FeedbackForm>
    </RouteDrawer>
  );
}

export default function TouchGestures(): ReactElement {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter initialEntries={['/orders']}>
        <NavigationGuardProvider>
          <Routes>
            <Route path='/orders' element={<Orders />}>
              <Route path='edit' element={<EditOrder />} />
            </Route>
          </Routes>
        </NavigationGuardProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}

const root = createRoot(document.getElementById('root')!);
let instance = 0;
function mount() {
  root.render(<TouchGestures key={instance++} />);
}
mount();
window.addEventListener('remount', mount);

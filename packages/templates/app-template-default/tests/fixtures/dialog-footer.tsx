import { useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { NavigationGuardProvider } from '@nocobase/app-client';
import { DataTableFilterSheet } from '../../client/components/data-table/filters';
import { FilePreviewDialog } from '../../client/extensions/nocobase-file-component-ui/components/file-preview-dialog';
import {
  BrowserRouter,
  useNavigate,
  Routes,
  Route,
  createMemoryRouter,
  Link,
  Outlet,
  RouterProvider,
} from 'react-router';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { Button } from '../../client/components/ui/button';
import { Input } from '../../client/components/ui/input';
import { Spinner } from '../../client/components/ui/spinner';
import {
  Dialog,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../client/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../client/components/ui/alert-dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../../client/components/ui/sheet';
import { RouteDialog } from '../../client/components/route-dialog';
import { RouteDrawer } from '../../client/components/route-drawer';
import enUS from '../../client/locales/en-US';
import '../../client/styles.css';

// Exercise installed primitives, portals, links and route footers with the real
// application stylesheet. No backend or authentication is needed for this fixture.
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/app-template-default', resources: enUS },
});

function scenario() {
  const params = new URLSearchParams(location.search);
  const kind = params.get('kind') ?? 'dialog';
  const chinese = params.has('chinese');
  const long = params.has('long');
  const pending = params.has('pending');
  const horizontal = params.has('horizontal');
  // The footer keeps a hint on one side and groups its actions in a layout element on the other.
  const grouped = params.has('grouped');
  const cancel = chinese ? '取消并返回实例列表' : 'Cancel';
  const submit = chinese
    ? '确认创建这个具有较长中文名称的应用实例并继续配置'
    : long
      ? 'Create this application instance and continue configuring its workspace'
      : 'Create instance';
  const title = chinese ? '创建应用实例' : 'Create application instance';
  const description = chinese
    ? '输入实例名称，然后创建实例。'
    : 'Enter a name to create an application instance.';

  return {
    params,
    kind,
    chinese,
    long,
    pending,
    horizontal,
    grouped,
    cancel,
    submit,
    title,
    description,
  };
}

function Editor() {
  const { kind, chinese, grouped, long } = scenario();
  const navigate = useNavigate();
  return (
    <form
      id='instance-form'
      onSubmit={(event) => {
        event.preventDefault();
        void navigate('/instances?created=1');
      }}
    >
      <label htmlFor='instance-name'>
        {chinese ? '实例名称' : 'Instance name'}
      </label>
      <Input id='instance-name' required defaultValue='Customer portal' />
      {grouped && (
        <Button type='button' variant='outline' data-testid='body-action'>
          {chinese ? '检查名称' : 'Check name'}
        </Button>
      )}
      {long && !kind.startsWith('alert') && (
        <div className='h-[900px]' aria-hidden='true' />
      )}
    </form>
  );
}

function Actions() {
  const { kind, pending, cancel, submit } = scenario();
  return (
    <>
      {kind === 'dialog-close' ? (
        <DialogClose
          disabled={pending}
          data-testid='cancel'
          render={<Button variant='outline' />}
        >
          {cancel}
        </DialogClose>
      ) : (
        <Button
          variant='outline'
          nativeButton={false}
          disabled={pending}
          data-testid='cancel'
          render={<Link to='/instances?filter=recent' />}
        >
          {cancel}
        </Button>
      )}
      <Button
        type='submit'
        form='instance-form'
        disabled={pending}
        aria-busy={pending}
        data-testid='submit'
      >
        {pending && <Spinner data-icon='inline-start' />}
        {pending ? 'Creating instance…' : submit}
      </Button>
    </>
  );
}

function Group({ children }: { children: ReactNode }) {
  const { grouped, chinese } = scenario();
  if (!grouped) return children;
  return (
    <>
      <p
        className='text-xs text-muted-foreground sm:mr-auto'
        data-testid='hint'
      >
        {chinese
          ? '请先完善以下必填项：实例名称、所属工作区、访问地址和负责人，然后再创建实例'
          : 'Complete the required fields first: instance name, workspace, address and owner'}
      </p>
      <div
        className='flex flex-col-reverse gap-2 sm:flex-row sm:items-center'
        data-testid='group'
      >
        {(['sm', 'xs', 'icon'] as const).map((size) => (
          <Button
            key={size}
            size={size}
            variant='outline'
            aria-label={size}
            data-testid={`size-${size}`}
          >
            ?
          </Button>
        ))}
        {children}
      </div>
    </>
  );
}

export default function Overlay() {
  const { kind, pending, title, description, horizontal, cancel, submit } =
    scenario();
  const [open, setOpen] = useState(true);
  if (kind === 'route' || kind === 'drawer') {
    const Component = kind === 'drawer' ? RouteDrawer : RouteDialog;
    return (
      <Component
        title={title}
        description={description}
        footer={
          <Group>
            <Actions />
          </Group>
        }
        beforeClose={() => !pending}
      >
        <Editor />
      </Component>
    );
  }
  if (kind === 'alert' || kind === 'alert-small') {
    return (
      <AlertDialog
        open={open}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
      >
        <AlertDialogContent size={kind === 'alert-small' ? 'sm' : 'default'}>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <Editor />
          <AlertDialogFooter
            className={horizontal ? 'flex-row items-center' : undefined}
          >
            <Group>
              <AlertDialogCancel disabled={pending} data-testid='cancel'>
                {cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                type='submit'
                form='instance-form'
                disabled={pending}
                aria-busy={pending}
                data-testid='submit'
              >
                {pending && <Spinner data-icon='inline-start' />}
                {pending ? 'Creating instance…' : submit}
              </AlertDialogAction>
            </Group>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!pending) setOpen(value);
      }}
    >
      <DialogContent className='flex flex-col overflow-hidden'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 overflow-y-auto'>
          <Editor />
        </div>
        <DialogFooter
          className={horizontal ? 'flex-row items-center' : undefined}
        >
          <Group>
            <Actions />
          </Group>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MobileOverlays() {
  const [preview, setPreview] = useState(false);
  const [actions, setActions] = useState(false);
  const [rename, setRename] = useState(false);
  return (
    <main className='space-y-4 p-6'>
      <h1>Application instances</h1>
      <div className='flex gap-2'>
        <Button nativeButton={false} render={<Link to='details' />}>
          Instance details
        </Button>
        <Button variant='outline' onClick={() => setPreview(true)}>
          Preview logo
        </Button>
        <Sheet open={actions} onOpenChange={setActions}>
          <SheetTrigger render={<Button variant='outline' />}>
            Actions
          </SheetTrigger>
          <SheetContent side='bottom'>
            <SheetHeader>
              <SheetTitle>Instance actions</SheetTitle>
              <SheetDescription>Choose what to do next.</SheetDescription>
            </SheetHeader>
            <Button
              className='m-4'
              onClick={() => {
                // One tap closes this layer and opens the next one.
                setActions(false);
                setRename(true);
              }}
            >
              Rename instance
            </Button>
          </SheetContent>
        </Sheet>
        <DataTableFilterSheet count={0}>
          <label>
            Status
            <Input placeholder='All statuses' />
          </label>
        </DataTableFilterSheet>
      </div>
      <FilePreviewDialog
        open={preview}
        onOpenChange={setPreview}
        files={[
          {
            id: 'mark',
            disk: 'local',
            key: 'logo-mark.png',
            ext: 'png',
            filename: 'logo-mark.png',
            mimeType: 'image/png',
            size: 0,
            contentUrl: new URL('../../assets/logo-mark.png', location.href)
              .href,
            createdAt: '2026-01-01',
            updatedAt: '2026-01-01',
          },
        ]}
      />
      <Dialog open={rename} onOpenChange={setRename}>
        <DialogContent>
          <DialogTitle>Rename instance</DialogTitle>
          <Input aria-label='New name' placeholder='New name' />
        </DialogContent>
      </Dialog>
      <Outlet />
    </main>
  );
}

function MobileDetails() {
  return (
    <RouteDrawer title='Instance details'>
      <div className='space-y-4'>
        <Input aria-label='Name' defaultValue='Workspace' />
        <Dialog>
          <DialogTrigger render={<Button />}>Edit instance</DialogTrigger>
          <DialogContent>
            <DialogTitle>Edit instance</DialogTitle>
            <Input aria-label='Description' placeholder='Description' />
            <AlertDialog>
              <AlertDialogTrigger render={<Button />}>
                Save changes
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Save changes?</AlertDialogTitle>
                <AlertDialogDescription>
                  Apply these changes to the workspace.
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction>Save</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </DialogContent>
        </Dialog>
      </div>
    </RouteDrawer>
  );
}

function mount() {
  const { params, kind } = scenario();
  document.documentElement.dataset.theme = params.get('preset') ?? 'default';
  document.documentElement.classList.toggle('dark', params.has('dark'));
  const router = createMemoryRouter(
    [
      {
        path: '/instances',
        element: (
          <main className='p-6'>
            <h1>Application instances</h1>
            <p data-testid='location'>Instance list</p>
            <Outlet />
          </main>
        ),
        children: [{ path: 'new', element: <Overlay /> }],
      },
    ],
    { initialEntries: ['/instances/new?filter=recent'] },
  );
  router.subscribe((state) => {
    const output = document.querySelector('[data-testid=location]');
    if (output)
      output.textContent = state.location.pathname + state.location.search;
  });
  const root = createRoot(document.getElementById('root')!);
  root.render(
    <TestI18nProvider runtime={runtime}>
      {kind === 'mobile' ? (
        <BrowserRouter>
          <NavigationGuardProvider>
            <Routes>
              <Route path={location.pathname} element={<MobileOverlays />}>
                <Route path='details' element={<MobileDetails />} />
              </Route>
            </Routes>
          </NavigationGuardProvider>
        </BrowserRouter>
      ) : (
        <RouterProvider router={router} />
      )}
    </TestI18nProvider>,
  );

  return () => {
    root.unmount();
    router.dispose();
  };
}

let unmount = mount();
window.addEventListener('remount', () => {
  unmount();
  unmount = mount();
});

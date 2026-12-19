import type { ReactElement } from 'react';
import { Button } from '#components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerDescription,
} from '#components/ui/drawer';

export function DrawerDemo(): ReactElement {
  return (
    <div className='p-6'>
      <Drawer swipeDirection='down'>
        <DrawerTrigger render={<Button />}>Show details</DrawerTrigger>
        <DrawerContent side='bottom'>
          <DrawerHeader>
            <DrawerTitle>Order details</DrawerTitle>
            <DrawerDescription className='text-muted-foreground'>
              Order #2048 is ready for pickup.
            </DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

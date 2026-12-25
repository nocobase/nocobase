import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { ListFeedback, ListFeedbackActions } from '#components/list-feedback';

export function ListFeedbackDemo(): ReactElement {
  return (
    // The Sign in control is a router link.
    <MemoryRouter>
      <div className='space-y-4 p-6'>
        <ListFeedback state='loading' />
        <ListFeedback state='empty' placeholder={{ density: 'inline' }} />
        <ListFeedback
          state='no-results'
          placeholder={{ density: 'inline' }}
          onClear={() => undefined}
        />
        <ListFeedback state='forbidden' />
        <ListFeedback
          state='failed'
          placeholder={{ density: 'inline' }}
          onRetry={() => undefined}
        />
        <div className='space-y-2'>
          <div className='flex justify-end'>
            <ListFeedbackActions
              state='refresh-failed'
              onRetry={() => undefined}
            />
          </div>
          <ListFeedback state='refresh-failed'>
            <p>Previously loaded equipment record</p>
          </ListFeedback>
        </div>
        <div className='space-y-2'>
          <div className='flex justify-end'>
            <ListFeedbackActions state='unauthenticated' />
          </div>
          <ListFeedback state='unauthenticated' />
        </div>
      </div>
    </MemoryRouter>
  );
}

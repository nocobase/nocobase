// The new skill dialog asks before closing while it holds an unsaved draft.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clientMocks, resetApi } from './fake-client.js';
import { renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: NewSkillPage } =
  await import('../../client/pages/skills/new.js');

async function cancelAndAnswer(answer: string): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: 'actions.cancel' }));
  // The question is nested in the dialog, outside what jsdom reports as accessible: found by its text.
  expect(await screen.findByText('unsavedChanges.title')).toBeInTheDocument();
  fireEvent.click(screen.getByText(answer));
  await waitFor(() =>
    expect(screen.queryByText('unsavedChanges.title')).toBeNull(),
  );
}

describe('dialogs with unsaved input', () => {
  beforeEach(() => {
    resetApi({}, ['agents.skills/read', 'agents.skills/manage']);
  });

  it('asks before discarding a new skill', async () => {
    renderRoute(<NewSkillPage />, '/skills/new', '/skills/new');
    fireEvent.change(await screen.findByLabelText('skillsPage.new.name'), {
      target: { value: 'review' },
    });
    await cancelAndAnswer('unsavedChanges.keepEditing');
    expect(screen.getByLabelText('skillsPage.new.name')).toHaveValue('review');
    await cancelAndAnswer('unsavedChanges.discard');
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
  });
});

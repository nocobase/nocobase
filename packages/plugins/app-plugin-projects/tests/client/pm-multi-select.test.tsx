import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clientMocks } from './fake-client.js';

vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());

const { PmMultiSelect } =
  await import('../../client/components/pm-multi-select.js');

const options = [
  { value: 'member', label: 'Member' },
  { value: 'owner', label: 'Owner', disabled: true },
];

afterEach(cleanup);

describe('PmMultiSelect chips', () => {
  it('names each remove button after the option it removes', async () => {
    const onChange = vi.fn();
    render(
      <PmMultiSelect
        aria-label='Roles'
        options={options}
        value={['member', 'owner']}
        onChange={onChange}
      />,
    );
    const remove = screen.getByRole('button', {
      name: 'common.removeOption(name=Member)',
    });
    // An option the viewer may not change keeps its chip without a remove button.
    expect(
      screen.queryByRole('button', { name: 'common.removeOption(name=Owner)' }),
    ).toBeNull();
    await userEvent.click(remove);
    expect(onChange).toHaveBeenCalledWith(['owner']);
  });
});

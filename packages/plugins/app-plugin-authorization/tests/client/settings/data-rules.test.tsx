// @vitest-environment jsdom
import { answerApi } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';
import { expect, it } from 'vitest';

import type { AuthorizationOptionsResponse } from '../../../client/index.js';
import enUS from '../../../client/locales/en-US.js';
import RestrictionRules from '../../../client/settings/restriction-rules.js';
import SharingRules from '../../../client/settings/sharing-rules.js';
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';

const words = enUS.settings;
const scope = {
  key: 'projects',
  title: 'Projects',
  collection: 'projects',
  fields: ['name'],
  recordAccess: ['allRecords', 'own'],
};
const catalog: AuthorizationOptionsResponse = {
  sections: [
    {
      name: 'business',
      title: 'Business',
      order: 0,
      subsections: [
        {
          name: 'projects',
          title: 'Projects',
          resources: [
            {
              type: 'composite',
              id: 'projects',
              title: 'Projects',
              actions: [{ name: 'view', title: 'View' }],
              dataScopes: { view: [scope] },
            },
          ],
        },
      ],
    },
  ],
  recordAccess: [
    { key: 'allRecords', title: 'All records', collections: ['projects'] },
    { key: 'own', title: 'Own records', collections: ['projects'] },
  ],
  subjectTypes: [
    { type: 'user', title: 'Users', selection: { type: 'collection' } },
    {
      type: 'authenticated',
      title: 'Signed-in users',
      selection: { type: 'fixed', id: '*' },
    },
  ],
  collections: [],
};
const users = [
  { id: 'u1', title: 'Alice', description: 'alice@example.com' },
  { id: 'u2', title: 'Bob' },
];
const restriction = {
  key: 'interns',
  title: 'Interns see their own projects',
  resource: { type: 'composite', id: 'projects' },
  actions: [
    {
      action: 'view',
      scopeKey: 'projects',
      selection: { type: 'recordAccess', key: 'own' },
    },
  ],
  subjects: [{ type: 'user', id: 'u2' }],
  reason: 'Training period',
};

function Where() {
  const location = useLocation();
  return <output data-testid='where'>{location.search}</output>;
}

/** Answers a rule surface, its catalog and its user directory, recording each write. */
function surface(
  path: string,
  initial: readonly unknown[],
  writes: { method: string; path: string; json?: unknown }[],
) {
  let rules = [...initial];
  return answerApi((request) => {
    if (request.path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (request.path === `authorization/${path}/options`)
      return { data: catalog };
    if (request.path === `authorization/${path}/subjects/user`)
      return { data: users, meta: { total: users.length } };
    if (request.path === `authorization/${path}/subjects/user/resolve`)
      return {
        data: users.filter((user) =>
          (Reflect.get(request.json as object, 'ids') as string[]).includes(
            user.id,
          ),
        ),
      };
    if (request.method && request.method !== 'GET') {
      writes.push({
        method: request.method,
        path: request.path,
        json: request.json,
      });
      if (request.method === 'POST') {
        rules = [...rules, request.json];
        return Response.json({ data: request.json }, { status: 201 });
      }
      if (request.method === 'PATCH') {
        const next = { ...restriction, ...(request.json as object) };
        rules = [next];
        return { data: next };
      }
      rules = [];
      return new Response(null, { status: 204 });
    }
    return { data: rules, meta: { total: rules.length } };
  });
}

it('creates a sharing rule in a side sheet, naming who it shares with and never offering every record', async () => {
  const user = userEvent.setup();
  const writes: { method: string; path: string; json?: unknown }[] = [];
  await renderWithApp(
    <>
      <Routes>
        <Route path='/rules' element={<SharingRules />} />
      </Routes>
      <Where />
    </>,
    {
      namespace: 'app',
      route: '/rules',
      fetch: surface('sharingRules', [], writes),
    },
  );
  await user.click(
    await screen.findByRole('button', { name: words.sharingRules.new }),
  );
  const sheet = await screen.findByRole('dialog', {
    name: words.sharingRules.new,
  });
  await user.type(
    within(sheet).getByRole('textbox', { name: words.sharingRules.name }),
    'Team projects',
  );
  // Nothing about operations or scopes shows before there is a business object to set them for.
  expect(
    within(sheet).getByText(words.defaultAccess.scopesAfterResource),
  ).toBeVisible();
  expect(
    within(sheet).queryByText(words.sharingRules.scopeHint),
  ).not.toBeInTheDocument();
  // The key follows the name until it is typed.
  expect(within(sheet).getByRole('textbox', { name: words.key })).toHaveValue(
    'team-projects',
  );
  await user.click(
    within(sheet).getByRole('combobox', {
      name: words.defaultAccess.resource,
    }),
  );
  await user.click(await screen.findByRole('option', { name: 'Projects' }));
  expect(within(sheet).getByRole('textbox', { name: words.key })).toHaveValue(
    'team-projects',
  );
  await user.click(
    within(sheet).getByRole('combobox', { name: 'View · Projects' }),
  );
  expect(
    screen.queryByRole('option', { name: 'All records' }),
  ).not.toBeInTheDocument();
  await user.click(await screen.findByRole('option', { name: 'Own records' }));
  // The subjects are required, and both the group and its Add button describe them so.
  const subjects = within(sheet).getByRole('group', {
    name: words.sharingRules.subjects,
  });
  expect(subjects).toHaveAccessibleDescription(words.ruleSubjects.required);
  expect(
    within(subjects).getByRole('button', {
      name: words.ruleSubjects.addSubject,
    }),
  ).toHaveAccessibleDescription(words.ruleSubjects.required);
  // Saving without anyone to share with is refused before any request, and the error joins the description.
  await user.click(within(sheet).getByRole('button', { name: words.save }));
  expect(
    await within(sheet).findByText(words.sharingRules.subjectsRequired),
  ).toBeVisible();
  expect(subjects).toHaveAccessibleDescription(
    `${words.ruleSubjects.required} ${words.sharingRules.subjectsRequired}`,
  );
  expect(writes).toEqual([]);
  await user.click(
    within(sheet).getByRole('button', { name: words.ruleSubjects.addSubject }),
  );
  const picker = await screen.findByRole('dialog', {
    name: words.ruleSubjects.addSubjectTitle,
  });
  // The description names only the kinds this application has.
  expect(picker).toHaveAccessibleDescription(
    'Choose one or more: Users or Signed-in users.',
  );
  const everyone = within(picker).getByRole('button', {
    name: 'Signed-in users',
  });
  const alice = await within(picker).findByRole('button', { name: 'Alice' });
  // Several are picked in one go, and the sheet says at once whom the rule then covers.
  await user.click(alice);
  await user.click(everyone);
  expect(alice).toHaveAttribute('aria-pressed', 'true');
  expect(everyone).toHaveAttribute('aria-pressed', 'true');
  expect(
    within(subjects)
      .getAllByRole('listitem', { hidden: true })
      .map((item) => item.textContent),
  ).toEqual(['UsersAlice', 'Signed-in users']);
  expect(subjects).toHaveTextContent(
    '“Signed-in users” already covers everyone else listed here',
  );
  // Picking again takes the subject out.
  await user.click(everyone);
  expect(everyone).toHaveAttribute('aria-pressed', 'false');
  expect(subjects).not.toHaveTextContent('already covers');
  // Everyone fits on the first page, so the list offers nothing more to load.
  expect(
    within(picker).queryByRole('button', { name: /Load more/ }),
  ).not.toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(picker).not.toBeInTheDocument());
  await within(sheet).findByText('Alice');
  expect(
    within(sheet).getByText(
      'Share Projects (View · Projects: Own records) with Alice',
    ),
  ).toBeVisible();
  await user.type(
    within(sheet).getByRole('textbox', { name: words.sharingRules.reason }),
    'Same team',
  );
  await user.click(within(sheet).getByRole('button', { name: words.save }));
  await waitFor(() =>
    expect(writes).toEqual([
      {
        method: 'POST',
        path: 'authorization/sharingRules',
        json: {
          key: 'team-projects',
          resource: { type: 'composite', id: 'projects' },
          actions: [
            {
              action: 'view',
              scopeKey: 'projects',
              selection: { type: 'recordAccess', key: 'own' },
            },
          ],
          subjects: [{ type: 'user', id: 'u1' }],
          title: 'Team projects',
          reason: 'Same team',
        },
      },
    ]),
  );
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
  expect(
    await screen.findByRole('link', { name: 'Team projects' }),
  ).toBeVisible();
  expect(screen.getByTestId('where')).toHaveTextContent('');
});

it('edits a restriction rule and asks once before discarding a draft', async () => {
  const user = userEvent.setup();
  const writes: { method: string; path: string; json?: unknown }[] = [];
  await renderWithApp(
    <>
      <Routes>
        <Route path='/rules' element={<RestrictionRules />} />
      </Routes>
      <Where />
    </>,
    {
      namespace: 'app',
      route: '/rules?edit=interns',
      fetch: surface('restrictionRules', [restriction], writes),
    },
  );
  const sheet = await screen.findByRole('dialog', {
    name: words.restrictionRules.edit,
  });
  expect(
    await within(sheet).findByText(
      'Bob reach at most View · Projects: Own records of Projects',
    ),
  ).toBeVisible();
  const reason = within(sheet).getByRole('textbox', {
    name: words.restrictionRules.reason,
  });
  await user.clear(reason);
  await user.click(within(sheet).getByRole('button', { name: words.cancel }));
  // One question, not one from the sheet and another from the page.
  const confirm = await screen.findByRole('alertdialog');
  expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
  expect(
    within(confirm).getByRole('button', { name: words.discardChanges }),
  ).toBeVisible();
  await user.click(
    within(confirm).getByRole('button', { name: words.keepEditing }),
  );
  expect(sheet).toBeInTheDocument();
  await user.click(within(sheet).getByRole('button', { name: words.save }));
  await waitFor(() =>
    expect(writes).toEqual([
      {
        method: 'PATCH',
        path: 'authorization/restrictionRules/interns',
        json: {
          actions: restriction.actions,
          subjects: restriction.subjects,
          title: restriction.title,
          reason: null,
        },
      },
    ]),
  );
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByTestId('where')).toHaveTextContent('');
});

it('deletes a restriction rule from its sheet after confirmation', async () => {
  const user = userEvent.setup();
  const writes: { method: string; path: string; json?: unknown }[] = [];
  await renderWithApp(
    <Routes>
      <Route path='/rules' element={<RestrictionRules />} />
    </Routes>,
    {
      namespace: 'app',
      route: '/rules?edit=interns',
      fetch: surface('restrictionRules', [restriction], writes),
    },
  );
  const sheet = await screen.findByRole('dialog', {
    name: words.restrictionRules.edit,
  });
  // The sheet's actions show once the rule has loaded.
  await user.click(
    await within(sheet).findByRole('button', {
      name: words.defaultAccess.delete,
    }),
  );
  const confirm = await screen.findByRole('alertdialog');
  expect(confirm).toHaveAccessibleName(/Interns see their own projects/);
  expect(writes).toEqual([]);
  await user.click(
    within(confirm).getByRole('button', { name: words.defaultAccess.delete }),
  );
  await waitFor(() =>
    expect(writes).toEqual([
      { method: 'DELETE', path: 'authorization/restrictionRules/interns' },
    ]),
  );
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
  expect(
    await screen.findByText(words.restrictionRules.emptyTitle),
  ).toBeVisible();
});

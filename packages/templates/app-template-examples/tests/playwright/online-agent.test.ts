import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createOnlineAgentModelFixture } from '../fixtures/online-agent-model.js';

const applicationUrl = process.env.APP_URL;
test.skip(
  !applicationUrl || !process.env.E2E_USERNAME || !process.env.E2E_PASSWORD,
  'Set APP_URL to an isolated application entry and E2E_USERNAME/E2E_PASSWORD to its administrator.',
);
test.use({
  viewport: { width: 1440, height: 1000 },
  locale: 'en-US',
  launchOptions: process.env.E2E_BROWSER_PATH
    ? { executablePath: process.env.E2E_BROWSER_PATH }
    : {},
});

test('manages agents from the row menu and shows only View to a reader', async ({
  page,
  browser,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const headers = { origin: new URL(app).origin };
  const mutationHeaders = () => ({
    ...headers,
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  });
  const suffix = randomUUID().slice(0, 8);
  const serviceTitle = `Local model ${suffix}`;
  const role = `agent-reader-${suffix}`;
  const fixture = await createOnlineAgentModelFixture();
  let service: string | undefined;
  let chatId: string | undefined;
  let codingId: string | undefined;
  let runnerId: string | undefined;
  let readerId: string | undefined;
  let roleCreated = false;
  const reader = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 1440, height: 1000 },
  });
  const screenshot = async (name: string, target = page) => {
    const directory = process.env.E2E_SCREENSHOT_DIR;
    if (!directory) return;
    await mkdir(directory, { recursive: true });
    await target.screenshot({
      path: path.join(directory, name),
      animations: 'disabled',
    });
  };
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const post = (route: string, data: unknown) =>
      page.request.post(app + '/api/' + route, {
        headers: mutationHeaders(),
        data,
      });
    const serviceResponse = await post('agents/services', {
      title: serviceTitle,
      provider: 'openai-compatible',
      baseUrl: fixture.url,
      apiKey: 'isolated-local-fixture-only',
      enabled: true,
      models: [{ value: 'fixture-chat', kind: 'chat' }],
    });
    expect(serviceResponse.status()).toBe(201);
    service = (await serviceResponse.json()).data.name;
    const chatResponse = await post('agents/chatAgents', {
      modelService: service,
      agents: [{ model: 'fixture-chat' }],
    });
    expect(chatResponse.status()).toBe(201);
    const [chat] = (await chatResponse.json()).data as {
      id: string;
      name: string;
    }[];
    chatId = chat!.id;
    const chatName = chat!.name;
    const token = await post('agents/runners/registrationTokens', {
      trust: 'team',
    });
    expect(token.status()).toBe(201);
    const model = `menu-model-${suffix}`;
    const registration = await post('agents/runners/register', {
      registrationToken: (await token.json()).data.token,
      name: 'Browser fixture runtime',
      hostname: 'local-fixture',
      os: 'linux',
      arch: 'x64',
      version: '0.0.1',
      protocolVersion: 18,
      features: ['input'],
      tools: [
        {
          kind: 'claude',
          authenticated: true,
          modelsDetectionStatus: 'detected',
          models: [{ id: model }],
        },
      ],
      slots: 1,
    });
    expect(registration.status()).toBe(200);
    runnerId = (await registration.json()).data.runnerId as string;
    const codingResponse = await post('agents/runnerAgents', {
      tool: 'claude',
      model,
    });
    expect(codingResponse.status()).toBe(201);
    const coding = (await codingResponse.json()).data as {
      id: string;
      name: string;
    };
    codingId = coding.id;
    const codingName = coding.name;

    await page.goto(app + '/settings/agents');
    const chatRow = page.getByTestId(`agent-${chatId}`);
    const chatMenu = page.getByRole('menu');
    const chatActions = page.getByRole('button', {
      name: `Actions for ${chatName}`,
      expanded: false,
    });
    await chatActions.click();
    await expect(
      chatMenu.getByRole('menuitem', { name: 'Delete' }),
    ).toBeVisible();
    await screenshot('agents-chat-menu.png');
    await chatMenu.getByRole('menuitem', { name: 'Edit' }).click();
    const edit = page.getByRole('dialog');
    await expect(
      edit.getByText(
        'You can also enable or disable this agent from its list menu.',
      ),
    ).toBeVisible();
    await expect(edit.getByRole('button', { name: 'Delete' })).toHaveCount(0);
    await edit
      .getByRole('switch', { name: 'Enabled', exact: true })
      .scrollIntoViewIfNeeded();
    await screenshot('agents-edit.png');
    await edit.getByRole('button', { name: 'Cancel' }).click();
    await expect(edit).toBeHidden();

    const codingActions = page.getByRole('button', {
      name: `Actions for ${codingName}`,
      expanded: false,
    });
    await codingActions.click();
    await expect(chatMenu.getByRole('menuitem')).toHaveText([
      'Edit',
      'Disable',
    ]);
    await screenshot('agents-coding-menu.png');
    await chatMenu.getByRole('menuitem', { name: 'Disable' }).click();
    await expect(
      page.getByText(`Disabled ${codingName}`, { exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId(`agent-${codingId}`)).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('agents-filter-disabled').click();
    await expect(
      page.getByTestId(`agent-${codingId}`).getByText(codingName),
    ).toBeInViewport();
    await expect(codingActions).toBeInViewport();
    await codingActions.click();
    await expect(chatMenu.getByRole('menuitem')).toHaveText(['Edit', 'Enable']);
    await screenshot('agents-coding-menu-phone.png');
    await chatMenu.getByRole('menuitem', { name: 'Enable' }).click();
    await expect(
      page.getByText(`Enabled ${codingName}`, { exact: true }),
    ).toBeVisible();
    await page.getByTestId('agents-filter-enabled').click();
    await page.setViewportSize({ width: 1440, height: 1000 });

    const createdRole = await post('authorization/permissionSets', {
      key: role,
      title: 'Agent reader',
      grants: [
        {
          resource: { type: 'settings', id: 'agents.agents' },
          actions: [{ action: 'read' }],
        },
      ],
    });
    expect(createdRole.status(), await createdRole.text()).toBe(201);
    roleCreated = true;
    const registered = await reader.request.post(
      app + '/api/auth/sign-up/email',
      {
        headers,
        data: {
          email: `${role}@example.test`,
          name: 'Agent reader',
          password: 'Synthetic-agent-reader-fixture',
        },
      },
    );
    expect(registered.status()).toBe(200);
    readerId = (await registered.json()).user.id as string;
    expect(
      (
        await post(`authorization/permissionSets/${role}/assignments`, {
          id: randomUUID(),
          subject: { type: 'user', id: readerId },
        })
      ).status(),
    ).toBe(201);
    const readPage = await reader.newPage();
    await readPage.goto(app + '/settings/agents');
    const view = readPage.getByRole('button', { name: `View ${chatName}` });
    await expect(view).toBeVisible();
    await expect(
      readPage.getByRole('button', { name: 'Add agent', exact: true }),
    ).toHaveCount(0);
    await expect(
      readPage.getByRole('button', { name: /^Actions for / }),
    ).toHaveCount(0);
    await screenshot('agents-read-only.png', readPage);
    await view.click();
    await expect(readPage.getByTestId('agent-name')).toBeDisabled();
    await expect(
      readPage.getByRole('button', { name: 'Save', exact: true }),
    ).toHaveCount(0);

    const drawer = page.getByTestId('add-agent');
    const source = drawer.getByTestId(`add-agent-source-${service}`);
    const openDrawer = async () => {
      await page.getByTestId('agents-available-open').click();
      await drawer.getByTestId('add-agent-search').fill('fixture-chat');
    };
    await openDrawer();
    const added = drawer
      .getByTestId(`add-agent-added-${chatId}`)
      .getByRole('checkbox');
    await expect(added).toBeChecked();
    await expect(added).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    const deleteDialog = page.getByRole('alertdialog', {
      name: `Delete ${chatName}?`,
    });
    await chatActions.click();
    await chatMenu.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(deleteDialog.getByText(/add the model again/)).toBeVisible();
    await screenshot('agents-delete.png');
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(chatRow).toBeVisible();
    await chatActions.click();
    await chatMenu.getByRole('menuitem', { name: 'Delete' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(chatRow).toBeHidden();
    chatId = undefined;
    await openDrawer();
    const addable = source
      .getByTestId('add-agent-model-fixture-chat')
      .getByRole('checkbox');
    await expect(addable).toBeEnabled();
    await addable.check();
    await expect(drawer.getByTestId('add-agent-submit')).toHaveText('Add 1');
    await screenshot('agents-model-addable-again.png');
  } finally {
    await reader.close();
    if (roleCreated)
      await page.request.delete(
        app + `/api/authorization/permissionSets/${role}`,
        { headers: mutationHeaders() },
      );
    if (readerId)
      await page.request.delete(app + `/api/users/${readerId}?confirm=true`, {
        headers: mutationHeaders(),
      });
    if (chatId)
      await page.request.delete(app + `/api/agents/${chatId}`, { headers });
    if (service)
      await page.request.delete(app + `/api/agents/services/${service}`, {
        headers,
      });
    if (codingId) {
      const url = app + `/api/agents/${codingId}`;
      const agent = await page.request.get(url, { headers });
      if (agent.ok()) {
        await page.request.patch(url, {
          headers,
          data: {
            enabled: false,
            expectedRevision: (await agent.json()).data.revision,
          },
        });
      }
    }
    if (runnerId) {
      const url = app + `/api/agents/runners/${runnerId}`;
      await page.request.post(url + '/revoke', { headers });
      await page.request.delete(url, { headers });
    }
    await fixture.close();
  }
});

test('enables disabled agents again from Add agent, keeping their settings', async ({
  page,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const headers = { origin: new URL(app).origin };
  const mutationHeaders = () => ({
    ...headers,
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  });
  const suffix = randomUUID().slice(0, 8);
  const tag = `v13-${suffix}`;
  const fixture = await createOnlineAgentModelFixture();
  let service: string | undefined;
  let codingId: string | undefined;
  let runnerId: string | undefined;
  const screenshot = async (name: string) => {
    const directory = process.env.E2E_SCREENSHOT_DIR;
    if (!directory) return;
    await mkdir(directory, { recursive: true });
    await page.screenshot({
      path: path.join(directory, name),
      animations: 'disabled',
    });
  };
  const readAgent = async (id: string) => {
    const response = await page.request.get(app + `/api/agents/${id}`, {
      headers,
    });
    expect(response.status()).toBe(200);
    return (await response.json()).data as {
      name: string;
      description: string | null;
      status: string;
      revision: number;
    };
  };
  const disable = async (id: string, description: string) => {
    const current = await readAgent(id);
    const response = await page.request.patch(app + `/api/agents/${id}`, {
      headers: mutationHeaders(),
      data: {
        description,
        enabled: false,
        expectedRevision: current.revision,
      },
    });
    expect(response.status(), await response.text()).toBe(200);
  };
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const post = (route: string, data: unknown) =>
      page.request.post(app + '/api/' + route, {
        headers: mutationHeaders(),
        data,
      });
    // One model with a disabled agent, one with an enabled agent, one without any.
    const [paused, kept, fresh] = ['a', 'b', 'c'].map(
      (letter) => `${tag}-${letter}`,
    ) as [string, string, string];
    const serviceResponse = await post('agents/services', {
      title: `Local model ${suffix}`,
      provider: 'openai-compatible',
      baseUrl: fixture.url,
      apiKey: 'isolated-local-fixture-only',
      enabled: true,
      models: [paused, kept, fresh].map((value) => ({ value, kind: 'chat' })),
    });
    expect(serviceResponse.status()).toBe(201);
    service = (await serviceResponse.json()).data.name as string;
    const chatResponse = await post('agents/chatAgents', {
      modelService: service,
      agents: [{ model: paused }, { model: kept }],
    });
    expect(chatResponse.status()).toBe(201);
    const [pausedAgent, keptAgent] = (await chatResponse.json()).data as {
      id: string;
      name: string;
    }[];
    await disable(pausedAgent!.id, 'Kept chat description');

    const token = await post('agents/runners/registrationTokens', {
      trust: 'team',
    });
    expect(token.status()).toBe(201);
    const codingModel = `${tag}-coding`;
    const registration = await post('agents/runners/register', {
      registrationToken: (await token.json()).data.token,
      name: 'Browser fixture runtime',
      hostname: 'local-fixture',
      os: 'linux',
      arch: 'x64',
      version: '0.0.1',
      protocolVersion: 18,
      features: ['input'],
      tools: [
        {
          kind: 'claude',
          authenticated: true,
          modelsDetectionStatus: 'detected',
          models: [{ id: codingModel }],
        },
      ],
      slots: 1,
    });
    expect(registration.status()).toBe(200);
    runnerId = (await registration.json()).data.runnerId as string;
    const codingResponse = await post('agents/runnerAgents', {
      tool: 'claude',
      model: codingModel,
    });
    expect(codingResponse.status()).toBe(201);
    const coding = (await codingResponse.json()).data as {
      id: string;
      name: string;
    };
    codingId = coding.id;
    await disable(codingId, 'Kept coding description');

    await page.goto(app + '/settings/agents');
    const drawer = page.getByTestId('add-agent');
    const submit = drawer.getByTestId('add-agent-submit');
    const openDrawer = async (kind: 'chat' | 'coding') => {
      await page.getByTestId('agents-available-open').click();
      if (kind === 'coding')
        await drawer.getByTestId('agents-add-coding').click();
      await drawer.getByTestId('add-agent-search').fill(tag);
    };

    // A Chat model with a disabled agent can be checked; one with an enabled agent stays locked.
    await openDrawer('chat');
    const source = drawer.getByTestId(`add-agent-source-${service}`);
    const pausedRow = source.getByTestId(
      `add-agent-disabled-${pausedAgent!.id}`,
    );
    await expect(pausedRow).toContainText(
      `Existing agent: ${pausedAgent!.name} (disabled)`,
    );
    await expect(pausedRow.getByRole('checkbox')).not.toBeChecked();
    const lockedBox = source
      .getByTestId(`add-agent-added-${keptAgent!.id}`)
      .getByRole('checkbox');
    await expect(lockedBox).toBeChecked();
    await expect(lockedBox).toBeDisabled();
    await expect(
      source.getByTestId(`add-agent-source-${service}-header`),
    ).not.toContainText('All added');
    await screenshot('add-agent-chat-disabled.png');
    await pausedRow.getByRole('checkbox').check();
    await source
      .getByTestId(`add-agent-model-${fresh}`)
      .getByRole('checkbox')
      .check();
    await expect(pausedRow).toContainText(
      `Will enable ${pausedAgent!.name}, keeping its settings`,
    );
    await expect(submit).toHaveText('Add 1, enable 1');
    await expect(
      drawer.getByText('2 selected: 1 new, enable 1 disabled', { exact: true }),
    ).toBeVisible();
    await screenshot('add-agent-chat-mixed.png');
    await submit.click();
    await expect(
      page.getByText('Added 1 and enabled 1 agents.', { exact: true }),
    ).toBeVisible();
    await expect(drawer).toBeHidden();
    // Enabled as it was, not created again.
    expect(await readAgent(pausedAgent!.id)).toMatchObject({
      name: pausedAgent!.name,
      description: 'Kept chat description',
      status: 'enabled',
    });
    // Both are now locked as enabled agents; nothing in the search is left to check.
    await openDrawer('chat');
    await expect(source.getByTestId(`add-agent-model-${fresh}`)).toHaveCount(0);
    await expect(
      source.getByRole('checkbox', { name: fresh, exact: true }),
    ).toBeDisabled();
    await expect(
      source
        .getByTestId(`add-agent-added-${pausedAgent!.id}`)
        .getByRole('checkbox'),
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // A disabled Coding Agent alone: the drawer only enables it, on a desktop and on a phone.
    const codingRow = drawer.getByTestId(`add-agent-disabled-${codingId}`);
    await openDrawer('coding');
    await codingRow.getByRole('checkbox').check();
    await expect(submit).toHaveText('Enable 1');
    await screenshot('add-agent-coding-enable.png');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await openDrawer('coding');
    await codingRow.getByRole('checkbox').check();
    await expect(codingRow).toContainText(
      `Will enable ${coding.name}, keeping its settings`,
    );
    await expect(submit).toHaveText('Enable 1');
    await expect(submit).toBeInViewport();
    await screenshot('add-agent-coding-enable-phone.png');
    await submit.click();
    await expect(
      page.getByText('Enabled 1 agent.', { exact: true }),
    ).toBeVisible();
    expect(await readAgent(codingId)).toMatchObject({
      name: coding.name,
      description: 'Kept coding description',
      status: 'enabled',
    });
  } finally {
    if (service) {
      const list = await page.request.get(app + '/api/agents', { headers });
      if (list.ok())
        for (const item of (await list.json()).data as {
          id: string;
          chat?: { modelService: string } | null;
        }[])
          if (item.chat?.modelService === service)
            await page.request.delete(app + `/api/agents/${item.id}`, {
              headers,
            });
      await page.request.delete(app + `/api/agents/services/${service}`, {
        headers,
      });
    }
    if (codingId) {
      const url = app + `/api/agents/${codingId}`;
      const agent = await page.request.get(url, { headers });
      if (agent.ok())
        await page.request.patch(url, {
          headers,
          data: {
            enabled: false,
            expectedRevision: (await agent.json()).data.revision,
          },
        });
    }
    if (runnerId) {
      const url = app + `/api/agents/runners/${runnerId}`;
      await page.request.post(url + '/revoke', { headers });
      await page.request.delete(url, { headers });
    }
    await fixture.close();
  }
});

test('adds a chat model by its id from Add agent, and only for who manages model services', async ({
  page,
  browser,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const headers = { origin: new URL(app).origin };
  const mutationHeaders = () => ({
    ...headers,
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  });
  const suffix = randomUUID().slice(0, 8);
  const tag = `v14-${suffix}`;
  const title = `Local model ${suffix}`;
  const role = `agent-manager-${suffix}`;
  const fixture = await createOnlineAgentModelFixture();
  let service: string | undefined;
  let memberId: string | undefined;
  let roleCreated = false;
  const member = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 1440, height: 1000 },
  });
  const screenshot = async (name: string, target = page) => {
    const directory = process.env.E2E_SCREENSHOT_DIR;
    if (!directory) return;
    await mkdir(directory, { recursive: true });
    await target.screenshot({
      path: path.join(directory, name),
      animations: 'disabled',
    });
  };
  const serviceModels = async () => {
    const response = await page.request.get(app + '/api/agents/services', {
      headers,
    });
    expect(response.status()).toBe(200);
    const found = (
      (await response.json()).data as {
        name: string;
        models: { value: string }[];
      }[]
    ).find((item) => item.name === service);
    return found!.models.map((model) => model.value);
  };
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const post = (route: string, data: unknown) =>
      page.request.post(app + '/api/' + route, {
        headers: mutationHeaders(),
        data,
      });
    // One listed model already has an enabled agent.
    const listed = `${tag}-listed`;
    const serviceResponse = await post('agents/services', {
      title,
      provider: 'openai-compatible',
      baseUrl: fixture.url,
      apiKey: 'isolated-local-fixture-only',
      enabled: true,
      models: [{ value: listed, kind: 'chat' }],
    });
    expect(serviceResponse.status()).toBe(201);
    service = (await serviceResponse.json()).data.name as string;
    const chatResponse = await post('agents/chatAgents', {
      modelService: service,
      agents: [{ model: listed }],
    });
    expect(chatResponse.status()).toBe(201);
    const listedAgent = (await chatResponse.json()).data[0] as {
      name: string;
    };

    await page.goto(app + '/settings/agents');
    const drawer = page.getByTestId('add-agent');
    const submit = drawer.getByTestId('add-agent-submit');
    const hint = drawer.getByTestId('add-agent-hint');
    const source = drawer.getByTestId(`add-agent-source-${service}`);
    const header = drawer.getByTestId(`add-agent-source-${service}-header`);
    const input = drawer.getByTestId(`add-agent-by-id-input-${service}`);
    const note = drawer.getByTestId(`add-agent-by-id-note-${service}`);
    const openSource = async () => {
      await page.getByTestId('agents-available-open').click();
      // The models the provider lists arrive later and may open the service by default: wait for them first.
      await expect(
        source.getByTestId('add-agent-model-fixture-chat'),
      ).toBeAttached();
      // Clicked until open: once clicked, it no longer follows a default that moves as models arrive, so it is
      // clicked at least once even when that default has it open already.
      await header.click();
      await expect(async () => {
        if ((await header.getAttribute('aria-expanded')) !== 'true')
          await header.click();
        await expect(header).toHaveAttribute('aria-expanded', 'true', {
          timeout: 1000,
        });
      }).toPass();
    };

    // Below the service's models: an empty id, an id with an enabled agent, then a new one.
    await openSource();
    await source.getByTestId(`add-agent-by-id-${service}`).click();
    await expect(input).toBeFocused();
    await drawer
      .getByTestId(`add-agent-by-id-form-${service}`)
      .getByRole('button', { name: 'Add', exact: true })
      .click();
    await expect(note).toHaveText('Enter a model ID.');
    await input.fill(listed);
    await input.press('Enter');
    await expect(note).toHaveText(
      `${title} already has this model, added as ${listedAgent.name}.`,
    );
    await screenshot('add-agent-by-id-duplicate.png');
    const typed = `${tag}-Preview`;
    await input.fill(typed);
    await input.press('Enter');
    const typedRow = source.getByTestId(`add-agent-model-${typed}`);
    await expect(typedRow.getByRole('checkbox')).toBeChecked();
    await expect(typedRow).toContainText('Added by ID');
    await expect(typedRow).toContainText(
      `Joins the models of ${title} with an agent when you add`,
    );
    await expect(hint).toHaveText('1 selected (1 by ID)');
    await expect(submit).toHaveText('Add 1');
    await screenshot('add-agent-by-id.png');

    // A search that matches nothing adds the query to this service; removed, it changes nothing.
    const dropped = `${tag}-dropped`;
    await drawer.getByTestId('add-agent-search').fill(dropped);
    const noMatch = drawer.getByTestId('add-agent-no-match');
    await expect(noMatch).toContainText(
      `No model matches “${dropped}”. Add it by model ID:`,
    );
    await screenshot('add-agent-by-id-no-match.png');
    await noMatch.getByTestId(`add-agent-no-match-${service}`).click();
    await expect(drawer.getByTestId('add-agent-search')).toHaveValue('');
    const droppedRow = source.getByTestId(`add-agent-model-${dropped}`);
    await expect(droppedRow.getByRole('checkbox')).toBeChecked();
    await expect(submit).toHaveText('Add 2');
    await droppedRow.getByTestId(`add-agent-remove-${dropped}`).click();
    await expect(droppedRow).toHaveCount(0);
    await expect(submit).toHaveText('Add 1');
    await submit.click();
    await expect(
      page.getByText('Added 1 agent.', { exact: true }),
    ).toBeVisible();
    await expect(drawer).toBeHidden();
    expect(await serviceModels()).toEqual([listed, typed]);
    await expect(
      page.getByText(`${title} · ${typed}`, { exact: true }),
    ).toBeVisible();

    // On a phone the same entry fits, and its added model is locked afterwards.
    await page.setViewportSize({ width: 390, height: 844 });
    await openSource();
    await expect(
      source
        .getByTestId(/^add-agent-added-/)
        .filter({ hasText: typed })
        .getByRole('checkbox'),
    ).toBeDisabled();
    await source.getByTestId(`add-agent-by-id-${service}`).click();
    const phone = `${tag}-phone`;
    await input.fill(phone);
    await input.press('Enter');
    const phoneRow = source.getByTestId(`add-agent-model-${phone}`);
    await expect(phoneRow.getByRole('checkbox')).toBeChecked();
    await expect(submit).toBeInViewport();
    await phoneRow.evaluate((row) => row.scrollIntoView({ block: 'center' }));
    await screenshot('add-agent-by-id-phone.png');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    // Closed without adding: the service is unchanged.
    expect(await serviceModels()).toEqual([listed, typed]);
    await page.setViewportSize({ width: 1440, height: 1000 });

    // Who manages agents but not model services can neither add by id in the drawer nor change the service directly.
    const createdRole = await post('authorization/permissionSets', {
      key: role,
      title: 'Agent manager',
      grants: [
        {
          resource: { type: 'settings', id: 'agents.agents' },
          actions: [{ action: 'read' }, { action: 'manage' }],
        },
      ],
    });
    expect(createdRole.status(), await createdRole.text()).toBe(201);
    roleCreated = true;
    const registered = await member.request.post(
      app + '/api/auth/sign-up/email',
      {
        headers,
        data: {
          email: `${role}@example.test`,
          name: 'Agent manager',
          password: 'Synthetic-agent-manager-fixture',
        },
      },
    );
    expect(registered.status()).toBe(200);
    memberId = (await registered.json()).user.id as string;
    expect(
      (
        await post(`authorization/permissionSets/${role}/assignments`, {
          id: randomUUID(),
          subject: { type: 'user', id: memberId },
        })
      ).status(),
    ).toBe(201);
    const memberPage = await member.newPage();
    await memberPage.goto(app + '/settings/agents');
    await memberPage.getByTestId('agents-available-open').click();
    const memberDrawer = memberPage.getByTestId('add-agent');
    await expect(
      memberDrawer.getByTestId(`add-agent-source-${service}`),
    ).toBeVisible();
    await expect(
      memberDrawer.getByTestId(`add-agent-by-id-${service}`),
    ).toHaveCount(0);
    await expect(memberDrawer.getByTestId('add-agent-add-source')).toHaveCount(
      0,
    );
    const missing = `${tag}-missing`;
    await memberDrawer.getByTestId('add-agent-search').fill(missing);
    await expect(memberDrawer.getByTestId('add-agent-no-match')).toHaveText(
      `No model matches “${missing}”. To use a model the list lacks, ask an administrator to add it under Model services.`,
    );
    await screenshot('add-agent-by-id-member.png', memberPage);
    const refused = await member.request.patch(
      app + `/api/agents/services/${service}`,
      {
        headers: mutationHeaders(),
        data: { models: [{ value: missing, kind: 'chat' }] },
      },
    );
    expect(refused.status()).toBe(403);
    const unlisted = await member.request.post(app + '/api/agents/chatAgents', {
      headers: mutationHeaders(),
      data: { modelService: service, agents: [{ model: missing }] },
    });
    expect(unlisted.status()).toBe(400);
    expect((await unlisted.json()).error.metadata).toMatchObject({
      reason: 'MODEL_UNAVAILABLE',
    });
  } finally {
    await member.close();
    if (roleCreated)
      await page.request.delete(
        app + `/api/authorization/permissionSets/${role}`,
        { headers: mutationHeaders() },
      );
    if (memberId)
      await page.request.delete(app + `/api/users/${memberId}?confirm=true`, {
        headers: mutationHeaders(),
      });
    if (service) {
      const list = await page.request.get(app + '/api/agents', { headers });
      if (list.ok())
        for (const item of (await list.json()).data as {
          id: string;
          chat?: { modelService: string } | null;
        }[])
          if (item.chat?.modelService === service)
            await page.request.delete(app + `/api/agents/${item.id}`, {
              headers,
            });
      await page.request.delete(app + `/api/agents/services/${service}`, {
        headers,
      });
    }
    await fixture.close();
  }
});

test('keeps the models two drawers add to one service, and connects a provider without a model list by a model id', async ({
  page,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const headers = { origin: new URL(app).origin };
  const mutationHeaders = () => ({
    ...headers,
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  });
  const tag = `r6-${randomUUID().slice(0, 8)}`;
  const fixture = await createOnlineAgentModelFixture();
  const unlisted = await createOnlineAgentModelFixture({
    noModelList: true,
    apiKey: 'isolated-right-key',
  });
  const services: string[] = [];
  const phone = await page.context().newPage();
  const screenshot = async (name: string, target = page) => {
    const directory = process.env.E2E_SCREENSHOT_DIR;
    if (!directory) return;
    await mkdir(directory, { recursive: true });
    await target.screenshot({
      path: path.join(directory, name),
      animations: 'disabled',
    });
  };
  const listServices = async () => {
    const response = await page.request.get(app + '/api/agents/services', {
      headers,
    });
    expect(response.status()).toBe(200);
    return (await response.json()).data as {
      name: string;
      baseUrl: string | null;
      models: { value: string }[];
    }[];
  };
  const modelsOf = async (name: string) =>
    (await listServices())
      .find((item) => item.name === name)!
      .models.map((model) => model.value);
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const created = await page.request.post(app + '/api/agents/services', {
      headers: mutationHeaders(),
      data: {
        title: `Shared ${tag}`,
        provider: 'openai-compatible',
        baseUrl: fixture.url,
        apiKey: 'isolated-local-fixture-only',
        enabled: true,
        models: [],
      },
    });
    expect(created.status()).toBe(201);
    const service = (await created.json()).data.name as string;
    services.push(service);

    // Two drawers open on the same service, one on a desktop and one on a phone, each add their own model by id.
    await phone.setViewportSize({ width: 390, height: 844 });
    const prepare = async (target: typeof page, id: string) => {
      await target.goto(app + '/settings/agents');
      await target.getByTestId('agents-available-open').click();
      const drawer = target.getByTestId('add-agent');
      const header = drawer.getByTestId(`add-agent-source-${service}-header`);
      await expect(
        drawer
          .getByTestId(`add-agent-source-${service}`)
          .getByTestId('add-agent-model-fixture-chat'),
      ).toBeAttached();
      // Clicked until open: once clicked, it no longer follows a default that moves as models arrive, so it is
      // clicked at least once even when that default has it open already.
      await header.click();
      await expect(async () => {
        if ((await header.getAttribute('aria-expanded')) !== 'true')
          await header.click();
        await expect(header).toHaveAttribute('aria-expanded', 'true', {
          timeout: 1000,
        });
      }).toPass();
      await drawer.getByTestId(`add-agent-by-id-${service}`).click();
      const input = drawer.getByTestId(`add-agent-by-id-input-${service}`);
      await input.fill(id);
      await input.press('Enter');
      await expect(
        drawer.getByTestId(`add-agent-model-${id}`).getByRole('checkbox'),
      ).toBeChecked();
      return drawer;
    };
    const first = `${tag}-A`;
    const second = `${tag}-B`;
    const desktopDrawer = await prepare(page, first);
    const phoneDrawer = await prepare(phone, second);
    await desktopDrawer.getByTestId('add-agent-submit').click();
    await expect(desktopDrawer).toBeHidden();
    expect(await modelsOf(service)).toEqual([first]);
    await phoneDrawer.getByTestId('add-agent-submit').click();
    await expect(phoneDrawer).toBeHidden();
    expect(await modelsOf(service)).toEqual([first, second]);
    await phone.close();

    // A provider whose chat endpoint works but which has no model list: a wrong key saves nothing.
    const before = new Set((await listServices()).map((item) => item.name));
    await page.reload();
    await page.getByTestId('agents-available-open').click();
    const drawer = page.getByTestId('add-agent');
    const addSource = drawer.getByTestId('add-agent-add-source-header');
    await expect(addSource).toBeVisible();
    // Clicked until open: once clicked, it no longer follows a default that moves as models arrive, so it is
    // clicked at least once even when that default has it open already.
    await addSource.click();
    await expect(async () => {
      if ((await addSource.getAttribute('aria-expanded')) !== 'true')
        await addSource.click();
      await expect(addSource).toHaveAttribute('aria-expanded', 'true', {
        timeout: 1000,
      });
    }).toPass();
    const form = drawer.getByTestId('add-agent-service-form');
    await form.getByTestId('add-agent-provider-openai-compatible').click();
    await form.getByLabel(/^Base URL/).fill(unlisted.url);
    const key = form.getByTestId('add-agent-service-key');
    const connect = form.getByTestId('add-agent-service-connect');
    const modelId = form.getByTestId('add-agent-service-model-id');
    const connectById = form.getByTestId('add-agent-service-connect-by-id');
    await key.fill('isolated-wrong-key');
    await connect.click();
    await expect(form.getByTestId('add-agent-service-error')).toBeVisible();
    await modelId.fill(`${tag}-private`);
    await connectById.click();
    await expect(
      form.getByTestId('add-agent-service-by-id-error'),
    ).toContainText('Nothing was saved.');
    expect((await listServices()).length).toBe(before.size);
    await screenshot('add-agent-unlisted-wrong-key.png');

    // The right key: listing still fails, the model answers, and the service is saved with that id checked.
    await key.fill('isolated-right-key');
    await connect.click();
    await expect(form.getByTestId('add-agent-service-error')).toBeVisible();
    await modelId.fill(`${tag}-private`);
    await connectById.click();
    const row = drawer.getByTestId(`add-agent-model-${tag}-private`);
    await expect(row.getByRole('checkbox')).toBeChecked();
    await expect(row).toContainText('Added by ID');
    const added = (await listServices()).find((item) => !before.has(item.name));
    expect(added).toBeDefined();
    services.push(added!.name);
    expect(added!.models).toEqual([]);
    await screenshot('add-agent-unlisted-connected.png');
    // The connection toast still sits over the footer: add from the keyboard.
    await drawer.getByTestId('add-agent-submit').focus();
    await page.keyboard.press('Enter');
    await expect(drawer).toBeHidden();
    expect(await modelsOf(added!.name)).toEqual([`${tag}-private`]);
  } finally {
    if (!phone.isClosed()) await phone.close();
    const list = await page.request.get(app + '/api/agents', { headers });
    if (list.ok())
      for (const item of (await list.json()).data as {
        id: string;
        chat?: { modelService: string } | null;
      }[])
        if (item.chat && services.includes(item.chat.modelService))
          await page.request.delete(app + `/api/agents/${item.id}`, {
            headers,
          });
    for (const name of services)
      await page.request.delete(app + `/api/agents/services/${name}`, {
        headers,
      });
    await fixture.close();
    await unlisted.close();
  }
});

test('keeps disabled agents that cannot run now out of reach in Add agent, but open to view', async ({
  page,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const headers = { origin: new URL(app).origin };
  const mutationHeaders = () => ({
    ...headers,
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  });
  const tag = `off-${randomUUID().slice(0, 8)}`;
  const fixture = await createOnlineAgentModelFixture();
  let service: string | undefined;
  let chatId: string | undefined;
  const runnerIds: string[] = [];
  const screenshot = async (name: string) => {
    const directory = process.env.E2E_SCREENSHOT_DIR;
    if (!directory) return;
    await mkdir(directory, { recursive: true });
    await page.screenshot({
      path: path.join(directory, name),
      animations: 'disabled',
    });
  };
  const disable = async (id: string) => {
    const url = app + `/api/agents/${id}`;
    const current = (await (await page.request.get(url, { headers })).json())
      .data as { revision: number };
    const response = await page.request.patch(url, {
      headers: mutationHeaders(),
      data: { enabled: false, expectedRevision: current.revision },
    });
    expect(response.status(), await response.text()).toBe(200);
  };
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const post = (route: string, data: unknown) =>
      page.request.post(app + '/api/' + route, {
        headers: mutationHeaders(),
        data,
      });
    // Two runtimes offer different models of the same tool; the one offering the agent's model goes away.
    const register = async (model: string) => {
      const token = await post('agents/runners/registrationTokens', {
        trust: 'team',
      });
      expect(token.status()).toBe(201);
      const registration = await post('agents/runners/register', {
        registrationToken: (await token.json()).data.token,
        name: `Runtime ${model}`,
        hostname: model,
        os: 'linux',
        arch: 'x64',
        version: '0.0.1',
        protocolVersion: 18,
        features: ['input'],
        tools: [
          {
            kind: 'claude',
            authenticated: true,
            modelsDetectionStatus: 'detected',
            models: [{ id: model }],
          },
        ],
        slots: 1,
      });
      expect(registration.status()).toBe(200);
      const id = (await registration.json()).data.runnerId as string;
      runnerIds.push(id);
      return id;
    };
    const offlineRunner = await register(`${tag}-gone`);
    await register(`${tag}-online`);
    const codingResponse = await post('agents/runnerAgents', {
      tool: 'claude',
      model: `${tag}-gone`,
    });
    expect(codingResponse.status()).toBe(201);
    const coding = (await codingResponse.json()).data as {
      id: string;
      name: string;
    };
    await disable(coding.id);

    // A model service with a disabled agent, then turned off itself.
    const serviceResponse = await post('agents/services', {
      title: `Turned off ${tag}`,
      provider: 'openai-compatible',
      baseUrl: fixture.url,
      apiKey: 'isolated-local-fixture-only',
      enabled: true,
      models: [{ value: `${tag}-chat`, kind: 'chat' }],
    });
    expect(serviceResponse.status()).toBe(201);
    service = (await serviceResponse.json()).data.name as string;
    const chatResponse = await post('agents/chatAgents', {
      modelService: service,
      agents: [{ model: `${tag}-chat` }],
    });
    expect(chatResponse.status()).toBe(201);
    const [chat] = (await chatResponse.json()).data as {
      id: string;
      name: string;
    }[];
    chatId = chat!.id;
    await disable(chatId);
    const off = await page.request.patch(
      app + `/api/agents/services/${service}`,
      { headers: mutationHeaders(), data: { enabled: false } },
    );
    expect(off.status(), await off.text()).toBe(200);

    await page.goto(app + '/settings/agents');
    const drawer = page.getByTestId('add-agent');
    await page.getByTestId('agents-available-open').click();
    await drawer.getByTestId('agents-add-coding').click();
    await drawer.getByTestId('add-agent-search').fill(tag);
    // Checked while its runtime is there, then the only runtime offering it is revoked before Enable 1: adding reads
    // the tool again, leaves the agent disabled and says why.
    const offlineRow = drawer.getByTestId(`add-agent-disabled-${coding.id}`);
    const submit = drawer.getByTestId('add-agent-submit');
    await offlineRow.getByRole('checkbox').check();
    await expect(submit).toHaveText('Enable 1');
    await screenshot('add-agent-coding-withdrawn-before-submit.png');
    expect(
      (
        await page.request.post(
          app + `/api/agents/runners/${offlineRunner}/revoke`,
          { headers: mutationHeaders() },
        )
      ).ok(),
    ).toBe(true);
    await submit.click();
    await expect(
      page
        .getByText(/No runtime offers it any more, so it was left as it was\./)
        .first(),
    ).toBeVisible();
    const after = await page.request.get(app + `/api/agents/${coding.id}`, {
      headers,
    });
    expect((await after.json()).data).toMatchObject({ status: 'disabled' });
    await expect(drawer).toBeVisible();
    await expect(submit).toBeDisabled();
    await screenshot('add-agent-coding-withdrawn-after-submit.png');
    // The tool is ready through the other runtime, yet the agent's own model is offered by none: not checkable.
    await expect(offlineRow).toContainText('Unavailable now');
    await expect(offlineRow.getByRole('checkbox')).toBeDisabled();
    await expect(
      drawer.getByTestId(`add-agent-model-${tag}-online`).getByRole('checkbox'),
    ).toBeEnabled();
    await screenshot('add-agent-coding-offline-model.png');

    // In a model service that is turned off, the disabled agent still opens to be looked at.
    await drawer.getByTestId('agents-add-chat').click();
    await drawer.getByTestId('add-agent-search').fill(tag);
    const chatRow = drawer.getByTestId(`add-agent-disabled-${chatId}`);
    await expect(chatRow.getByRole('checkbox')).toBeDisabled();
    await screenshot('add-agent-chat-unusable-source.png');
    await chatRow.getByRole('button', { name: chat!.name }).click();
    await expect(page.getByTestId('agent-dialog')).toContainText(chat!.name);
  } finally {
    if (chatId)
      await page.request.delete(app + `/api/agents/${chatId}`, { headers });
    if (service)
      await page.request.delete(app + `/api/agents/services/${service}`, {
        headers,
      });
    for (const id of runnerIds) {
      const url = app + `/api/agents/runners/${id}`;
      await page.request.post(url + '/revoke', { headers });
      await page.request.delete(url, { headers });
    }
    await fixture.close();
  }
});

test('streams through the installed chat, persists across reload and stops independently', async ({
  page,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const fixture = await createOnlineAgentModelFixture();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let serviceName: string | undefined;
  let chatAgentIds: string[] = [];
  const headers = { origin: new URL(app).origin };
  const screenshot = async (name: string) => {
    if (!process.env.E2E_SCREENSHOT_DIR) return;
    await mkdir(process.env.E2E_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({
      path: path.join(process.env.E2E_SCREENSHOT_DIR, name),
      fullPage: true,
    });
  };
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const service = await page.request.post(app + '/api/agents/services', {
      headers,
      data: {
        title: 'Browser smoke local model',
        provider: 'openai-compatible',
        baseUrl: fixture.url,
        apiKey: 'isolated-local-fixture-only',
        enabled: true,
        models: [{ value: 'fixture-chat', kind: 'chat' }],
      },
    });
    expect(service.status()).toBe(201);
    serviceName = (await service.json()).data.name;
    // The chat panel answers only through Chat Agents: add one the way people do, by checking its model under
    // Add agent. A search opens the service among whatever others the application has.
    await page.goto(app + '/settings/agents');
    await page.getByTestId('agents-available-open').click();
    const drawer = page.getByTestId('add-agent');
    await drawer.getByTestId('add-agent-search').fill('fixture-chat');
    await drawer
      .getByTestId('add-agent-model-fixture-chat')
      .getByRole('checkbox')
      .check();
    await expect(drawer.getByTestId('add-agent-submit')).toHaveText('Add 1');
    await drawer.getByTestId('add-agent-submit').click();
    await expect(drawer).toBeHidden();
    const listed = await page.request.get(app + '/api/agents', { headers });
    chatAgentIds = (
      (await listed.json()).data as {
        id: string;
        chat?: { modelService: string };
      }[]
    )
      .filter((agent) => agent.chat?.modelService === serviceName)
      .map((agent) => agent.id);
    expect(chatAgentIds).toHaveLength(1);
    await expect(page.getByTestId(`agent-${chatAgentIds[0]}`)).toContainText(
      'Browser smoke local model · fixture-chat',
    );
    // What an agent is good at is edited in its settings only: the list has no column for it.
    await expect(
      page.getByRole('columnheader', { name: 'Good at' }),
    ).toHaveCount(0);
    await screenshot('online-agent-added.png');
    // Added, the model stays in its service, checked and locked, naming its agent.
    await page.getByTestId('agents-available-open').click();
    await drawer.getByTestId('add-agent-search').fill('fixture-chat');
    const added = drawer.getByTestId(`add-agent-added-${chatAgentIds[0]}`);
    await expect(added).toContainText(
      'Added as Browser smoke local model · fixture-chat',
    );
    await expect(added.getByRole('checkbox')).toBeChecked();
    await expect(added.getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await page.goto(app + '/');
    await page.getByTestId('chat-header-button').click();
    const panel = page.getByTestId('chat-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByTestId('chat-send')).toBeDisabled();
    await panel
      .locator('textarea')
      .fill('Verify the generated application chat.');
    await expect(panel.getByTestId('chat-send')).toBeEnabled();
    const created = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().endsWith('/api/agents/conversations'),
    );
    const sent = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().endsWith('/messages'),
    );
    await panel.getByTestId('chat-send').click();
    const conversationId: string = (await (await created).json()).data.id;
    expect((await sent).headers()['x-vercel-ai-ui-message-stream']).toBe('v1');
    const endpoint = app + '/api/agents/conversations/' + conversationId;
    const detail = async () =>
      (await (await page.request.get(endpoint)).json()).data;
    const history = async () =>
      (await (await page.request.get(endpoint + '/messages?after=0')).json())
        .data as { id: string; role: string; parts: unknown[] }[];
    await expect.poll(() => fixture.streams.length).toBe(1);
    await expect(
      panel.getByText('Hello from the local model fixture.', { exact: true }),
    ).toBeVisible();
    await expect(panel.getByTestId('chat-stop')).toBeEnabled();
    await expect(panel.locator('[data-streaming]')).toHaveCount(1);
    await screenshot('phase-e-generated-examples-stream.png');
    fixture.append(0, ' Saved without a workspace link.');
    fixture.complete(0);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    const saved = await history();
    expect(saved.map((message) => message.role)).toEqual(['user', 'assistant']);
    const assistant = saved[1]!;
    expect(assistant.parts).toContainEqual({
      type: 'text',
      text: 'Hello from the local model fixture. Saved without a workspace link.',
      state: 'done',
    });
    await page.goto(app + '/?chat=' + encodeURIComponent(conversationId));
    await expect(panel).toBeVisible();
    await expect(
      panel.getByText(
        'Hello from the local model fixture. Saved without a workspace link.',
        { exact: true },
      ),
    ).toHaveCount(1);
    expect(fixture.streams).toHaveLength(1);
    expect((await history()).map((message) => message.id)).toEqual(
      saved.map((message) => message.id),
    );
    await screenshot('phase-e-generated-examples-history.png');
    await panel.locator('textarea').fill('Continue until I press Stop.');
    await panel.getByTestId('chat-send').click();
    await expect.poll(() => fixture.streams.length).toBe(2);
    await expect(panel.getByTestId('chat-stop')).toBeEnabled();
    await expect(
      panel.getByText('Hello from the local model fixture.', { exact: true }),
    ).toBeVisible();
    expect(JSON.stringify(fixture.requests.at(-1)!.messages)).toContain(
      'Saved without a workspace link.',
    );
    const stopped = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().endsWith('/' + conversationId + '/stop'),
    );
    await panel.getByTestId('chat-stop').click();
    expect((await stopped).status()).toBe(200);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    expect((await detail()).execution?.outcome).toBe('cancelled');
    expect((await history()).map((message) => message.role)).toEqual([
      'user',
      'assistant',
      'user',
      'assistant',
    ]);
    expect(fixture.streams).toHaveLength(2);
    await expect(panel.locator('[data-streaming]')).toHaveCount(0);
    await expect(panel.getByTestId('chat-stop')).toHaveCount(0);
    await screenshot('phase-e-generated-examples-stopped.png');
    await page.goto(app + '/?chat=' + encodeURIComponent(conversationId));
    await expect(panel).toBeVisible();
    await expect(panel.locator('[data-streaming]')).toHaveCount(0);
    expect(fixture.streams).toHaveLength(2);
    await panel
      .locator('textarea')
      .fill('Continue after the saved partial reply.');
    await panel.getByTestId('chat-send').click();
    await expect.poll(() => fixture.streams.length).toBe(3);
    await expect(panel.locator('[data-streaming]')).toHaveCount(1);
    fixture.complete(2);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    await expect(panel.locator('[data-streaming]')).toHaveCount(0);
    expect(fixture.streams).toHaveLength(3);
    expect(errors).toEqual([]);
  } finally {
    for (const id of chatAgentIds)
      await page.request.delete(app + '/api/agents/' + id, { headers });
    if (serviceName)
      await page.request.delete(app + '/api/agents/services/' + serviceName, {
        headers,
      });
    await fixture.close();
  }
});

for (const viewport of [
  { name: 'desktop docked', width: 1440, height: 1000, mode: 'docked' },
  { name: 'mobile', width: 375, height: 812, mode: 'mobile' },
]) {
  test(`keeps empty thinking and completed markdown contained in the shared chat (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const app = applicationUrl!.replace(/\/$/, '');
    const fixture = await createOnlineAgentModelFixture({ initialText: '' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const headers = { origin: new URL(app).origin };
    let serviceName: string | undefined;
    let chatAgentIds: string[] = [];
    const screenshot = async (phase: string) => {
      if (!process.env.E2E_SCREENSHOT_DIR) return;
      await mkdir(process.env.E2E_SCREENSHOT_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.E2E_SCREENSHOT_DIR,
          `shared-chat-${viewport.width}-${phase}.png`,
        ),
        fullPage: true,
      });
    };
    try {
      await page.goto(app + '/login');
      await page
        .getByLabel('Username or email')
        .fill(process.env.E2E_USERNAME!);
      await page
        .getByLabel('Password', { exact: true })
        .fill(process.env.E2E_PASSWORD!);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await page.waitForURL((url) => !url.pathname.endsWith('/login'));
      const service = await page.request.post(app + '/api/agents/services', {
        headers,
        data: {
          title: `Shared chat containment ${viewport.width}`,
          provider: 'openai-compatible',
          baseUrl: fixture.url,
          apiKey: 'isolated-local-fixture-only',
          enabled: true,
          models: [{ value: 'fixture-chat', kind: 'chat' }],
        },
      });
      expect(service.status()).toBe(201);
      serviceName = (await service.json()).data.name;
      // The chat panel answers only through Chat Agents: add one for each chat model.
      const chatAgents = await page.request.post(
        app + '/api/agents/chatAgents',
        {
          headers,
          data: {
            modelService: serviceName,
            agents: [{ model: 'fixture-chat' }],
          },
        },
      );
      expect(chatAgents.status()).toBe(201);
      chatAgentIds = (await chatAgents.json()).data.map(
        (agent: { id: string }) => agent.id,
      );
      await page.reload();
      await page.getByTestId('chat-header-button').click();
      const panel = page.getByTestId('chat-panel');
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute('data-mode', viewport.mode);
      await panel.locator('textarea').fill('Show a readable markdown reply.');
      const created = page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          response.url().endsWith('/api/agents/conversations'),
      );
      await panel.getByTestId('chat-send').click();
      const conversationId: string = (await (await created).json()).data.id;
      const endpoint =
        app + '/api/agents/conversations/' + encodeURIComponent(conversationId);
      const detail = async () => {
        const response = await page.request.get(endpoint);
        expect(response.status()).toBe(200);
        return (await response.json()).data;
      };
      const history = async () => {
        const response = await page.request.get(endpoint + '/messages?after=0');
        expect(response.status()).toBe(200);
        return (await response.json()).data as {
          id: string;
          role: string;
          parts: unknown[];
        }[];
      };
      const assistant = panel.locator('[data-chat-message=assistant]');
      await expect.poll(() => fixture.streams.length).toBe(1);
      await expect(
        panel.locator('[data-chat-feedback=thinking]'),
      ).toBeVisible();
      await expect(assistant).toHaveCount(0);
      await screenshot('thinking');

      const inlineId = 'inline_' + '0123456789abcdef'.repeat(30);
      const codeLine = `const identifier = "${'unbroken_'.repeat(100)}";`;
      const columns = Array.from(
        { length: 8 },
        (_, index) => `Column ${index}`,
      );
      const markdown = [
        'Completed is application text',
        '',
        `Plain identifier: ${inlineId}`,
        '',
        `Inline identifier: \`${inlineId}\``,
        '',
        `| ${columns.join(' | ')} |`,
        `| ${columns.map(() => '---').join(' | ')} |`,
        `| ${columns.map((_, index) => `${index}_${inlineId}`).join(' | ')} |`,
        '',
        '```javascript',
        codeLine,
        '```',
        '',
        'End of the readable reply.',
      ].join('\n');
      fixture.append(0, markdown);
      await expect(
        assistant.getByText('End of the readable reply.', { exact: true }),
      ).toBeVisible();
      fixture.complete(0);
      await expect
        .poll(async () => (await detail()).execution?.status)
        .toBe('idle');
      await expect(panel.locator('[data-streaming]')).toHaveCount(0);

      const assertCompletedReply = async () => {
        await expect(assistant).toHaveCount(1);
        await expect(
          assistant.getByText('Completed is application text', { exact: true }),
        ).toBeVisible();
        await expect(assistant.locator('p code')).toHaveText(inlineId);
        await expect(assistant.locator('pre code')).toHaveText(codeLine);
        await expect(assistant.locator('tbody td')).toHaveCount(columns.length);
        await expect(assistant.locator('tbody td').last()).toHaveText(
          `7_${inlineId}`,
        );
        // Semantic selectors also cover translated feedback without relying on its copy.
        await expect(
          panel.locator('[data-chat-feedback=completed]'),
        ).toHaveCount(0);
        await expect(panel.getByText('Completed', { exact: true })).toHaveCount(
          0,
        );
        const saved = await history();
        const reply = saved.find((message) => message.role === 'assistant');
        expect(reply?.parts).toContainEqual({
          type: 'text',
          text: markdown,
          state: 'done',
        });
        // Success remains in the durable protocol; only its presentation is suppressed.
        expect(reply?.parts).toContainEqual({
          type: 'data-notice',
          id: 'execution-status',
          data: { type: 'completed', title: 'Completed' },
        });
        const transcript = panel.getByTestId('chat-message-scroll');
        // Read layout and scrolling in one DOM task while restored messages may still be replaced.
        const readGeometry = () =>
          transcript.evaluate((element) => {
            // This test also typechecks in the Node-only project.
            type LayoutElement = {
              querySelector(selector: string): LayoutElement | null;
              getClientRects(): ArrayLike<unknown>;
              getBoundingClientRect(): { x: number; width: number };
              readonly parentElement: LayoutElement | null;
              readonly isConnected: boolean;
              readonly scrollWidth: number;
              readonly clientWidth: number;
              scrollLeft: number;
            };
            const root = element as unknown as LayoutElement;
            const reply = root.querySelector('[data-chat-message=assistant]');
            const code = reply?.querySelector('pre') ?? null;
            const table = reply?.querySelector('table')?.parentElement ?? null;
            const boundsOf = (node: LayoutElement | null) => {
              if (!node || node.getClientRects().length === 0) return null;
              const { x, width } = node.getBoundingClientRect();
              return { x, width };
            };
            const scrollOf = (node: LayoutElement | null) => {
              if (!node) return 0;
              node.scrollLeft = node.scrollWidth;
              const left = node.scrollLeft;
              node.scrollLeft = 0;
              return left;
            };
            const contents = [
              reply,
              reply?.querySelector(':scope > div > div') ?? null,
              code,
              table,
            ].map(boundsOf);
            return {
              ready:
                root.isConnected &&
                root.clientWidth > 0 &&
                (code?.clientWidth ?? 0) > 0 &&
                contents.every((box) => box !== null),
              dimensions: {
                scroll: root.scrollWidth,
                client: root.clientWidth,
              },
              bounds: boundsOf(root),
              contents,
              codeDimensions: {
                scroll: code?.scrollWidth ?? 0,
                client: code?.clientWidth ?? 0,
              },
              codeScrollLeft: scrollOf(code),
              tableScrollLeft: scrollOf(table),
            };
          });
        let geometry: Awaited<ReturnType<typeof readGeometry>> | undefined;
        await expect
          .poll(async () => {
            geometry = await readGeometry();
            return geometry.ready;
          })
          .toBe(true);
        const snapshot = geometry!;
        expect(snapshot.dimensions.client).toBeGreaterThan(0);
        expect(snapshot.dimensions.scroll).toBeLessThanOrEqual(
          snapshot.dimensions.client + 1,
        );
        const bounds = snapshot.bounds;
        expect(bounds).not.toBeNull();
        // Check the bubble and nested scroll containers, not only a clipped transcript.
        for (const box of snapshot.contents) {
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThan(0);
          expect(box!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
          expect(box!.x + box!.width).toBeLessThanOrEqual(
            bounds!.x + bounds!.width + 1,
          );
        }
        expect(snapshot.codeDimensions.scroll).toBeGreaterThan(
          snapshot.codeDimensions.client,
        );
        expect(snapshot.codeScrollLeft).toBeGreaterThan(0);
        expect(snapshot.tableScrollLeft).toBeGreaterThan(0);
        return saved.map((message) => message.id);
      };
      const savedIds = await assertCompletedReply();
      await screenshot('completed');
      // Examples resets the panel on reload; its public link restores saved history.
      await page.goto(app + '/?chat=' + encodeURIComponent(conversationId));
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute('data-mode', viewport.mode);
      expect(await assertCompletedReply()).toEqual(savedIds);
      await screenshot('history');
      expect(fixture.streams).toHaveLength(1);
      expect(errors).toEqual([]);
    } finally {
      try {
        for (const id of chatAgentIds)
          await page.request.delete(app + '/api/agents/' + id, { headers });
        if (serviceName)
          await page.request.delete(
            app + '/api/agents/services/' + encodeURIComponent(serviceName),
            { headers },
          );
      } finally {
        await fixture.close();
      }
    }
  });
}

test('keeps partial approvals pending and renders advisory uncertainty', async ({
  page,
}) => {
  test.skip(
    !process.env.PM481_BROWSER_FIXTURE,
    'Use the isolated online-agent-browser-server fixture.',
  );
  const app = applicationUrl!.replace(/\/$/, '');
  const fixture = await createOnlineAgentModelFixture({ initialText: '' });
  const headers = { origin: new URL(app).origin };
  let serviceName: string | undefined;
  let chatAgentIds: string[] = [];
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const configured = await page.request.post(app + '/api/agents/services', {
      headers,
      data: {
        title: 'Installed approval fixture',
        provider: 'openai-compatible',
        baseUrl: fixture.url,
        apiKey: 'isolated-local-fixture-only',
        enabled: true,
        models: [{ value: 'fixture-chat', kind: 'chat' }],
      },
    });
    expect(configured.status()).toBe(201);
    serviceName = (await configured.json()).data.name;
    // The chat panel answers only through Chat Agents: add one for each chat model.
    const chatAgents = await page.request.post(app + '/api/agents/chatAgents', {
      headers,
      data: { modelService: serviceName, agents: [{ model: 'fixture-chat' }] },
    });
    expect(chatAgents.status()).toBe(201);
    chatAgentIds = (await chatAgents.json()).data.map(
      (agent: { id: string }) => agent.id,
    );
    const created = await page.request.post(app + '/api/agents/conversations', {
      headers,
      data: {
        agentId: 'online',
        config: { scope: ['fixture-approval'] },
        selectedModel: { modelService: serviceName, model: 'fixture-chat' },
      },
    });
    expect(created.status()).toBe(201);
    const id = (await created.json()).data.id;
    const endpoint = app + '/api/agents/conversations/' + id;
    const detail = async () =>
      (await (await page.request.get(endpoint)).json()).data;
    await page.goto(app + '/?chat=' + encodeURIComponent(id));
    const panel = page.getByTestId('chat-panel');
    await expect(panel).toBeVisible();
    await panel
      .locator('textarea')
      .fill('Request two separately approved actions.');
    await panel.getByTestId('chat-send').click();
    await expect.poll(() => fixture.streams.length).toBe(1);
    fixture.tools(0, [
      { id: 'first', value: 'normal' },
      { id: 'second', value: 'uncertain' },
    ]);
    await expect(
      panel.getByRole('button', { name: 'Approve', exact: true }),
    ).toHaveCount(2);
    await panel
      .getByRole('button', { name: 'Approve', exact: true })
      .first()
      .click();
    await expect(
      panel.getByRole('button', { name: 'Approve', exact: true }),
    ).toHaveCount(1);
    expect(fixture.streams).toHaveLength(1);
    expect((await detail()).execution.waitingApproval).toBe(true);
    // Examples resets the panel on reload; restore it through the public conversation link.
    await page.goto(app + '/?chat=' + encodeURIComponent(id));
    await expect(
      panel.getByRole('button', { name: 'Approve', exact: true }),
    ).toHaveCount(1);
    expect(fixture.streams).toHaveLength(1);
    if (process.env.E2E_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(
          process.env.E2E_SCREENSHOT_DIR,
          'integration-approval.png',
        ),
        fullPage: true,
      });
    await panel.getByRole('button', { name: 'Approve', exact: true }).click();
    await expect.poll(() => fixture.streams.length).toBe(2);
    // SDK continuation sees the actual exception; the next saved turn uses the canonical unknown fact below.
    expect(JSON.stringify(fixture.requests.at(-1)?.messages)).toContain(
      'Fixture outcome unknown',
    );
    fixture.append(1, 'The approved actions have been reconciled.');
    fixture.complete(1);
    await expect
      .poll(async () => (await detail()).execution.status)
      .toBe('idle');
    await panel.locator('textarea').fill('Continue after the advisory.');
    await expect(panel.getByTestId('chat-send')).toBeEnabled();
    await expect(panel.locator('[data-streaming]')).toHaveCount(0);
    if (process.env.E2E_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(
          process.env.E2E_SCREENSHOT_DIR,
          'integration-advisory.png',
        ),
        fullPage: true,
      });
    await panel.getByTestId('chat-send').click();
    await expect.poll(() => fixture.streams.length).toBe(3);
    expect(JSON.stringify(fixture.requests.at(-1)?.messages)).toContain(
      'Tool result unknown',
    );
    expect(JSON.stringify(fixture.requests.at(-1)?.messages)).toContain(
      'Action completed',
    );
    fixture.append(2, 'Continued without repeating completed actions.');
    fixture.complete(2);
    await expect
      .poll(async () => (await detail()).execution.status)
      .toBe('idle');
  } finally {
    for (const id of chatAgentIds)
      await page.request.delete(app + '/api/agents/' + id, { headers });
    if (serviceName)
      await page.request.delete(
        app + '/api/agents/services/' + encodeURIComponent(serviceName),
        { headers },
      );
    await fixture.close();
  }
});

for (const width of [1440, 375]) {
  test(`displays reasoning with stable manual choice, history and Stop at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    const app = applicationUrl!.replace(/\/$/, '');
    const fixture = await createOnlineAgentModelFixture({ scene: 'reasoning' });
    const headers = { origin: new URL(app).origin };
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    let serviceName: string | undefined;
    let chatAgentIds: string[] = [];
    const shot = async (phase: string) => {
      if (!process.env.E2E_SCREENSHOT_DIR) return;
      await mkdir(process.env.E2E_SCREENSHOT_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.E2E_SCREENSHOT_DIR,
          `reasoning-${width}-${phase}.png`,
        ),
        fullPage: true,
      });
    };
    try {
      await page.goto(app + '/login');
      await page
        .getByLabel('Username or email')
        .fill(process.env.E2E_USERNAME!);
      await page
        .getByLabel('Password', { exact: true })
        .fill(process.env.E2E_PASSWORD!);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await page.waitForURL((url) => !url.pathname.endsWith('/login'));
      const service = await page.request.post(app + '/api/agents/services', {
        headers,
        data: {
          title: `Reasoning fixture ${width}`,
          provider: 'openai-compatible',
          baseUrl: fixture.url,
          apiKey: 'isolated-local-fixture-only',
          enabled: true,
          models: [{ value: 'fixture-chat', kind: 'chat' }],
        },
      });
      expect(service.status()).toBe(201);
      serviceName = (await service.json()).data.name;
      // The chat panel answers only through Chat Agents: add one for each chat model.
      const chatAgents = await page.request.post(
        app + '/api/agents/chatAgents',
        {
          headers,
          data: {
            modelService: serviceName,
            agents: [{ model: 'fixture-chat' }],
          },
        },
      );
      expect(chatAgents.status()).toBe(201);
      chatAgentIds = (await chatAgents.json()).data.map(
        (agent: { id: string }) => agent.id,
      );
      await page.reload();
      await page.getByTestId('chat-header-button').click();
      const panel = page.getByTestId('chat-panel');
      await panel.locator('textarea').fill('Reason, then answer.');
      const created = page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          response.url().endsWith('/api/agents/conversations'),
      );
      await panel.getByTestId('chat-send').click();
      const conversationId: string = (await (await created).json()).data.id;
      const endpoint = app + '/api/agents/conversations/' + conversationId;
      const detail = async () =>
        (await (await page.request.get(endpoint)).json()).data;
      const history = async () =>
        (await (await page.request.get(endpoint + '/messages?after=0')).json())
          .data as { id: string; role: string; parts: unknown[] }[];
      await expect.poll(() => fixture.streams.length).toBe(1);
      await expect(panel.locator('[data-chat-part=reasoning]')).toHaveCount(0);
      fixture.reasoning(0, 'Model reasoning begins.');
      const reasoning = panel.locator('[data-chat-part=reasoning]');
      const toggle = reasoning.getByRole('button');
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(reasoning).toHaveAttribute(
        'data-reasoning-streaming',
        'true',
      );
      await expect(panel.locator('[data-chat-feedback=thinking]')).toHaveCount(
        0,
      );
      await expect(panel.locator('[data-streaming]')).toHaveCount(0);
      const longLine = 'reasoning_code_'.repeat(100);
      fixture.reasoning(0, '\n\n```text\n' + longLine + '\n```');
      await expect(reasoning.locator('pre code')).toHaveText(longLine);
      const transcript = panel.getByTestId('chat-message-scroll');
      const geometry = await transcript.evaluate((node) => {
        // The Node test config deliberately has no DOM library; describe only the sampled browser properties.
        const element = node as unknown as {
          scrollWidth: number;
          clientWidth: number;
          querySelector(selector: string): {
            scrollWidth: number;
            clientWidth: number;
            scrollLeft: number;
          } | null;
        };
        const code = element.querySelector('[data-chat-part=reasoning] pre');
        if (!code) throw new Error('Missing reasoning code block.');
        code.scrollLeft = code.scrollWidth;
        return {
          width: element.clientWidth,
          scroll: element.scrollWidth,
          codeScroll: code.scrollLeft,
        };
      });
      expect(geometry.scroll).toBeLessThanOrEqual(geometry.width + 1);
      expect(geometry.codeScroll).toBeGreaterThan(0);
      await shot('streaming-light');
      fixture.append(0, 'Final answer.');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(panel.getByTestId('chat-stop')).toBeEnabled();
      fixture.complete(0);
      await expect
        .poll(async () => (await detail()).execution?.status)
        .toBe('idle');
      const saved = await history();
      expect(JSON.stringify(saved)).toContain('Model reasoning begins.');
      expect(JSON.stringify(saved)).not.toContain('providerMetadata');
      await page.goto(app + '/?chat=' + conversationId);
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(reasoning).not.toHaveAttribute(
        'data-reasoning-streaming',
        'true',
      );
      expect((await history()).map((message) => message.id)).toEqual(
        saved.map((message) => message.id),
      );
      await toggle.focus();
      await page.keyboard.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Space');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await panel.locator('textarea').fill('Keep my manual choice.');
      await panel.getByTestId('chat-send').click();
      await expect.poll(() => fixture.streams.length).toBe(2);
      fixture.reasoning(1, 'Second reasoning');
      const second = panel.locator('[data-chat-part=reasoning]').nth(1);
      const secondToggle = second.getByRole('button');
      await expect(secondToggle).toHaveAttribute('aria-expanded', 'true');
      await secondToggle.click();
      fixture.reasoning(1, ' delta');
      await expect(secondToggle).toHaveAttribute('aria-expanded', 'false');
      await secondToggle.click();
      fixture.append(1, 'Second answer');
      await expect(secondToggle).toHaveAttribute('aria-expanded', 'true');
      fixture.complete(1);
      await expect
        .poll(async () => (await detail()).execution?.status)
        .toBe('idle');
      await expect(secondToggle).toHaveAttribute('aria-expanded', 'true');
      await panel.locator('textarea').fill('Stop during reasoning.');
      await panel.getByTestId('chat-send').click();
      await expect.poll(() => fixture.streams.length).toBe(3);
      fixture.reasoning(2, 'Partial reasoning saved on Stop');
      await expect(
        panel.getByText('Partial reasoning saved on Stop'),
      ).toBeVisible();
      await panel.getByTestId('chat-stop').click();
      await expect
        .poll(async () => (await detail()).execution?.outcome)
        .toBe('cancelled');
      await expect(
        panel.locator('[data-reasoning-streaming=true]'),
      ).toHaveCount(0);
      await page.goto(app + '/?chat=' + conversationId);
      const partial = panel.locator('[data-chat-part=reasoning]').nth(2);
      await expect(partial.getByRole('button')).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      await partial.getByRole('button').click();
      await expect(
        partial.getByText('Partial reasoning saved on Stop'),
      ).toBeVisible();
      expect(fixture.streams).toHaveLength(3);
      // Exercise the real application language control, not a mocked translation provider.
      await panel.getByRole('button', { name: 'Close', exact: true }).click();
      await page.getByRole('button', { name: 'Open account menu' }).click();
      await page.getByRole('menuitem', { name: /Language/ }).hover();
      await page
        .getByRole('menuitemradio', { name: '中文', exact: true })
        .click();
      await page.getByTestId('chat-header-button').click();
      await expect(panel.getByRole('button', { name: '推理过程' })).toHaveCount(
        3,
      );
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await expect(page.locator('html')).toHaveClass(/dark/);
      await shot('history-dark-zh');
      expect(errors).toEqual([]);
    } finally {
      for (const id of chatAgentIds)
        await page.request.delete(app + '/api/agents/' + id, { headers });
      if (serviceName)
        await page.request.delete(app + '/api/agents/services/' + serviceName, {
          headers,
        });
      await fixture.close();
    }
  });
}

test('resend replaces history atomically through installed edit and refresh controls', async ({
  page,
  context,
  browser,
}) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const fixture = await createOnlineAgentModelFixture({ initialText: '' });
  const headers = { origin: new URL(app).origin };
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let serviceName: string | undefined;
  let chatAgentIds: string[] = [];
  const observer = await context.newPage();
  let mobile: Awaited<ReturnType<typeof browser.newContext>> | undefined;
  let resendPosts = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/resend'))
      resendPosts++;
  });
  const shot = async (name: string) => {
    await page.mouse.move(20, 70);
    await expect(page.getByRole('tooltip')).toBeHidden();
    if (await page.getByRole('dialog').count())
      await expect(page.getByRole('dialog')).toHaveCSS('opacity', '1');
    if (!process.env.E2E_SCREENSHOT_DIR) return;
    await mkdir(process.env.E2E_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({
      path: path.join(process.env.E2E_SCREENSHOT_DIR, name),
      fullPage: true,
    });
  };
  try {
    await page.goto(app + '/login');
    await page.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await page
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    const service = await page.request.post(app + '/api/agents/services', {
      headers,
      data: {
        title: 'Resend acceptance local model',
        provider: 'openai-compatible',
        baseUrl: fixture.url,
        apiKey: 'disposable-fixture-only',
        enabled: true,
        models: [{ value: 'fixture-chat', kind: 'chat' }],
      },
    });
    expect(service.status()).toBe(201);
    serviceName = (await service.json()).data.name;
    // The chat panel answers only through Chat Agents: add one for each chat model.
    const chatAgents = await page.request.post(app + '/api/agents/chatAgents', {
      headers,
      data: { modelService: serviceName, agents: [{ model: 'fixture-chat' }] },
    });
    expect(chatAgents.status()).toBe(201);
    chatAgentIds = (await chatAgents.json()).data.map(
      (agent: { id: string }) => agent.id,
    );
    await page.reload();
    await page.getByTestId('chat-header-button').click();
    const panel = page.getByTestId('chat-panel');
    await panel
      .getByRole('textbox', { name: 'Message to the agent' })
      .fill('Original first input');
    const created = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().endsWith('/api/agents/conversations'),
    );
    await expect(panel.getByTestId('chat-send')).toBeEnabled();
    await panel.getByTestId('chat-send').click();
    const id = (await (await created).json()).data.id as string;
    const endpoint = app + '/api/agents/conversations/' + id;
    const detail = async () =>
      (await (await page.request.get(endpoint)).json()).data;
    const history = async () =>
      (await (await page.request.get(endpoint + '/messages?after=0')).json())
        .data as {
        id: string;
        role: string;
        metadata: {
          seq: number;
          revision: number;
          createdAt: string;
          sourceUserMessageId?: string;
        };
      }[];
    await expect.poll(() => fixture.streams.length).toBe(1);
    fixture.append(0, 'First answer to delete.');
    await expect(
      panel.getByText('First answer to delete.', { exact: true }),
    ).toBeVisible();
    fixture.complete(0);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    await panel
      .getByRole('textbox', { name: 'Message to the agent' })
      .fill('Later user input to delete');
    await expect(panel.getByTestId('chat-send')).toBeEnabled();
    await panel.getByTestId('chat-send').click();
    await expect.poll(() => fixture.streams.length).toBe(2);
    fixture.append(1, 'Later answer to delete.');
    await expect(
      panel.getByText('Later answer to delete.', { exact: true }),
    ).toBeVisible();
    fixture.complete(1);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    const before = await history();
    expect(before).toHaveLength(4);
    const target = before[0]!;
    const entry = app + '/?chat=' + encodeURIComponent(id);
    await observer.goto(entry);
    const otherPanel = observer.getByTestId('chat-panel');
    await expect(
      otherPanel.getByText('Later user input to delete', { exact: true }),
    ).toBeVisible();
    const bottom = panel.getByRole('textbox', { name: 'Message to the agent' });
    await bottom.fill('Keep my unsent composer draft');
    const row = panel.locator('[data-message-id="' + target.id + '"]');
    await row.hover();
    await row.getByRole('button', { name: 'Edit', exact: true }).click();
    const editor = row.getByRole('textbox', { name: 'Edit', exact: true });
    await expect(editor).toHaveClass(/\bbg-background\b/);
    await expect(
      row.locator('[data-chat-message-editor]').locator('..'),
    ).not.toHaveClass(/bg-primary/);
    await expect(row).not.toContainText(
      'Original attachments and context will be kept.',
    );
    await expect(row.locator('[data-chat-message-actions]')).toHaveCount(0);
    await editor.fill('');
    await editor.pressSequentially('Revised first input');
    await editor.press('Enter');
    await editor.pressSequentially('Second line');
    expect(resendPosts).toBe(0);
    await expect(bottom).toHaveValue('Keep my unsent composer draft');
    await shot('resend-edit-desktop-en.png');
    await row.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(editor).toHaveCount(0);
    expect((await history()).map((message) => message.id)).toEqual(
      before.map((message) => message.id),
    );
    await expect(bottom).toHaveValue('Keep my unsent composer draft');
    await row.getByRole('button', { name: 'Edit', exact: true }).click();
    await editor.fill('Revised first input\nSecond line');
    await row.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(() => fixture.streams.length).toBe(3);
    await expect(editor).toHaveCount(0);
    await expect(
      panel.getByText('Later user input to delete', { exact: true }),
    ).toHaveCount(0);
    await expect(
      otherPanel.getByText('Later user input to delete', { exact: true }),
    ).toHaveCount(0);
    await expect(
      otherPanel.getByText('First answer to delete.', { exact: true }),
    ).toHaveCount(0);
    await expect(bottom).toHaveValue('Keep my unsent composer draft');
    expect(resendPosts).toBe(1);
    expect(JSON.stringify(fixture.requests[2]!.messages)).toContain(
      'Revised first input',
    );
    expect(JSON.stringify(fixture.requests[2]!.messages)).not.toContain(
      'Later user input',
    );
    fixture.append(2, 'Replacement answer.');
    await expect(
      panel.getByText('Replacement answer.', { exact: true }),
    ).toBeVisible();
    fixture.complete(2);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    const edited = await history();
    expect(edited).toHaveLength(2);
    expect(edited[0]).toMatchObject({
      id: target.id,
      metadata: {
        seq: target.metadata.seq,
        createdAt: target.metadata.createdAt,
        revision: target.metadata.revision + 1,
      },
    });
    expect(edited[1]!.metadata.seq).toBeGreaterThan(before[3]!.metadata.seq);
    expect(edited[1]!.metadata.sourceUserMessageId).toBe(target.id);
    expect(edited[1]!.id).not.toBe(before[1]!.id);
    const assistant = panel.locator(
      '[data-message-id="' + edited[1]!.id + '"]',
    );
    await assistant.hover();
    const refresh = assistant.getByRole('button', {
      name: 'Regenerate',
      exact: true,
    });
    await expect(refresh).toBeEnabled();
    await refresh.click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(() => fixture.streams.length).toBe(4);
    fixture.append(3, 'Refreshed replacement answer.');
    await expect(
      panel.getByText('Refreshed replacement answer.', { exact: true }),
    ).toBeVisible();
    fixture.complete(3);
    await expect
      .poll(async () => (await detail()).execution?.status)
      .toBe('idle');
    expect(resendPosts).toBe(2);
    const final = await history();
    expect(final).toHaveLength(2);
    expect(final[0]!.metadata.revision).toBe(target.metadata.revision + 2);
    expect(final[1]!.id).not.toBe(edited[1]!.id);
    await expect(bottom).toHaveValue('Keep my unsent composer draft');
    await page.goto(entry);
    await expect(
      panel.getByText('Refreshed replacement answer.', { exact: true }),
    ).toBeVisible();
    await expect(
      panel.getByText('First answer to delete.', { exact: true }),
    ).toHaveCount(0);
    await expect(
      panel.getByText('Later user input to delete', { exact: true }),
    ).toHaveCount(0);
    expect(fixture.streams).toHaveLength(4);
    await panel.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'Open account menu' }).click();
    await page.getByRole('menuitem', { name: /Language/ }).hover();
    await page
      .getByRole('menuitemradio', { name: '中文', exact: true })
      .click();
    await page.getByTestId('chat-header-button').click();
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await expect(page.locator('html')).toHaveClass(/dark/);
    const chineseRow = panel.locator('[data-message-id="' + target.id + '"]');
    await chineseRow.hover();
    await chineseRow.getByRole('button', { name: '编辑', exact: true }).click();
    await expect(
      chineseRow.getByRole('textbox', { name: '编辑', exact: true }),
    ).toHaveValue('Revised first input\nSecond line');
    await expect(chineseRow).not.toContainText('将保留原附件和上下文。');
    await expect(
      chineseRow.locator('[data-chat-message-editor]').locator('..'),
    ).not.toHaveClass(/bg-primary/);
    await shot('resend-edit-desktop-dark-zh.png');
    mobile = await browser.newContext({
      storageState: await context.storageState(),
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
      colorScheme: 'dark',
    });
    const touch = await mobile.newPage();
    await touch.goto(entry);
    const mobilePanel = touch.getByTestId('chat-panel');
    await expect(mobilePanel).toBeVisible();
    const mobileUser = mobilePanel.locator(
      '[data-message-id="' + target.id + '"]',
    );
    await mobileUser.getByRole('button', { name: /^(Edit|编辑)$/ }).tap();
    await expect(mobileUser.locator('textarea')).toBeVisible();
    expect(
      await touch.evaluate(
        'document.documentElement.scrollWidth <= innerWidth + 1',
      ),
    ).toBe(true);
    if (process.env.E2E_SCREENSHOT_DIR)
      await touch.screenshot({
        path: path.join(
          process.env.E2E_SCREENSHOT_DIR,
          'resend-edit-mobile-dark.png',
        ),
        fullPage: true,
      });
    expect(errors).toEqual([]);
  } finally {
    await mobile?.close();
    await observer.close();
    for (const id of chatAgentIds)
      await page.request.delete(app + '/api/agents/' + id, { headers });
    if (serviceName)
      await page.request.delete(app + '/api/agents/services/' + serviceName, {
        headers,
      });
    await fixture.close();
  }
});

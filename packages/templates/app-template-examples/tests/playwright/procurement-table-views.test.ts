import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// Runs against an application where `pnpm nocobase plugin register table-views` registered table settings; the
// procurement list without that registration is covered by procurement.test.ts.
const applicationUrl = process.env.APP_URL;
test.skip(
  !applicationUrl ||
    !process.env.E2E_USERNAME ||
    !process.env.E2E_PASSWORD ||
    process.env.E2E_TABLE_VIEWS !== '1',
  'Set an independent disposable APP_URL with table-views registered, E2E_TABLE_VIEWS=1 and synthetic E2E_USERNAME/E2E_PASSWORD.',
);
test.use({
  actionTimeout: 10_000,
  viewport: { width: 1440, height: 1000 },
  locale: 'en-US',
  launchOptions: process.env.E2E_BROWSER_PATH
    ? { executablePath: process.env.E2E_BROWSER_PATH }
    : {},
});

test('people arrange, filter and export the procurement list as their table settings grants allow', async ({
  browser,
}, testInfo) => {
  const app = applicationUrl!.replace(/\/$/, '');
  const origin = new URL(app).origin;
  const contexts: BrowserContext[] = [];
  const errors: string[] = [];
  const screenshots =
    process.env.E2E_EVIDENCE_DIR ?? testInfo.outputPath('screenshots');
  await mkdir(screenshots, { recursive: true });
  const snapshot = (page: Page, name: string) =>
    page.screenshot({ path: path.join(screenshots, name), fullPage: true });
  const key = () => ({
    origin,
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  });
  const caseId = randomUUID().slice(0, 8);
  try {
    const adminContext = await browser.newContext();
    contexts.push(adminContext);
    const admin = await adminContext.newPage();
    await admin.goto(app + '/login');
    await admin.getByLabel('Username or email').fill(process.env.E2E_USERNAME!);
    await admin
      .getByLabel('Password', { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await admin.getByRole('button', { name: 'Sign in', exact: true }).click();
    await admin.waitForURL((url) => !url.pathname.endsWith('/login'));
    const document = await (
      await adminContext.request.get(app + '/api/swagger')
    ).json();
    expect(document.paths['/api/tableViewSettings']).toBeTruthy();
    expect(document.paths['/api/procurementTable']).toBeTruthy();

    // Two roles hold the table settings operations registered under Business › Table settings.
    const grant = (...actions: string[]) => [
      {
        resource: { type: 'tableViews', id: 'tableViews' },
        actions: actions.map((action) => ({ action })),
      },
    ];
    const roles = {
      customize: `table-settings-${caseId}`,
      publish: `table-defaults-${caseId}`,
    };
    for (const [role, actions] of [
      [roles.customize, ['customize']],
      [roles.publish, ['customize', 'publish']],
    ] as const)
      expect(
        (
          await adminContext.request.post(
            app + '/api/authorization/permissionSets',
            {
              headers: key(),
              data: { key: role, title: role, grants: grant(...actions) },
            },
          )
        ).status(),
      ).toBe(201);
    await admin.goto(app + `/settings/roles/${roles.publish}/edit`);
    await admin.getByRole('tab', { name: 'Operations', exact: true }).click();
    await expect(
      admin.getByText('Use table settings', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      admin.getByText("Set everyone's table default", { exact: true }).first(),
    ).toBeVisible();
    await admin
      .getByText('Use table settings', { exact: true })
      .first()
      .scrollIntoViewIfNeeded();
    await admin.screenshot({
      path: path.join(screenshots, 'table-settings-role-permissions.png'),
    });

    const people: Record<
      string,
      { context: BrowserContext; page: Page; id: string }
    > = {};
    for (const [person, sets] of [
      ['applicant', ['procurement-applicant']],
      ['customizer', ['procurement-applicant', roles.customize]],
      ['publisher', ['procurement-applicant', roles.publish]],
    ] as const) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        locale: 'en-US',
        acceptDownloads: true,
      });
      contexts.push(context);
      const email = `${person}-${randomUUID()}@table-settings.example.test`;
      const password = 'Synthetic-table-settings-password';
      const registered = await context.request.post(
        app + '/api/auth/sign-up/email',
        {
          headers: { origin },
          data: { email, name: `Table ${person} ${caseId}`, password },
        },
      );
      expect(registered.status()).toBe(200);
      const user = (await registered.json()).user;
      for (const set of sets)
        expect(
          (
            await adminContext.request.post(
              app + `/api/authorization/permissionSets/${set}/assignments`,
              {
                headers: { origin },
                data: {
                  id: randomUUID(),
                  subject: { type: 'user', id: user.id },
                },
              },
            )
          ).ok(),
        ).toBe(true);
      expect(
        (
          await context.request.post(app + '/api/auth/sign-in/email', {
            headers: { origin },
            data: { email, password },
          })
        ).ok(),
      ).toBe(true);
      for (const title of ['Alpha paper', 'Beta pens', 'Alpha paint'])
        expect(
          (
            await context.request.post(app + '/api/procurement', {
              headers: key(),
              data: {
                title: `${title} ${caseId}`,
                supplierId: null,
                reviewerId: null,
                lines: [],
                totalMinor: 0,
              },
            })
          ).status(),
        ).toBe(200);
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      people[person] = { context, page, id: user.id };
    }
    const list = async (page: Page) => {
      await page.goto(app + '/procurement');
      await expect(
        page.getByRole('link', { name: `Beta pens ${caseId}`, exact: true }),
      ).toBeVisible();
    };
    const header = (page: Page, name: string) =>
      page.getByRole('columnheader', { name });

    // Without the customize permission the list exports but offers no settings, and the server refuses a change.
    const applicant = people.applicant!.page;
    await list(applicant);
    await expect(header(applicant, 'Total (USD)')).toBeVisible();
    await expect(
      applicant.getByRole('button', { name: /^Table settings/ }),
    ).toHaveCount(0);
    expect(
      (
        await people.applicant!.context.request.put(
          app + '/api/tableViewSettings',
          {
            headers: key(),
            data: {
              table: 'procurement.requests',
              config: {
                version: 1,
                columns: [],
                freezeFirst: false,
                sort: [],
                filters: [],
                density: 'standard',
                pageSize: 20,
              },
            },
          },
        )
      ).status(),
    ).toBe(403);

    // A person with the customize permission hides a column and sets a default filter; both survive a reload.
    const customizer = people.customizer!.page;
    await list(customizer);
    await customizer.getByRole('button', { name: 'Table settings' }).click();
    const drawer = customizer.getByRole('dialog', { name: 'Table settings' });
    await drawer
      .getByRole('checkbox', { name: 'Show Total (USD)', exact: true })
      .click();
    await expect(header(customizer, 'Total (USD)')).toHaveCount(0);
    await drawer.getByRole('tab', { name: 'Default filter' }).click();
    await drawer.getByRole('button', { name: 'Add condition' }).click();
    await drawer.getByRole('textbox', { name: 'Value' }).fill('Alpha');
    await expect(
      customizer.getByRole('link', { name: `Beta pens ${caseId}` }),
    ).toHaveCount(0);
    await expect(drawer.getByText('Saved', { exact: true })).toBeVisible();
    await snapshot(customizer, 'table-settings-drawer-desktop.png');
    await drawer.getByRole('button', { name: 'Done' }).click();
    await customizer.reload();
    await expect(
      customizer.getByRole('link', { name: `Alpha paint ${caseId}` }),
    ).toBeVisible();
    await expect(
      customizer.getByRole('link', { name: `Beta pens ${caseId}` }),
    ).toHaveCount(0);
    await expect(header(customizer, 'Total (USD)')).toHaveCount(0);
    await snapshot(customizer, 'table-settings-list-desktop.png');
    // What the server stored is the last change, as one record.
    const stored = await (
      await people.customizer!.context.request.get(
        app + '/api/tableViewSettings?table=procurement.requests',
      )
    ).json();
    expect(stored.data.personal.config).toMatchObject({
      filters: [{ field: 'title', op: 'contains', value: 'Alpha' }],
    });
    expect(
      stored.data.personal.config.columns.find(
        (column: { id: string }) => column.id === 'totalMinor',
      ),
    ).toMatchObject({ visible: false });

    // Export downloads the rows the table shows, with its visible columns.
    const [download] = await Promise.all([
      customizer.waitForEvent('download'),
      customizer.getByRole('button', { name: 'Export' }).click(),
    ]);
    const csv = await readFile(await download.path(), 'utf8');
    const lines = csv.replace(/^﻿/u, '').trim().split(/\r?\n/u);
    expect(lines[0]).toBe('Title,Status');
    expect(lines.slice(1).sort()).toEqual([
      `Alpha paint ${caseId},Draft`,
      `Alpha paper ${caseId},Draft`,
    ]);

    // On a phone the cards follow the same settings.
    await customizer.setViewportSize({ width: 390, height: 844 });
    await expect(
      customizer.getByRole('link', { name: `Beta pens ${caseId}` }),
    ).toHaveCount(0);
    await snapshot(customizer, 'table-settings-list-phone.png');
    await customizer.setViewportSize({ width: 1440, height: 1000 });

    // A person with the publish permission makes an arrangement everyone's default; people with their own keep theirs.
    const publisher = people.publisher!.page;
    await list(publisher);
    await publisher.getByRole('button', { name: 'Table settings' }).click();
    const publishDrawer = publisher.getByRole('dialog', {
      name: 'Table settings',
    });
    await publishDrawer
      .getByRole('checkbox', { name: 'Show Total (USD)', exact: true })
      .click();
    await publishDrawer
      .getByRole('button', { name: 'Set as default for everyone' })
      .click();
    await publisher
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Set as default' })
      .click();
    await publishDrawer.getByRole('button', { name: 'Done' }).click();
    await list(applicant);
    await expect(header(applicant, 'Total (USD)')).toHaveCount(0);
    await expect(header(applicant, 'Title')).toBeVisible();

    // Restoring brings the table's own default back for everyone and the person's own settings away.
    await publisher.getByRole('button', { name: /^Table settings/ }).click();
    await publishDrawer
      .getByRole('button', { name: 'Restore table default' })
      .click();
    await publisher
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Restore' })
      .click();
    await publishDrawer
      .getByRole('button', { name: 'Restore defaults' })
      .click();
    await publishDrawer.getByRole('button', { name: 'Done' }).click();
    await list(applicant);
    await expect(header(applicant, 'Total (USD)')).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    for (const context of contexts) await context.close();
  }
});

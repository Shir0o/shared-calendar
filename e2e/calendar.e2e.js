// The features the calendar cannot ship without: sign in, add an event, edit
// it, and see it in the month view.
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createUser, reset, setDoc, signInAs, titles } from './local-firebase.js';

const PROJECT = 'cisa-cal';
const API_KEY = 'local-check';
const MEMBER = { email: 'members@cisa-cal.web.app', password: randomUUID() };
const ADMIN = { email: 'alex.sample@example.com', password: randomUUID() };

test.beforeAll(async () => {
  await reset(PROJECT);
  await createUser(PROJECT, { ...MEMBER });
  await createUser(PROJECT, { ...ADMIN, verified: true });
  await setDoc(PROJECT, `admins/${ADMIN.email}`, { approved: true });
});

const monthEvent = (page, title) => page.locator('.month').getByText(title, { exact: true });

const saved = (title) => expect.poll(() => titles(PROJECT, 'events')).toContain(title);

async function openMonth(page) {
  const consent = page.getByRole('button', { name: 'No thanks' });
  await expect(page.getByRole('button', { name: 'Month' })).toBeVisible();
  if (await consent.isVisible()) await consent.click();
  await page.getByRole('button', { name: 'Month' }).click();
}

test('a member signs in and adds an event', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Team password').fill('wrong-password');
  await page.getByRole('button', { name: 'Enter calendar' }).click();
  await expect(page.getByText('Incorrect password.')).toBeVisible();

  await page.getByLabel('Team password').fill(MEMBER.password);
  await page.getByRole('button', { name: 'Enter calendar' }).click();
  await openMonth(page);

  await page.getByRole('button', { name: /New event/ }).click();
  await page.getByPlaceholder('Event title').fill('Sample meeting');
  await page.getByRole('button', { name: 'Create event' }).click();
  await expect(monthEvent(page, 'Sample meeting')).toBeVisible();

  // The month view shows an event before it is saved, so wait for the save.
  await saved('Sample meeting');
  await page.reload();
  await openMonth(page);
  await expect(monthEvent(page, 'Sample meeting')).toBeVisible();
});

test('an admin edits an event', async ({ page }) => {
  await signInAs(page, API_KEY, ADMIN);
  await page.goto('/');
  await openMonth(page);

  await page.getByRole('button', { name: /New event/ }).click();
  await page.getByPlaceholder('Event title').fill('Sample dinner');
  await page.getByRole('button', { name: 'Create event' }).click();
  await monthEvent(page, 'Sample dinner').click();
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByPlaceholder('Event title').fill('Sample lunch');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(monthEvent(page, 'Sample lunch')).toBeVisible();
  await saved('Sample lunch');
  await page.reload();
  await openMonth(page);
  await expect(monthEvent(page, 'Sample lunch')).toBeVisible();
  await expect(monthEvent(page, 'Sample dinner')).toHaveCount(0);
});

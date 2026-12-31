import { test, expect } from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

test('week navigation crosses the year boundary in both directions', async ({ page }) => {
  await page.goto(origin + '/?week=2024-01-01')
  await page.getByRole('link', { name: 'Previous week' }).click()
  await expect(page).toHaveURL(/[?&]week=2023-12-25(&|$)/)
  await page.getByRole('link', { name: 'Next week' }).click()
  await expect(page).toHaveURL(/[?&]week=2024-01-01(&|$)/)
})

test('backup dialog returns focus and week browsing submits a date', async ({page}) => {
  await page.goto(origin + '/?week=2024-01-01')
  const open = page.getByRole('button', {name: 'Data & backup'})
  const dialog = page.getByRole('dialog', {name: 'Data & backup'})
  await open.click()
  await expect(dialog.getByRole('button', {name: 'Close'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await open.click()
  await dialog.getByRole('button', {name: 'Close'}).click()
  await expect(open).toBeFocused()
  await page.getByText('Browse weeks', {exact: true}).click()
  await page.getByLabel('Choose a date in the week').fill('2024-01-08')
  await page.getByRole('button', {name: 'Show week'}).click()
  await expect(page).toHaveURL(/[?&]week=2024-01-08(&|$)/)
})

test('backup confirmations default to Cancel and discard pending actions', async ({page}) => {
  await page.goto(origin)
  await page.getByRole('button', {name: 'Data & backup'}).click()
  const prompt = page.getByRole('alertdialog')
  await page.locator('input[type=file]').setInputFiles({
    name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2,"weeks":[]}')
  })
  await expect(prompt.getByRole('button', {name: 'Cancel'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(prompt).toHaveCount(0)
  await page.getByRole('button', {name: 'Clear local data'}).click()
  await expect(prompt.getByRole('button', {name: 'Cancel'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(prompt).toHaveCount(0)
  await expect(page.getByRole('dialog', {name: 'Data & backup'})).toBeVisible()
})

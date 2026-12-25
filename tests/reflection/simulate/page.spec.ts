import { test, expect } from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

test('an empty library opens sample pins and leaves the board empty', async ({ page }) => {
  await page.goto(origin + '/reflection/simulate')
  await expect(page.getByText('Sample pins', { exact: true })).toBeVisible()
  const board = page.getByRole('region', { name: 'Visual sorting' })
  await expect(board.locator('[data-pin]')).toHaveCount(3)
  await board.locator('[data-pin]').first().click()
  await page.getByRole('link', { name: 'Back to Board' }).click()
  await expect(page.getByText('0 pins from Are.na')).toBeVisible()
})

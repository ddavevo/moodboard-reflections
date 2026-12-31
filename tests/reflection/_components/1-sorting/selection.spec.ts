import { test, expect } from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

test('clicking a selected pin again clears the selection in Grid', async ({ page }) => {
  await page.goto(origin + '/reflection/simulate')
  const board = page.getByRole('region', { name: 'Visual sorting' })
  await board.getByRole('button', { name: 'Grid', exact: true }).click()
  const pin = board.locator('[data-pin]').first()
  await pin.click()
  await expect(pin).toHaveAttribute('data-selected','true')
  await pin.click()
  await expect(board.locator('.pin[data-selected="true"]')).toHaveCount(0)
})

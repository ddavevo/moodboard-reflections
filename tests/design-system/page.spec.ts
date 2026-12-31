import { expect, test } from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

for (const width of [390, 1280]) {
  test('preview and reset theme at width ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(origin + '/design-system')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await expect(button('Primary')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await button('Open dialog').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(button('Open dialog')).toBeFocused()
    const primary = button('Primary')
    const original = await primary.evaluate(el => getComputedStyle(el).backgroundColor)
    await page.getByLabel('--color-primary', { exact: true }).fill('#123456')
    await expect(primary).toHaveCSS('background-color', 'rgb(18, 52, 86)')
    const tokens = page.getByRole('button', { name: /Theme tokens/ })
    await tokens.scrollIntoViewIfNeeded()
    await tokens.click()
    await expect(tokens).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('searchbox').fill('--color-primary')
    await expect(page.locator('dd').filter({ hasText: '#123456' })).toBeVisible()
    await button('Reset theme').click()
    await button('Components').click()
    await expect(primary).toHaveCSS('background-color', original)
  })
}

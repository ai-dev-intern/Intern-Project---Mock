import { expect, test } from '@playwright/test'

test('description generation remains editable and help is accessible', async ({ page }) => {
  await page.goto('/create')
  await page.getByLabel('Your idea').fill('We reduced review time with a smaller pull request checklist.')
  await page.getByRole('checkbox', { name: 'LinkedIn' }).check()
  await page.getByRole('button', { name: 'Generate Description' }).click()
  await expect(page.getByLabel('Main post')).toHaveValue(/reduced review time/)

  await page.getByRole('button', { name: 'Open help' }).click()
  await expect(page.getByRole('dialog', { name: 'ContentStudio help' })).toBeVisible()
  await page.getByLabel('Ask a question').fill('How do I cancel a scheduled post?')
  await page.getByRole('button', { name: 'Send question' }).click()
  await expect(page.getByText(/cancel pending posts from the Calendar or Publishing History/)).toBeVisible()
})

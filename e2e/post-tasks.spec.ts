import { expect, test } from '@playwright/test'

test('carries saved ideas into the to-do list and turns a post task into a draft', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const key = 'contentstudio.database.v1'
    if (!localStorage.getItem(key)) {
      localStorage.setItem(
        key,
        JSON.stringify({
          accounts: [],
          drafts: [],
          history: [],
          ideas: [{ id: 'old-idea', text: 'Share a release lesson', date: '2026-12-10' }],
        }),
      )
    }
  })
  await page.setViewportSize({ width: 390, height: 720 })
  await page.goto('/ideas?new=1')
  await expect(page).toHaveURL(/\/to-do\?new=1$/)
  const form = page.getByRole('dialog', { name: 'Add a post task' })
  await form.getByLabel('Post topic').fill('Write a launch recap')
  await form.getByLabel('Notes (optional)').fill('Include the rollout timeline.')
  await form.getByLabel('Due date (optional)').fill('2026-12-20')
  await form.getByRole('button', { name: 'Add task' }).click()
  await expect(page.getByRole('heading', { name: 'Share a release lesson' })).toBeVisible()

  const task = page.getByRole('listitem').filter({ hasText: 'Write a launch recap' })
  await expect(task.locator('time')).toHaveAttribute('datetime', '2026-12-20')
  await task.getByRole('checkbox').click()
  await expect(task).toHaveCount(0)
  await page.reload()
  await page.getByRole('button', { name: 'Completed', exact: true }).click()
  await expect(task.getByRole('checkbox')).toBeChecked()

  await task.getByRole('button', { name: 'Edit Write a launch recap' }).click()
  await page.getByLabel('Post topic').fill('Publish a launch recap')
  await page.getByRole('button', { name: 'Save changes' }).click()
  const updated = page.getByRole('listitem').filter({ hasText: 'Publish a launch recap' })
  await updated.getByRole('link', { name: 'Start draft' }).click()
  await expect(page.getByLabel('Your idea')).toHaveValue(
    'Publish a launch recap\n\nInclude the rollout timeline.',
  )
})

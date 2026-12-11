import { expect, test } from '@playwright/test'

test('creates an account, guides invalid logins, and remembers a successful session', async ({
  page,
}) => {
  const email = 'creator@example.com'
  const password = 'example-password'
  const session = {
    access_token: 'test-access',
    refresh_token: 'test-refresh',
    expires_in: 3600,
    user: { id: 'creator-id', email },
  }
  await page.route('**/mock-api', (route) => route.fulfill({ json: [] }))
  await page.route('**/auth/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname.endsWith('/signup')) {
      expect(url.searchParams.get('redirect_to')).toMatch(/\/auth\/callback$/)
      expect(request.postDataJSON()).toEqual({
        email,
        password,
        data: { username: 'creator', full_name: 'creator' },
      })
      return route.fulfill({ json: session.user })
    }
    if (url.pathname.endsWith('/resend')) {
      expect(request.postDataJSON()).toEqual({ email, type: 'signup' })
      return route.fulfill({ json: {} })
    }
    if (url.pathname.endsWith('/verify')) {
      const data = request.postDataJSON()
      expect(data).toMatchObject({ email, type: 'email' })
      if (data.token !== '012345') {
        return route.fulfill({ status: 403, json: { error_code: 'otp_expired' } })
      }
      return route.fulfill({ json: session })
    }
    if (url.pathname.endsWith('/logout')) return route.fulfill({ status: 204 })
    expect(url.searchParams.get('grant_type')).toBe('password')
    if (request.postDataJSON().password !== password) {
      return route.fulfill({ status: 400, json: { error_code: 'invalid_credentials' } })
    }
    return route.fulfill({ json: session })
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid email or password.')
  await page.getByRole('button', { name: 'Create a new account' }).click()

  await page.getByLabel('Username', { exact: true }).fill('creator')
  await expect(page.getByLabel('Email address')).toHaveValue(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible()
  await expect(page.getByLabel('Email address')).toHaveValue(email)
  const code = page.getByLabel('Verification code')
  await code.fill('111111')
  await page.getByRole('button', { name: 'Verify email' }).click()
  await expect(page.getByRole('alert')).toContainText('invalid or has expired')
  await code.clear()
  await page.getByRole('button', { name: 'Resend code' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'a new code is on its way' }),
  ).toBeVisible()
  await code.fill('012345')
  await page.getByRole('button', { name: 'Verify email' }).click()
  const rolePrompt = page.getByRole('heading', { name: 'How will you use ContentStudio?' })
  await expect(rolePrompt).toBeVisible()
  await expect(page.getByRole('button', { name: 'Business owner', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Developer', exact: true }).click()
  const dashboard = page.getByRole('heading', { name: 'Dashboard', exact: true })
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(dashboard).toBeVisible()
  await page.reload()
  await expect(dashboard).toBeVisible()
  const developerLinks = await navigation.getByRole('link').allTextContents()
  expect(developerLinks).toContain('Create Post')

  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Sign out?' })
    .getByRole('button', { name: 'Sign out' })
    .click()
  await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible()
  await expect(page.getByLabel('Email address')).toHaveValue(email)
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(rolePrompt).toBeVisible()
  await page.getByRole('button', { name: 'Business owner', exact: true }).click()
  await expect(dashboard).toBeVisible()
  expect(await navigation.getByRole('link').allTextContents()).toEqual(developerLinks)
  await expect(page.getByRole('region', { name: 'Social channels' })).toHaveCount(0)
  await navigation.getByRole('link', { name: 'Connected Platforms', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Connected Platforms' })).toBeVisible()
  const channels = page.getByRole('region', { name: 'Social channels' })
  for (const name of ['Facebook', 'Instagram', 'YouTube Shorts']) {
    await expect(channels.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(channels.getByRole('link', { name: name + ' setup guide' })).toBeVisible()
  }
  await expect(channels.getByText('Setup required')).toHaveCount(3)
  await expect(page.getByText(/reddit|wordpress|\bblog\b/i)).toHaveCount(0)
  await navigation.getByRole('link', { name: 'Create Post', exact: true }).click()
  await expect(page).toHaveURL(/\/create$/)
  await expect(page.getByRole('heading', { name: 'Create Post', exact: true })).toBeVisible()
})

test('shows the GitHub login in the dashboard, sidebar, and settings', async ({ page }) => {
  await page.route('**/mock-api', (route) => route.fulfill({ json: [] }))
  const user = {
    id: 'github-creator',
    app_metadata: { provider: 'github' },
    user_metadata: { full_name: 'Sample Full Name', user_name: 'github-creator', username: '' },
  }
  await page.route('**/auth/v1/user', (route) => {
    if (route.request().method() === 'PUT') {
      expect(route.request().postDataJSON()).toEqual({ data: { username: 'studio-creator' } })
      user.user_metadata.username = 'studio-creator'
    }
    return route.fulfill({ json: user })
  })

  await page.goto(
    '/auth/callback#access_token=test-github&refresh_token=test-refresh&expires_in=3600',
  )
  await page.getByRole('button', { name: 'Developer', exact: true }).click()
  const greeting = page.getByRole('heading', { name: 'Welcome back, github-creator.' })
  await expect(greeting).toBeVisible()
  await expect(page.getByRole('link', { name: /github-creator.*Workspace owner/i })).toBeVisible()
  await page.reload()
  await expect(greeting).toBeVisible()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  const username = page.getByLabel('Username')
  await expect(username).toHaveValue('github-creator')
  await username.fill('studio-creator')
  await page.getByRole('button', { name: 'Save username' }).click()
  await expect(page.getByText('Username updated.')).toBeVisible()
  await expect(page.getByRole('link', { name: /studio-creator.*Workspace owner/i })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Change password on GitHub' })).toBeVisible()
  await page.reload()
  await expect(username).toHaveValue('studio-creator')
})

test('shows email account settings and completes password recovery', async ({ page }) => {
  const email = 'creator@example.com'
  const user = {
    id: 'creator',
    email,
    email_confirmed_at: '2026-12-11T00:00:00Z',
    app_metadata: { provider: 'email' },
    user_metadata: { username: 'creator' },
  }
  await page.route('**/mock-api', (route) => route.fulfill({ json: [] }))
  await page.route('**/auth/v1/recover?*', async (route) => {
    expect(route.request().postDataJSON()).toEqual({ email })
    expect(new URL(route.request().url()).searchParams.get('redirect_to')).toMatch(
      /\/auth\/callback$/,
    )
    await route.fulfill({ json: {} })
  })
  await page.route('**/auth/v1/token?grant_type=password', async (route) => {
    const credentials = route.request().postDataJSON()
    expect(credentials.email).toBe(email)
    if (credentials.password !== 'new-contentstudio-password') {
      return route.fulfill({ status: 400, json: { error_code: 'invalid_credentials' } })
    }
    return route.fulfill({ json: { user } })
  })
  await page.route('**/auth/v1/user', async (route) => {
    if (route.request().method() === 'PUT') {
      expect(route.request().headers().authorization).toBe('Bearer recovery-token')
      const attributes = route.request().postDataJSON()
      if (attributes.current_password) {
        expect(attributes).toEqual({
          current_password: 'new-contentstudio-password',
          password: 'changed-contentstudio-password',
        })
      } else {
        expect(attributes).toEqual({ password: 'new-contentstudio-password' })
      }
    }
    await route.fulfill({ json: user })
  })
  await page.goto('/sign-in')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await page.getByLabel('Email address').fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toContainText('If an account exists')
  await page.goto(
    '/auth/callback#access_token=recovery-token&refresh_token=test-refresh&type=recovery',
  )
  await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible()
  await page.reload()
  await page.getByLabel('New password', { exact: true }).fill('new-contentstudio-password')
  await page.getByLabel('Confirm new password').fill('wrong-password')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByRole('alert')).toContainText('The passwords must match')
  await page.getByLabel('Confirm new password').fill('new-contentstudio-password')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await page.getByRole('button', { name: 'Business owner', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible()

  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Account & security' })).toBeVisible()
  await expect(page.getByLabel('Email address')).toHaveValue(email)
  await expect(page.getByLabel('Username')).toHaveValue('creator')
  await expect(page.getByText('Verified', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Send password reset link' }).click()
  await expect(page.getByText('Check your inbox for a password reset link.')).toBeVisible()
  await page.getByRole('button', { name: 'Change password', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Change password' })
  await dialog.getByLabel('Current password').fill('incorrect-password')
  await dialog.getByLabel('New password', { exact: true }).fill('changed-contentstudio-password')
  await dialog.getByLabel('Confirm new password').fill('changed-contentstudio-password')
  await dialog.getByRole('button', { name: 'Save new password' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Invalid email or password')
  await dialog.getByLabel('Current password').fill('new-contentstudio-password')
  await dialog.getByRole('button', { name: 'Save new password' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Password changed.')).toBeVisible()
})

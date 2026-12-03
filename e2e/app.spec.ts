import { expect, test, type Page, type Route } from '@playwright/test'
import type { Shift } from '../src/types'

const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000)
const worker = {
  id: 'worker-1',
  name: 'Aino Laine',
  skills: ['Office care', 'Floor care'],
  nextShift: startsAt.toISOString(),
  upcomingCount: 1,
}

const site = {
  id: 'site-1',
  name: 'Atelier North',
  address: 'Satamakatu 8, Helsinki',
  visitNotes: 'Use the staff entrance.',
  checklist: ['Reception & glass', 'Meeting rooms'],
  requiredSkills: ['Office care'],
}

function sampleShift(overrides: Partial<Shift> = {}): Shift {
  return {
    id: 'shift-1',
    workerId: worker.id,
    workerName: worker.name,
    siteId: site.id,
    siteName: site.name,
    siteAddress: site.address,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    status: 'planned',
    note: null,
    checklist: [{ id: 'task-1', title: 'Reception & glass', done: false }],
    recurrenceGroup: null,
    clockedInAt: null,
    clockedOutAt: null,
    ...overrides,
  }
}

async function mockApi(page: Page) {
  let shift = sampleShift()
  const sites = [site]
  await page.route('**/api/**', async (route: Route) => {
    const url = new URL(route.request().url())
    const method = route.request().method()
    const path = url.pathname
    const respond = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

    if (path.endsWith('/api/auth/login') && method === 'POST') {
      const { username } = route.request().postDataJSON() as { username: string }
      const isWorker = username === 'demo-worker'
      return respond({ token: 'test-token', username, role: isWorker ? 'Worker' : 'Manager', workerId: isWorker ? worker.id : null, isDemo: true, workspaceName: 'Bright & Co. Cleaning' })
    }
    if (path.endsWith('/api/me'))
      return respond({ username: 'demo', role: 'Manager', workspaceName: 'Bright & Co. Cleaning', workerId: null })
    if (path.endsWith('/api/workers'))
      return respond([worker])
    if (path.endsWith('/api/sites') && method === 'GET')
      return respond(sites)
    if (path.endsWith('/api/sites') && method === 'POST') {
      const request = route.request().postDataJSON() as Omit<typeof site, 'id'>
      const addedSite = { ...request, id: 'site-new' }
      sites.push(addedSite)
      return respond({ id: addedSite.id }, 201)
    }
    if (path.endsWith('/api/shifts') && method === 'GET')
      return respond([shift])
    if (path.endsWith('/api/summary'))
      return respond({ upcomingShifts: 1, needsCover: 0, completedThisWeek: 0, teamCount: 1, siteCount: 1, hoursThisWeek: 2 })
    if (path.endsWith('/api/availability') && method === 'GET')
      return respond([])
    if (path.endsWith('/api/notifications'))
      return respond([])
    if (path.endsWith('/api/activity'))
      return respond([])
    if (path.endsWith('/api/analytics'))
      return respond({ totalShifts: 1, completed: 0, needsCover: 0, plannedHours: 2, completedHours: 0, byWorker: [{ worker: worker.name, shifts: 1, hours: 2 }] })
    if (path.endsWith('/api/shifts/shift-1/absence') && method === 'POST') {
      shift = sampleShift({ status: 'needs-cover' })
      return respond({ candidates: [{ id: 'worker-2', name: 'Elias Korhonen', skills: ['Office care', 'Floor care'] }] })
    }
    if (path.endsWith('/api/shifts/shift-1/cover-candidates') && method === 'GET')
      return respond({ candidates: [{ id: 'worker-2', name: 'Elias Korhonen', skills: ['Office care', 'Floor care'] }] })
    if (path.endsWith('/api/shifts/shift-1/cover') && method === 'POST') {
      shift = sampleShift({ workerId: 'worker-2', workerName: 'Elias Korhonen', status: 'planned' })
      return respond(shift)
    }
    if (path.endsWith('/api/shifts/shift-1/checklist') && method === 'PATCH') {
      const request = route.request().postDataJSON() as { itemId: string; done: boolean }
      shift = sampleShift({ checklist: shift.checklist.map(item => item.id === request.itemId ? { ...item, done: request.done } : item) })
      return respond(shift.checklist)
    }
    if (path.endsWith('/api/shifts/shift-1/clock') && method === 'POST') {
      const request = route.request().postDataJSON() as { action: 'start' | 'stop' }
      shift = sampleShift({ status: request.action === 'start' ? 'in-progress' : 'completed', checklist: shift.checklist })
      return respond(shift)
    }
    if (path.endsWith('/api/shifts') && method === 'POST') {
      const request = route.request().postDataJSON() as { startsAt: string; endsAt: string; note: string; workerId: string | null }
      shift = sampleShift({ ...request, id: 'shift-new', workerName: request.workerId ? worker.name : 'Unassigned' })
      return respond(shift, 201)
    }
    if (path.endsWith('/api/shifts/recurring') && method === 'POST') {
      const request = route.request().postDataJSON() as { weeks: number }
      return respond({ created: request.weeks }, 201)
    }
    if (path.endsWith('/api/shifts/shift-1') && method === 'PUT') {
      const request = route.request().postDataJSON() as { startsAt: string; endsAt: string; note: string }
      shift = sampleShift({ ...request })
      return respond(shift)
    }
    if (path.endsWith('/api/shifts/shift-1') && method === 'DELETE') {
      shift = sampleShift({ status: 'cancelled' })
      return route.fulfill({ status: 204 })
    }
    if (path.endsWith('/api/team/invites') && method === 'POST')
      return respond({ code: 'AB12CD34', expiresAt: '2026-12-10T00:00:00Z', role: 'Worker' })

    return respond({ error: `No test response for ${method} ${path}` }, 404)
  })
}

test.beforeEach(async ({ page }) => {
  await mockApi(page)
  await page.goto('./')
  await page.evaluate(() => {
    sessionStorage.setItem('shifty-tutorial:Manager', 'done')
    sessionStorage.setItem('shifty-tutorial:Worker', 'done')
  })
})

test('tutorial is remembered per role and can be reopened', async ({ page }) => {
  await page.evaluate(() => {
    sessionStorage.removeItem('shifty-tutorial:Manager')
    sessionStorage.removeItem('shifty-tutorial:Worker')
  })
  await page.getByRole('button', { name: 'Try the demo as manager', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Shifty tutorial' })).toContainText('Today')
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('Shifts and absences')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Open tutorial' }).click()
  await expect(page.getByRole('dialog')).toContainText('Today')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Try as a worker' }).click()
  await expect(page.getByRole('dialog')).toContainText('Aino Laine')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByRole('button', { name: 'AI planner' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Try as a worker' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Try the demo as manager', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('login shows both demo roles without unavailable navigation on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0)
  await expect(page.getByText('Manager: demo / ShiftyDemo2026!')).toBeVisible()
  await expect(page.getByText('Worker: demo-worker / ShiftyDemo2026!')).toBeVisible()
  await page.getByRole('button', { name: 'Vaihda kieleksi suomi' }).click()
  await expect(page.getByText('Työntekijä: demo-worker / ShiftyDemo2026!')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const bounds = await page.getByRole('button', { name: 'Kokeile työntekijänä' }).boundingBox()
  expect(bounds).not.toBeNull()
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
})

test('tutorial describes registered accounts without demo-only details', async ({ page }) => {
  await page.evaluate(() => {
    sessionStorage.removeItem('shifty-tutorial:Manager')
    sessionStorage.removeItem('shifty-tutorial:Worker')
  })
  await page.route('**/api/auth/login', async route => {
    const { username } = route.request().postDataJSON() as { username: string }
    const isWorker = username === 'worker-test'
    await route.fulfill({ json: { token: 'test-token', username, role: isWorker ? 'Worker' : 'Manager', workerId: isWorker ? worker.id : null, isDemo: false, workspaceName: 'Test' } })
  })
  const login = async (username: string) => {
    await page.getByLabel('Username').fill(username)
    await page.getByLabel('Password').fill('fictional-password')
    await page.locator('.auth-form').getByRole('button', { name: 'Sign in' }).click()
  }
  await login('manager-test')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog')).not.toContainText('demo scenario')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await login('worker-test')
  await expect(page.getByRole('dialog')).toContainText('Your workday')
  await expect(page.getByRole('dialog')).not.toContainText('Aino Laine')
})

test('navigation and primary button do not shift on hover or selection', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  const plan = page.getByRole('button', { name: 'Plan a shift' }).first()
  const beforeHover = await plan.boundingBox()
  await plan.hover()
  const afterHover = await plan.boundingBox()
  expect(beforeHover).not.toBeNull()
  expect(afterHover).not.toBeNull()
  expect(Math.abs(afterHover!.y - beforeHover!.y)).toBeLessThan(0.5)
  const team = page.getByRole('button', { name: 'Team', exact: true }).first()
  const beforeSelect = await team.boundingBox()
  await page.getByRole('button', { name: 'Schedule', exact: true }).first().click()
  const afterSelect = await team.boundingBox()
  expect(beforeSelect).not.toBeNull()
  expect(afterSelect).not.toBeNull()
  expect(Math.abs(afterSelect!.x - beforeSelect!.x)).toBeLessThan(0.5)
})

test('demo absence scenario starts the existing cover workflow', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo as manager', exact: true }).click()
  await expect(page.getByText('Aino Laine').first()).toBeVisible()
  await page.evaluate(() => { Math.random = () => 0 })
  await page.getByRole('button', { name: 'Draw a scenario' }).click()
  const scenario = page.locator('.scenario-panel')
  await expect(scenario).toContainText('Aino Laine is absent')
  await scenario.getByRole('button', { name: 'Find cover' }).click()
  await expect(page.getByRole('button', { name: /Elias Korhonen/ })).toBeVisible()
})

test('new-shift scenario opens planning without changing data when drawn', async ({ page }) => {
  let writes = 0
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/shifts') && request.method() !== 'GET')
      writes++
  })
  await page.getByRole('button', { name: 'Try the demo as manager', exact: true }).click()
  await expect(page.getByText('Aino Laine').first()).toBeVisible()
  await page.evaluate(() => { Math.random = () => 0.99 })
  await page.getByRole('button', { name: 'Draw a scenario' }).click()
  const scenario = page.locator('.scenario-panel')
  await expect(scenario).toContainText('extra cleaning visit')
  expect(writes).toBe(0)
  await scenario.getByRole('button', { name: 'Plan a shift' }).click()
  await expect(page.getByRole('dialog', { name: 'New shift' })).toBeVisible()
  expect(writes).toBe(0)
})

test('absence scenario explains when its shift is no longer eligible', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo as manager', exact: true }).click()
  await expect(page.getByText('Aino Laine').first()).toBeVisible()
  await page.evaluate(() => { Math.random = () => 0 })
  await page.getByRole('button', { name: 'Draw a scenario' }).click()
  await page.getByRole('button', { name: 'Clock in' }).first().click()
  await expect(page.locator('.scenario-panel')).toContainText('no longer available')
})

test('demo manager can create a shift', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await expect(page.getByRole('heading', { name: 'Good to see you.' })).toBeVisible()
  await page.getByRole('button', { name: 'Plan a shift' }).first().click()
  await page.getByLabel('Cleaning site').selectOption(site.id)
  await page.getByLabel('Team member').selectOption(worker.id)
  await page.getByLabel('Shift note').fill('Collect the supply kit first')
  await page.getByRole('button', { name: 'Save shift' }).click()
  await expect(page.getByRole('status')).toContainText('Shift saved')
})

test('manager can find and confirm a replacement after an absence', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Find cover' }).first().click()
  await expect(page.getByRole('heading', { name: 'A clear view of what’s next.' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Elias Korhonen/ })).toBeVisible()
  await page.locator('.cover-panel').getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: /Atelier North/ }).click()
  await page.getByRole('button', { name: 'Find cover' }).click()
  await expect(page.getByRole('button', { name: /Elias Korhonen/ })).toBeVisible()
  await page.getByRole('button', { name: /Elias Korhonen/ }).click()
  await expect(page.getByRole('status')).toContainText('Replacement assigned to the shift.')
  await expect(page.getByText('Elias Korhonen')).toBeVisible()
})

test('manager can edit and cancel a planned shift', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await page.getByRole('button', { name: /Atelier North/ }).click()
  await page.getByRole('button', { name: 'Edit shift' }).click()
  await page.getByLabel('Shift note').fill('Updated access instructions')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Shift updated.')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Cancel shift' }).click()
  await expect(page.getByRole('status')).toContainText('Shift cancelled.')
})

test('manager can add a fictional site with a visit checklist', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Team' }).click()
  await page.getByRole('button', { name: 'Add site' }).click()
  await page.getByLabel('Site name').fill('Harbour House')
  await page.getByLabel('Address').fill('Fictional Quay 4')
  await page.getByLabel('Visit checklist').fill('Reception\nMeeting rooms')
  await page.getByRole('button', { name: 'Add site' }).last().click()
  await expect(page.getByRole('status')).toContainText('Site added.')
  await expect(page.getByRole('heading', { name: 'Harbour House' })).toBeVisible()
})

test('manager can mark checklist tasks and clock a shift', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await page.getByRole('button', { name: /Atelier North/ }).click()
  const checklistItem = page.getByLabel('Reception & glass')
  await expect(checklistItem).not.toBeChecked()
  await checklistItem.click()
  await expect(checklistItem).toBeChecked()
  await page.getByRole('button', { name: 'Clock in' }).click()
  await expect(page.getByRole('status')).toContainText('Shift started.')
  await page.getByRole('button', { name: 'Finish shift' }).click()
  await expect(page.getByRole('status')).toContainText('Shift completed.')
})

test('manager can create a recurring shift series', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Plan a shift' }).first().click()
  await page.getByLabel('Cleaning site').selectOption(site.id)
  await page.getByLabel('Team member').selectOption(worker.id)
  await page.getByLabel('Repeat weekly').check()
  await page.getByLabel('Number of weeks').fill('2')
  await page.getByRole('button', { name: 'Save shift' }).click()
  await expect(page.getByRole('status')).toContainText('2 weekly shifts created.')
})

test('offline shift drafts sync when connectivity returns', async ({ page, context }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await context.setOffline(true)
  await page.waitForFunction(() => !navigator.onLine)
  await page.getByRole('button', { name: 'Plan a shift' }).first().click()
  await page.getByLabel('Cleaning site').selectOption(site.id)
  await page.getByLabel('Team member').selectOption(worker.id)
  await page.getByRole('button', { name: 'Save shift' }).click()
  await expect(page.getByRole('status')).toContainText('Draft saved on this device.')
  await expect(page.getByText('Pending sync')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByRole('status')).toContainText('Shift drafts synced.', { timeout: 10_000 })
})

test('conflicted offline drafts remain visible and can be removed', async ({ page, context }) => {
  await page.route('**/api/shifts', async route => {
    if (route.request().method() === 'POST')
      return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'Worker is unavailable.' }) })
    return route.fallback()
  })
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Plan a shift' }).first().click()
  await page.getByLabel('Cleaning site').selectOption(site.id)
  await page.getByRole('button', { name: 'Save shift' }).click()
  await context.setOffline(false)
  await expect(page.getByRole('alert')).toContainText('Worker is unavailable.')
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  const pending = page.locator('.schedule-item').filter({ hasText: 'Draft' })
  await pending.getByRole('button').first().click()
  page.once('dialog', dialog => dialog.accept())
  await pending.getByRole('button', { name: 'Remove draft' }).click()
  await expect(pending).toHaveCount(0)
})

test('corrupted offline drafts are reported and not overwritten', async ({ page, context }) => {
  await page.evaluate(() => localStorage.setItem('shifty-offline-shifts:demo', '{broken'))
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await expect(page.getByRole('alert')).toContainText('Offline drafts could not be read.')
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Plan a shift' }).first().click()
  await page.getByLabel('Cleaning site').selectOption(site.id)
  await page.getByRole('button', { name: 'Save shift' }).click()
  expect(await page.evaluate(() => localStorage.getItem('shifty-offline-shifts:demo'))).toBe('{broken')
})

test('language and theme controls persist across reloads', async ({ page }) => {
  await page.getByRole('button', { name: 'Vaihda kieleksi suomi' }).click()
  await expect(page.getByRole('button', { name: 'Kokeile demoa' })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Kokeile demoa' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('mobile menu exposes every primary section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Team' }).last().click()
  await expect(page.getByRole('heading', { name: 'Team and sites.' })).toBeVisible()
})

test('modal keeps keyboard focus and returns it when closed', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click()
  const trigger = page.getByRole('button', { name: 'Plan a shift' }).first()
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'New shift' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog.getByRole('button', { name: 'Save shift' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

for (const width of [320, 390, 768, 1440]) {
  test(`navigation and schedule fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.getByRole('button', { name: 'Try the demo' }).click()
    if (width < 768) {
      await page.getByRole('button', { name: 'Menu' }).click()
      await page.getByRole('button', { name: 'Schedule', exact: true }).last().click()
    } else {
      await page.getByRole('button', { name: 'Schedule', exact: true }).first().click()
    }
    await expect(page.getByRole('heading', { name: 'A clear view of what’s next.' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

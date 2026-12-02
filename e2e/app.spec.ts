import { expect, test, type Page, type Route } from '@playwright/test'
import type { Shift } from '../src/types'

const worker = {
  id: 'worker-1',
  name: 'Aino Laine',
  skills: ['Office care', 'Floor care'],
  nextShift: '2026-12-03T08:00:00Z',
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
    startsAt: '2026-12-03T08:00:00Z',
    endsAt: '2026-12-03T10:00:00Z',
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

    if (path.endsWith('/api/auth/login') && method === 'POST')
      return respond({ token: 'test-token', username: 'demo', role: 'Manager', workspaceName: 'Bright & Co. Cleaning' })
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

test('mobile menu exposes every primary section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Team' }).last().click()
  await expect(page.getByRole('heading', { name: 'The people behind the shine.' })).toBeVisible()
})

import { expect, test, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const api = 'http://127.0.0.1:5099'
const password = 'FictionalPassword123!'

async function register(request: APIRequestContext, username: string, inviteCode?: string) {
  const response = await request.post(`${api}/api/auth/register`, {
    data: { username, password, workspaceName: 'Fictional test team', inviteCode },
  })
  expect(response.status()).toBe(201)
  return response.json() as Promise<{ token: string; username: string }>
}

function headers(token: string) {
  return { Authorization: `Bearer ${token}` }
}

test('demo reset restores shifts to the same workspace', async ({ request }) => {
  const login = await request.post(`${api}/api/auth/login`, { data: { username: 'demo', password: 'ShiftyDemo2026!' } })
  expect(login.ok()).toBeTruthy()
  const { token } = await login.json() as { token: string }
  const reset = await request.post(`${api}/api/demo/reset`, { headers: headers(token) })
  expect(reset.ok()).toBeTruthy()
  const shifts = await request.get(`${api}/api/shifts`, { headers: headers(token) })
  expect(await shifts.json()).toHaveLength(7)
})

test('demo visitors have independent workspaces', async ({ request }) => {
  const credentials = { username: 'demo', password: 'ShiftyDemo2026!' }
  const firstLogin = await request.post(`${api}/api/auth/login`, { data: credentials })
  const secondLogin = await request.post(`${api}/api/auth/login`, { data: { ...credentials, username: 'demo-worker' } })
  const first = await firstLogin.json() as { token: string; username: string; isDemo: boolean }
  const second = await secondLogin.json() as { token: string; username: string; isDemo: boolean }
  expect(first.isDemo).toBe(true)
  expect(first.username).not.toBe(second.username)
  const firstShifts = await (await request.get(`${api}/api/shifts`, { headers: headers(first.token) })).json() as Array<{ id: string }>
  const secondShifts = await (await request.get(`${api}/api/shifts`, { headers: headers(second.token) })).json() as Array<{ id: string }>
  expect(firstShifts).toHaveLength(7)
  expect(secondShifts).toHaveLength(7)
  expect(firstShifts[0].id).not.toBe(secondShifts[0].id)
  expect((await request.delete(`${api}/api/shifts/${secondShifts[0].id}`, { headers: headers(first.token) })).status()).toBe(404)
  expect((await request.post(`${api}/api/team/invites`, { headers: headers(first.token) })).status()).toBe(400)
})

test('demo worker has an isolated workspace and can only work on their own shift', async ({ request }) => {
  const login = async (username: string) => {
    const response = await request.post(`${api}/api/auth/login`, { data: { username, password: 'ShiftyDemo2026!' } })
    expect(response.ok()).toBeTruthy()
    return response.json() as Promise<{ token: string; role: string; workerId: string | null; isDemo: boolean }>
  }
  const worker = await login('demo-worker')
  expect(worker.role).toBe('Worker')
  expect(worker.isDemo).toBe(true)
  expect(worker.workerId).not.toBeNull()
  const auth = headers(worker.token)
  const shifts = await (await request.get(`${api}/api/shifts`, { headers: auth })).json() as Array<{ id: string; workerId: string; checklist: Array<{ id: string }> }>
  const own = shifts.find(shift => shift.workerId === worker.workerId)!
  const other = shifts.find(shift => shift.workerId !== worker.workerId)!
  expect(own).toBeTruthy()
  expect((await request.patch(`${api}/api/shifts/${own.id}/checklist`, { headers: auth, data: { itemId: own.checklist[0].id, done: true } })).status()).toBe(200)
  expect((await request.post(`${api}/api/shifts/${own.id}/clock`, { headers: auth, data: { action: 'start' } })).status()).toBe(200)
  expect((await request.patch(`${api}/api/shifts/${other.id}/checklist`, { headers: auth, data: { itemId: other.checklist[0].id, done: true } })).status()).toBe(403)
  expect((await request.post(`${api}/api/shifts/${own.id}/absence`, { headers: auth })).status()).toBe(403)
})

test('workers cannot change another worker’s checklist', async ({ request }) => {
  const suffix = randomUUID().slice(0, 8)
  const manager = await register(request, `manager-${suffix}`)
  const auth = headers(manager.token)
  const inviteResponse = await request.post(`${api}/api/team/invites`, { headers: auth })
  const invite = await inviteResponse.json() as { code: string }
  let worker: { token: string; username: string }
  if (process.env.SHIFTY_TEST_DATABASE_URL) {
    const responses = await Promise.all(['a', 'b'].map(letter => request.post(`${api}/api/auth/register`, {
      data: { username: `worker-${suffix}-${letter}`, password, inviteCode: invite.code },
    })))
    expect(responses.map(response => response.status()).sort()).toEqual([201, 400])
    worker = await responses.find(response => response.status() === 201)!.json() as typeof worker
  } else {
    worker = await register(request, `worker-${suffix}`, invite.code)
  }
  const meResponse = await request.get(`${api}/api/me`, { headers: headers(worker.token) })
  const me = await meResponse.json() as { workerId: string }
  const shiftsResponse = await request.get(`${api}/api/shifts`, { headers: auth })
  const shifts = await shiftsResponse.json() as Array<{ id: string; workerId: string; startsAt: string; endsAt: string; checklist: Array<{ id: string }> }>
  const otherShift = shifts.find(shift => shift.workerId !== me.workerId)!
  const response = await request.patch(`${api}/api/shifts/${otherShift.id}/checklist`, {
    headers: headers(worker.token),
    data: { itemId: otherShift.checklist[0].id, done: true },
  })
  expect(response.status()).toBe(403)
  const ownShift = shifts.find(shift => shift.workerId === me.workerId)!
  const ownResponse = await request.patch(`${api}/api/shifts/${ownShift.id}/checklist`, {
    headers: headers(worker.token),
    data: { itemId: ownShift.checklist[0].id, done: true },
  })
  expect(ownResponse.status()).toBe(200)
  const absence = await request.post(`${api}/api/shifts/${ownShift.id}/absence`, { headers: auth })
  expect(absence.status()).toBe(200)
  const { candidates } = await absence.json() as { candidates: Array<{ id: string }> }
  expect(candidates.length).toBeGreaterThan(0)
  expect((await request.post(`${api}/api/availability`, {
    headers: auth,
    data: { workerId: candidates[0].id, startsAt: ownShift.startsAt, endsAt: ownShift.endsAt, isAvailable: false, label: 'Fictional absence' },
  })).status()).toBe(201)
  expect((await request.post(`${api}/api/shifts/${ownShift.id}/cover`, {
    headers: auth, data: { workerId: candidates[0].id },
  })).status()).toBe(409)
  const updatedCandidates = await request.get(`${api}/api/shifts/${ownShift.id}/cover-candidates`, { headers: auth })
  expect(updatedCandidates.status()).toBe(200)
  const refreshed = await updatedCandidates.json() as { candidates: Array<{ id: string }> }
  expect(refreshed.candidates.some(candidate => candidate.id === candidates[0].id)).toBe(false)
  for (const candidate of refreshed.candidates) {
    expect((await request.post(`${api}/api/availability`, {
      headers: auth,
      data: { workerId: candidate.id, startsAt: ownShift.startsAt, endsAt: ownShift.endsAt, isAvailable: false, label: 'Fictional absence' },
    })).status()).toBe(201)
  }
  const noCandidates = await (await request.get(`${api}/api/shifts/${ownShift.id}/cover-candidates`, { headers: auth })).json() as { candidates: unknown[] }
  expect(noCandidates.candidates).toHaveLength(0)
})

test('retrying single and recurring drafts does not create duplicates', async ({ request }) => {
  const login = await request.post(`${api}/api/auth/login`, { data: { username: 'demo', password: 'ShiftyDemo2026!' } })
  const { token } = await login.json() as { token: string }
  const auth = headers(token)
  const sites = await (await request.get(`${api}/api/sites`, { headers: auth })).json() as Array<{ id: string }>
  const draft = {
    siteId: sites[0].id, workerId: null, startsAt: '2035-01-15T08:00:00Z',
    endsAt: '2035-01-15T10:00:00Z', note: 'Offline draft', clientRequestId: randomUUID(),
  }
  expect((await request.post(`${api}/api/shifts`, { headers: auth, data: draft })).status()).toBe(201)
  expect((await request.post(`${api}/api/shifts`, { headers: auth, data: draft })).status()).toBe(200)
  expect((await request.post(`${api}/api/shifts`, { headers: auth, data: { ...draft, note: 'Changed' } })).status()).toBe(409)
  const recurring = { ...draft, clientRequestId: randomUUID(), weeks: 2 }
  expect((await request.post(`${api}/api/shifts/recurring`, { headers: auth, data: recurring })).status()).toBe(201)
  expect((await request.post(`${api}/api/shifts/recurring`, { headers: auth, data: recurring })).status()).toBe(200)
  const shifts = await (await request.get(`${api}/api/shifts`, { headers: auth })).json() as Array<{ note: string }>
  expect(shifts.filter(shift => shift.note === 'Offline draft')).toHaveLength(3)

  const dst = {
    ...recurring, clientRequestId: randomUUID(), note: 'DST test',
    startsAt: '2038-03-21T06:00:00Z', endsAt: '2038-03-21T08:00:00Z', timeZone: 'Europe/Helsinki',
  }
  const dstResponse = await request.post(`${api}/api/shifts/recurring`, { headers: auth, data: dst })
  expect(dstResponse.status()).toBe(201)
  const { recurrenceGroup } = await dstResponse.json() as { recurrenceGroup: string }
  const allShifts = await (await request.get(`${api}/api/shifts`, { headers: auth })).json() as Array<{ recurrenceGroup: string; startsAt: string }>
  expect(allShifts.filter(shift => shift.recurrenceGroup === recurrenceGroup).map(shift => new Date(shift.startsAt).toISOString()))
    .toEqual(['2038-03-21T06:00:00.000Z', '2038-03-28T05:00:00.000Z'])
  const invalidTime = { ...dst, clientRequestId: randomUUID(), startsAt: '2038-03-21T01:30:00Z', endsAt: '2038-03-21T02:30:00Z' }
  expect((await request.post(`${api}/api/shifts/recurring`, { headers: auth, data: invalidTime })).status()).toBe(409)
})

test('a started shift cannot be marked absent', async ({ request }) => {
  const login = await request.post(`${api}/api/auth/login`, { data: { username: 'demo', password: 'ShiftyDemo2026!' } })
  const { token } = await login.json() as { token: string }
  const auth = headers(token)
  const shifts = await (await request.get(`${api}/api/shifts`, { headers: auth })).json() as Array<{ id: string }>
  expect((await request.post(`${api}/api/shifts/${shifts[0].id}/clock`, { headers: auth, data: { action: 'start' } })).status()).toBe(200)
  expect((await request.post(`${api}/api/shifts/${shifts[0].id}/absence`, { headers: auth })).status()).toBe(409)
  expect((await request.post(`${api}/api/shifts/${shifts[0].id}/clock`, { headers: auth, data: { action: 'stop' } })).status()).toBe(200)
})

test('PostgreSQL serializes overlapping concurrent assignments', async ({ request }) => {
  test.skip(!process.env.SHIFTY_TEST_DATABASE_URL, 'Requires PostgreSQL transaction locking')
  const login = await request.post(`${api}/api/auth/login`, { data: { username: 'demo', password: 'ShiftyDemo2026!' } })
  const { token } = await login.json() as { token: string }
  const auth = headers(token)
  const sites = await (await request.get(`${api}/api/sites`, { headers: auth })).json() as Array<{ id: string; requiredSkills: string[] }>
  const workers = await (await request.get(`${api}/api/workers`, { headers: auth })).json() as Array<{ id: string; skills: string[] }>
  const site = sites[0]
  const worker = workers.find(item => site.requiredSkills.every(skill => item.skills.includes(skill)))!
  const data = { siteId: site.id, workerId: worker.id, startsAt: '2038-03-28T08:00:00+02:00', endsAt: '2038-03-28T10:00:00+02:00', note: 'Concurrent test' }
  const responses = await Promise.all([
    request.post(`${api}/api/shifts`, { headers: auth, data }),
    request.post(`${api}/api/shifts`, { headers: auth, data }),
  ])
  expect(responses.map(response => response.status()).sort()).toEqual([201, 409])
  const created = await responses.find(response => response.status() === 201)!.json() as { startsAt: string }
  expect(new Date(created.startsAt).toISOString()).toBe('2038-03-28T06:00:00.000Z')
})

test('AI plans require approval and reject provider and suggestion failures', async ({ request }) => {
  const login = await request.post(`${api}/api/auth/login`, { data: { username: 'demo', password: 'ShiftyDemo2026!' } })
  const { token } = await login.json() as { token: string }
  const auth = headers(token)
  const plan = (message: string) => request.post(`${api}/api/assistant/plan`, { headers: auth, data: { message } })
  expect((await plan('provider-quota')).status()).toBe(503)
  expect((await plan('provider-invalid')).status()).toBe(502)
  expect((await plan('provider-overlap')).status()).toBe(409)
  const response = await plan('Plan a fictional shift')
  expect(response.status()).toBe(200)
  const result = await response.json() as { requiresApproval: boolean; suggestions: unknown[] }
  expect(result.requiresApproval).toBe(true)
  expect(result.suggestions).toHaveLength(1)
  const before = await (await request.get(`${api}/api/shifts`, { headers: auth })).json() as unknown[]
  expect(before).toHaveLength(7)
  expect((await request.post(`${api}/api/assistant/apply`, { headers: auth, data: { suggestions: result.suggestions } })).status()).toBe(200)
  const after = await (await request.get(`${api}/api/shifts`, { headers: auth })).json() as unknown[]
  expect(after).toHaveLength(8)
  expect((await request.post(`${api}/api/assistant/apply`, { headers: auth, data: { suggestions: result.suggestions } })).status()).toBe(409)
})

test('real browser can create a shift through the API', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Good to see you.' })).toBeVisible()
  await page.getByRole('button', { name: 'Plan a shift' }).first().click()
  const site = page.getByLabel('Cleaning site')
  await site.selectOption({ index: 1 })
  await page.getByLabel('Shift note').fill('Fictional browser integration test')
  await page.getByRole('button', { name: 'Save shift' }).click()
  await expect(page.getByRole('status')).toContainText('Shift saved')
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await expect(page.getByText('Fictional browser integration test')).not.toBeVisible()
  const details = page.locator('.schedule-item').filter({ hasText: 'Unassigned' }).last()
  await details.getByRole('button').first().click()
  await expect(details.getByText('Fictional browser integration test')).toBeVisible()
})

test('real browser worker completes their own shift', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Try as a worker' }).click()
  await expect(page.getByRole('dialog')).toContainText('Aino Laine')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.getByRole('button', { name: 'Schedule', exact: true }).first().click()
  const own = page.locator('.schedule-item').filter({ hasText: 'Aino Laine' }).first()
  await own.getByRole('button').first().click()
  await own.getByRole('checkbox').first().click()
  await expect(own.getByRole('checkbox').first()).toBeChecked()
  await own.getByRole('button', { name: 'Clock in' }).click()
  await own.getByRole('button', { name: 'Finish shift' }).click()
  await expect(own).toContainText('Completed')
  const other = page.locator('.schedule-item').filter({ hasText: 'Elias Korhonen' }).first()
  await other.getByRole('button').first().click()
  await expect(other.getByRole('checkbox').first()).toBeDisabled()
  await expect(other.getByRole('button', { name: 'Clock in' })).toHaveCount(0)
})

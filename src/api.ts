import type {
  ActivityEntry,
  AuthResponse,
  AvailabilityEntry,
  Notice,
  Shift,
  ShiftInput,
  Site,
  Summary,
  Suggestion,
  Worker,
} from './types'

const API_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5080' : 'https://shifty-api.onrender.com')

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError('The Shifty API is unavailable. Please try again in a moment.', 0)
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string; detail?: string } | null
    const message = body?.error || body?.detail ||
      (response.status === 401 ? 'Incorrect username or password.' :
        response.status === 429 ? 'Too many requests. Please wait a moment and try again.' :
          `The request failed (${response.status}).`)
    throw new ApiError(message, response.status)
  }
  if (response.status === 204)
    return undefined as T
  return response.json() as Promise<T>
}

export const api = {
  login: (username: string, password: string) =>
    request<AuthResponse>('/api/auth/login', undefined, { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (username: string, password: string, workspaceName: string, inviteCode: string) =>
    request<AuthResponse>('/api/auth/register', undefined, {
      method: 'POST',
      body: JSON.stringify({ username, password, workspaceName, inviteCode: inviteCode || null }),
    }),
  me: (token: string) => request<{ username: string; role: string; workspaceName: string; workerId: string | null }>('/api/me', token),
  summary: (token: string) => request<Summary>('/api/summary', token),
  workers: (token: string) => request<Worker[]>('/api/workers', token),
  addWorker: (token: string, name: string, skills: string[]) =>
    request<{ id: string }>('/api/workers', token, { method: 'POST', body: JSON.stringify({ name, skills }) }),
  sites: (token: string) => request<Site[]>('/api/sites', token),
  addSite: (token: string, value: Omit<Site, 'id'>) =>
    request<{ id: string }>('/api/sites', token, {
      method: 'POST',
      body: JSON.stringify({
        ...value,
        checklist: value.checklist,
        requiredSkills: value.requiredSkills,
      }),
    }),
  shifts: (token: string) => request<Shift[]>('/api/shifts', token),
  createShift: (token: string, value: ShiftInput, clientRequestId?: string) =>
    request<Shift>('/api/shifts', token, { method: 'POST', body: JSON.stringify({ ...value, clientRequestId }) }),
  updateShift: (token: string, shiftId: string, value: ShiftInput) =>
    request<Shift>(`/api/shifts/${shiftId}`, token, { method: 'PUT', body: JSON.stringify(value) }),
  cancelShift: (token: string, shiftId: string) =>
    request<void>(`/api/shifts/${shiftId}`, token, { method: 'DELETE' }),
  createRecurring: (token: string, value: ShiftInput, weeks: number, clientRequestId?: string, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) =>
    request<{ created: number }>('/api/shifts/recurring', token, {
      method: 'POST',
      body: JSON.stringify({ ...value, weeks, clientRequestId, timeZone }),
    }),
  markAbsence: (token: string, shiftId: string) =>
    request<{ candidates: Array<{ id: string; name: string; skills: string[] }> }>(`/api/shifts/${shiftId}/absence`, token, { method: 'POST' }),
  coverCandidates: (token: string, shiftId: string) =>
    request<{ candidates: Array<{ id: string; name: string; skills: string[] }> }>(`/api/shifts/${shiftId}/cover-candidates`, token),
  reassign: (token: string, shiftId: string, workerId: string) =>
    request<Shift>(`/api/shifts/${shiftId}/cover`, token, { method: 'POST', body: JSON.stringify({ workerId }) }),
  clock: (token: string, shiftId: string, action: 'start' | 'stop') =>
    request<Shift>(`/api/shifts/${shiftId}/clock`, token, { method: 'POST', body: JSON.stringify({ action }) }),
  setChecklist: (token: string, shiftId: string, itemId: string, done: boolean) =>
    request<unknown>(`/api/shifts/${shiftId}/checklist`, token, {
      method: 'PATCH',
      body: JSON.stringify({ itemId, done }),
    }),
  availability: (token: string) => request<AvailabilityEntry[]>('/api/availability', token),
  addAvailability: (token: string, value: Omit<AvailabilityEntry, 'id' | 'workerName'>) =>
    request<{ id: string }>('/api/availability', token, { method: 'POST', body: JSON.stringify(value) }),
  notifications: (token: string) => request<Notice[]>('/api/notifications', token),
  markNoticeRead: (token: string, id: string) => request<void>(`/api/notifications/${id}/read`, token, { method: 'POST' }),
  activity: (token: string) => request<ActivityEntry[]>('/api/activity', token),
  analytics: (token: string) => request<{
    totalShifts: number; completed: number; needsCover: number; plannedHours: number; completedHours: number
    byWorker: Array<{ worker: string; shifts: number; hours: number }>
  }>('/api/analytics', token),
  invite: (token: string) => request<{ code: string; expiresAt: string; role: string }>('/api/team/invites', token, { method: 'POST' }),
  resetDemo: (token: string) => request<{ message: string }>('/api/demo/reset', token, { method: 'POST' }),
  switchDemoRole: (token: string) =>
    request<AuthResponse>('/api/demo/switch-role', token, { method: 'POST' }),
  workerRequest: (token: string, value: {
    type: 'shift-swap' | 'leave'
    shiftId: string | null
    startsAt: string | null
    endsAt: string | null
    note: string
  }) => request<void>('/api/worker/requests', token, {
    method: 'POST',
    body: JSON.stringify(value),
  }),
  plan: (token: string, message: string) =>
    request<{ reply: string; suggestions: Suggestion[]; requiresApproval: boolean }>('/api/assistant/plan', token, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  solveScenario: (token: string, scenarioId: string, startsAt?: string, endsAt?: string) =>
    request<{
      action: 'reassign-shift' | 'create-shift' | 'move-shift'
      shiftId: string | null
      siteId: string
      workerId: string
      startsAt: string
      endsAt: string
      reason: string
      usedFallback: boolean
    }>('/api/assistant/scenario-solve', token, {
      method: 'POST',
      body: JSON.stringify({ scenarioId, startsAt, endsAt }),
    }),
  applyPlan: (token: string, suggestions: Suggestion[]) =>
    request<{ created: number }>('/api/assistant/apply', token, {
      method: 'POST',
      body: JSON.stringify({ suggestions }),
    }),
}

export const offlineQueueKey = 'shifty-offline-shifts'

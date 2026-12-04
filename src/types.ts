export type Role = 'Manager' | 'Worker'

export interface AuthResponse {
  token: string
  username: string
  role: Role
  workspaceName: string
  isDemo: boolean
  workerId: string | null
}

export interface Worker {
  id: string
  name: string
  nextShift: string | null
  upcomingCount: number
}

export interface Site {
  id: string
  name: string
  address: string
  visitNotes: string
  checklist: string[]
  area: string
  latitude: number
  longitude: number
}

export interface ChecklistItem {
  id: string
  title: string
  done: boolean
}

export interface Shift {
  id: string
  workerId: string | null
  workerName: string
  siteId: string
  siteName: string
  siteAddress: string
  startsAt: string
  endsAt: string
  status: string
  note: string | null
  checklist: ChecklistItem[]
  recurrenceGroup: string | null
  clockedInAt: string | null
  clockedOutAt: string | null
  kind: 'work' | 'lunch'
  siteArea: string
  travelMinutesFromPrevious: number
  travelKmFromPrevious: number
  pending?: boolean
  draftId?: string
}

export interface Summary {
  upcomingShifts: number
  needsCover: number
  completedThisWeek: number
  teamCount: number
  siteCount: number
  hoursThisWeek: number
}

export interface AvailabilityEntry {
  id: string
  workerId: string
  workerName: string
  startsAt: string
  endsAt: string
  isAvailable: boolean
  label: string
}

export interface Notice {
  id: string
  title: string
  detail: string
  createdAt: string
  read: boolean
}

export interface ActivityEntry {
  id: string
  actor: string
  action: string
  detail: string
  createdAt: string
}

export interface ShiftInput {
  siteId: string
  workerId: string | null
  startsAt: string
  endsAt: string
  note: string
}

export interface Suggestion {
  workerId: string
  siteId: string
  startsAt: string
  endsAt: string
  reason: string
  planMode?: string
  shiftId?: string | null
  travelKmImprovement: number
  travelMinutesImprovement: number
  lunchMinutes: number
}

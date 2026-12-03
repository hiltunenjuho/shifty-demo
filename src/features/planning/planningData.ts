import type { AvailabilityEntry, Shift, Worker } from '../../types'

export function startOfWeek(value: Date | string) {
  const date = typeof value === 'string' ? new Date(value) : new Date(value)
  const day = date.getDay()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1))
  return date
}

export function shiftsInWeek(shifts: Shift[], week: Date) {
  const start = startOfWeek(week)
  const end = new Date(start)
  end.setDate(end.getDate() + 7)
  return shifts.filter(shift => {
    const time = new Date(shift.startsAt).getTime()
    return time >= start.getTime() && time < end.getTime() && shift.status !== 'cancelled'
  })
}

export function workerWeekLoad(workerId: string, shifts: Shift[], week: Date) {
  const items = shiftsInWeek(shifts, week).filter(shift => shift.workerId === workerId)
  const hours = items.reduce((total, shift) =>
    total + (new Date(shift.endsAt).getTime() - new Date(shift.startsAt).getTime()) / 3600000, 0)
  return { count: items.length, hours: Math.round(hours * 10) / 10 }
}

export function workerHasOverlap(
  workerId: string,
  startsAt: Date,
  endsAt: Date,
  shifts: Shift[],
  ignoredShiftId?: string,
) {
  return shifts.some(shift =>
    shift.id !== ignoredShiftId &&
    shift.workerId === workerId &&
    !['cancelled', 'completed'].includes(shift.status) &&
    new Date(shift.startsAt).getTime() < endsAt.getTime() &&
    new Date(shift.endsAt).getTime() > startsAt.getTime(),
  )
}

export function workerIsAvailable(
  workerId: string,
  startsAt: Date,
  endsAt: Date,
  availability: AvailabilityEntry[],
) {
  return !availability.some(entry =>
    entry.workerId === workerId &&
    !entry.isAvailable &&
    new Date(entry.startsAt).getTime() < endsAt.getTime() &&
    new Date(entry.endsAt).getTime() > startsAt.getTime(),
  )
}

export function workerFitsSkill(worker: Worker, requiredSkills: string[]) {
  return requiredSkills.every(skill => worker.skills.includes(skill))
}

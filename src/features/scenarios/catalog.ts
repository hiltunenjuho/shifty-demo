import type { AvailabilityEntry, Shift, Worker } from '../../types'
import type { Language } from '../../i18n'

export type ScenarioId = 'aino-absence' | 'mosaic-extra' | 'linden-reschedule'
export type ScenarioProgress = 'not_started' | 'in_progress' | 'ready_to_verify' | 'solved'
export type ConditionState = 'waiting' | 'met' | 'conflict'

export type ScenarioDefinition = {
  id: ScenarioId
  difficulty: 'easy' | 'medium'
  title: Record<Language, string>
  story: Record<Language, string>
  objective: Record<Language, string>
  siteName: string
  requiredSkill: string
  workerName?: string
  window: Record<Language, string>
  preview: Record<Language, string>
}

export type ScenarioState = {
  id: ScenarioId
  progress: ScenarioProgress
  startedAt: string
  solvedAt?: string
  baselineShiftIds: string[]
  targetShiftId?: string
}

export type ScenarioCondition = {
  id: string
  label: Record<Language, string>
  state: ConditionState
}

export const scenarioCatalog: ScenarioDefinition[] = [
  {
    id: 'aino-absence',
    difficulty: 'easy',
    title: { fi: 'Aino sairastuu', en: 'Aino is ill' },
    story: {
      fi: 'Aino ilmoittaa aamulla, ettei pääse Atelier Northin vuoroon. Asiakkaalle lupasimme, että käynti tapahtuu silti.',
      en: 'Aino reports in the morning that she cannot cover Atelier North. The client still expects the visit to happen.',
    },
    objective: { fi: 'Etsi samalle vuorolle osaava ja vapaa sijainen.', en: 'Assign a qualified, available replacement to the same shift.' },
    siteName: 'Atelier North',
    requiredSkill: 'Office care',
    workerName: 'Aino Laine',
    window: { fi: 'Sama päivä ja aika kuin alkuperäisessä vuorossa', en: 'Same day and time as the original shift' },
    preview: { fi: 'Ainon omista vuoroista tämä käynti poistuu.', en: 'The visit disappears from Aino’s own shifts.' },
  },
  {
    id: 'mosaic-extra',
    difficulty: 'medium',
    title: { fi: 'Mosaic Studion kiireellinen lisäkäynti', en: 'Urgent extra visit for Mosaic Studio' },
    story: {
      fi: 'Mosaic Studio kutsuu tärkeän asiakkaan. He tarvitsevat ylimääräisen käynnin ennen seuraavaa työpäivää.',
      en: 'Mosaic Studio is hosting an important client and needs an extra visit before the next working day.',
    },
    objective: { fi: 'Luo uusi toimistosiivouksen vuoro seuraavalle aikavälille.', en: 'Create a new office-cleaning shift within the requested window.' },
    siteName: 'Mosaic Studio',
    requiredSkill: 'Office care',
    window: { fi: 'Huomiseen mennessä klo 08–16, enintään yksi ylimääräinen käynti', en: 'By tomorrow, 08:00–16:00, one extra visit' },
    preview: { fi: 'Uusi vuoro näkyy valitun työntekijän Ainonäkymässä.', en: 'The new shift appears in the selected worker’s view.' },
  },
  {
    id: 'linden-reschedule',
    difficulty: 'medium',
    title: { fi: 'Linden Housen aikataulumuutos', en: 'Linden House changes the schedule' },
    story: {
      fi: 'Linden House ilmoittaa, ettei kohteeseen pääse enää aikaisin aamulla. Hiljaiset tunnit alkavat vasta myöhemmin.',
      en: 'Linden House says the early arrival is no longer possible. Their quiet access window begins later.',
    },
    objective: { fi: 'Siirrä olemassa oleva vuoro sallittuun iltaikkunaan.', en: 'Move the existing shift into the permitted evening window.' },
    siteName: 'Linden House',
    requiredSkill: 'Home care',
    workerName: 'Mila Virtanen',
    window: { fi: 'Sama päivä klo 18–20, mieluiten sama työntekijä', en: 'Same day, 18:00–20:00, preferably the same worker' },
    preview: { fi: 'Aino näkee muutoksen, jos kyseinen vuoro kuuluu hänelle.', en: 'Aino sees the updated time if the shift belongs to her.' },
  },
]

export function getScenario(id: ScenarioId) {
  return scenarioCatalog.find(item => item.id === id)!
}

function overlaps(left: Shift, right: Shift) {
  return new Date(left.startsAt).getTime() < new Date(right.endsAt).getTime() &&
    new Date(left.endsAt).getTime() > new Date(right.startsAt).getTime()
}

function unavailable(shift: Shift, availability: AvailabilityEntry[]) {
  return availability.some(entry => entry.workerId === shift.workerId && !entry.isAvailable &&
    new Date(entry.startsAt).getTime() < new Date(shift.endsAt).getTime() &&
    new Date(entry.endsAt).getTime() > new Date(shift.startsAt).getTime())
}

export function findScenarioTarget(id: ScenarioId, shifts: Shift[]) {
  if (id === 'aino-absence')
    return shifts.find(shift => shift.siteName === 'Atelier North' && shift.workerName === 'Aino Laine' && !shift.pending) ??
      shifts.find(shift => shift.siteName === 'Atelier North' && shift.workerId && !shift.pending)
  if (id === 'linden-reschedule')
    return shifts.find(shift => shift.siteName === 'Linden House' && !shift.pending) ?? undefined
  return undefined
}

export function createScenarioState(id: ScenarioId, shifts: Shift[]): ScenarioState {
  const target = findScenarioTarget(id, shifts)
  return {
    id,
    progress: 'in_progress',
    startedAt: new Date().toISOString(),
    baselineShiftIds: shifts.map(shift => shift.id),
    targetShiftId: target?.id,
  }
}

export function evaluateScenario(state: ScenarioState, shifts: Shift[], workers: Worker[], availability: AvailabilityEntry[]) {
  const definition = getScenario(state.id)
  const workerFor = (shift: Shift) => workers.find(worker => worker.id === shift.workerId)
  let affected: Shift | undefined

  if (state.id === 'mosaic-extra')
    affected = shifts.find(shift => shift.siteName === definition.siteName && !state.baselineShiftIds.includes(shift.id) && !shift.pending)
  else
    affected = shifts.find(shift => shift.id === state.targetShiftId)

  const hasShift = Boolean(affected)
  const worker = affected ? workerFor(affected) : undefined
  const hasSkill = Boolean(worker?.skills.includes(definition.requiredSkill))
  const available = Boolean(affected && !unavailable(affected, availability) &&
    !shifts.some(other => other.id !== affected?.id && other.workerId === affected?.workerId &&
      !['cancelled', 'completed'].includes(other.status) && overlaps(other, affected!)))
  let goal = false

  if (state.id === 'aino-absence')
    goal = Boolean(affected && affected.workerName !== 'Aino Laine' && affected.status === 'planned')
  if (state.id === 'mosaic-extra' && affected) {
    const start = new Date(affected.startsAt)
    const latest = new Date()
    latest.setDate(latest.getDate() + 1)
    latest.setHours(16, 0, 0, 0)
    const earliest = new Date(latest)
    earliest.setHours(8, 0, 0, 0)
    goal = start.getTime() >= earliest.getTime() && start.getTime() < latest.getTime()
  }
  if (state.id === 'linden-reschedule' && affected) {
    const start = new Date(affected.startsAt)
    const end = new Date(affected.endsAt)
    goal = start.getHours() >= 18 && end.getHours() <= 20
  }

  const conditions: ScenarioCondition[] = [
    {
      id: 'target',
      label: {
        fi: state.id === 'mosaic-extra' ? 'Uusi Mosaic-vuoro on luotu' : 'Oikea kohdevuoro löytyi',
        en: state.id === 'mosaic-extra' ? 'A new Mosaic shift exists' : 'The correct target shift was found',
      },
      state: hasShift ? 'met' : 'waiting',
    },
    {
      id: 'skill',
      label: { fi: `${definition.requiredSkill} -osaaminen täyttyy`, en: `${definition.requiredSkill} skill is covered` },
      state: !affected ? 'waiting' : hasSkill ? 'met' : 'conflict',
    },
    {
      id: 'availability',
      label: { fi: 'Ei saatavuus- tai päällekkäisyysristiriitaa', en: 'No availability or overlap conflict' },
      state: !affected ? 'waiting' : available ? 'met' : 'conflict',
    },
    {
      id: 'window',
      label: definition.window,
      state: !affected ? 'waiting' : goal ? 'met' : 'conflict',
    },
  ]

  const solved = conditions.every(condition => condition.state === 'met')
  return {
    affected,
    conditions,
    solved,
    progress: solved ? 'solved' as ScenarioProgress : conditions.some(condition => condition.state === 'conflict' || condition.state === 'met')
      ? 'ready_to_verify' as ScenarioProgress
      : 'in_progress' as ScenarioProgress,
  }
}

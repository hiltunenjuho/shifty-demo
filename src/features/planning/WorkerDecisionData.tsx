import { CheckCircle2, Clock3, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import type { AvailabilityEntry, Shift, Worker } from '../../types'
import { displaySkill, type Language } from '../../i18n'
import { workerFitsSkill, workerHasOverlap, workerIsAvailable, workerWeekLoad } from './planningData'

type Props = {
  language: Language
  workers: Worker[]
  shifts: Shift[]
  availability: AvailabilityEntry[]
  startsAt: Date
  endsAt: Date
  requiredSkills: string[]
  ignoredShiftId?: string
  selectedWorkerId?: string
  onSelect?: (workerId: string) => void
  compact?: boolean
}

export function WorkerDecisionData({
  language, workers, shifts, availability, startsAt, endsAt, requiredSkills,
  ignoredShiftId, selectedWorkerId, onSelect, compact = false,
}: Props) {
  return <div className={`worker-decision-data ${compact ? 'compact' : ''}`}>
    <div className="decision-data-heading">
      <Users size={17} />
      <div><b>{language === 'fi' ? 'Päätöksentekodata' : 'Decision data'}</b><span>{language === 'fi'
        ? 'Näkyvän kalenteriviikon kuorma sekä valitun ajan tarkistukset.'
        : 'Visible calendar week load plus checks for the selected time.'}</span></div>
    </div>
    <div className="decision-worker-list">
      {workers.map(worker => {
        const load = workerWeekLoad(worker.id, shifts, startsAt)
        const hasSkill = workerFitsSkill(worker, requiredSkills)
        const available = workerIsAvailable(worker.id, startsAt, endsAt, availability)
        const overlap = workerHasOverlap(worker.id, startsAt, endsAt, shifts, ignoredShiftId)
        const valid = hasSkill && available && !overlap
        const content = <>
          <span className="decision-worker-name">{worker.name}<small>{load.count} {language === 'fi' ? 'vuoroa' : 'shifts'} · {load.hours} h</small></span>
          <span className="decision-worker-skills">{worker.skills.map(skill => displaySkill(skill, language)).join(' · ')}</span>
          <span className={`decision-check ${hasSkill ? 'valid' : 'invalid'}`}>{hasSkill ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}{language === 'fi' ? (hasSkill ? 'Osaaminen ok' : 'Osaaminen puuttuu') : (hasSkill ? 'Skills match' : 'Skills missing')}</span>
          <span className={`decision-check ${available ? 'valid' : 'invalid'}`}>{available ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}{language === 'fi' ? (available ? 'Saatavilla' : 'Ei saatavilla') : (available ? 'Available' : 'Unavailable')}</span>
          <span className={`decision-check ${!overlap ? 'valid' : 'invalid'}`}>{!overlap ? <CheckCircle2 size={13} /> : <ShieldAlert size={13} />}{language === 'fi' ? (overlap ? 'Päällekkäisyys' : 'Ei päällekkäisyyttä') : (overlap ? 'Overlap' : 'No overlap')}</span>
          <b className={`decision-result ${valid ? 'valid' : 'invalid'}`}>{language === 'fi' ? (valid ? 'Sopiva' : 'Ei valittavissa') : (valid ? 'Suitable' : 'Not eligible')}</b>
        </>
        return onSelect
          ? <button type="button" className={`decision-worker ${selectedWorkerId === worker.id ? 'selected' : ''}`} key={worker.id} onClick={() => onSelect(worker.id)}>{content}</button>
          : <div className={`decision-worker ${selectedWorkerId === worker.id ? 'selected' : ''}`} key={worker.id}>{content}</div>
      })}
    </div>
  </div>
}

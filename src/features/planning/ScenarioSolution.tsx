import { ArrowRight, CalendarDays, CheckCircle2, Clock3, Pencil, Plus, ShieldCheck, Users, X } from 'lucide-react'
import type { Shift, Worker } from '../../types'
import { formatDay, formatTime, type Language } from '../../i18n'
import { getScenario, type ScenarioState, evaluateScenario } from '../scenarios/catalog'
import type { AvailabilityEntry } from '../../types'
import { WorkerDecisionData } from './WorkerDecisionData'

type CoverState = { shiftId: string; candidates: Array<{ id: string; name: string; skills: string[] }> }

type Props = {
  language: Language
  state: ScenarioState
  shifts: Shift[]
  workers: Worker[]
  availability: AvailabilityEntry[]
  pendingCover: CoverState | null
  onCreate: () => void
  onAbsence: (shift: Shift) => void
  onEdit: (shift: Shift) => void
  onCover: (workerId: string) => void
  onDismissCover: () => void
  onAllShifts: () => void
}

export function ScenarioSolution({
  language, state, shifts, workers, availability, pendingCover,
  onCreate, onAbsence, onEdit, onCover, onDismissCover, onAllShifts,
}: Props) {
  const definition = getScenario(state.id)
  const evaluation = evaluateScenario(state, shifts, workers, availability)
  const target = evaluation.affected ??
    shifts.find(shift => shift.id === state.targetShiftId) ??
    shifts.find(shift => shift.siteName === definition.siteName && shift.status !== 'cancelled')
  const solved = evaluation.solved

  return <div className="scenario-solution-layout">
    <section className="panel solution-card">
      <div className="solution-heading">
        <span className="solution-icon">{solved ? <CheckCircle2 size={20} /> : <CalendarDays size={20} />}</span>
        <div><p className="eyebrow small">{language === 'fi' ? 'RATKAISU' : 'SOLUTION'}</p><h2>{definition.objective[language]}</h2></div>
      </div>

      {solved ? <div className="solution-complete">
        <CheckCircle2 size={28} />
        <h3>{language === 'fi' ? 'Kaikki ehdot täyttyvät' : 'Every condition is met'}</h3>
        <p>{language === 'fi' ? 'Skenaario kuitattiin automaattisesti ratkaistuksi.' : 'The scenario was automatically marked as solved.'}</p>
        {evaluation.affected && <ShiftSummary shift={evaluation.affected} language={language} />}
      </div> : <>
        <div className="solution-brief">
          <div><span>{language === 'fi' ? 'Kohde' : 'Site'}</span><b>{definition.siteName}</b></div>
          <div><span>{language === 'fi' ? 'Osaaminen' : 'Skill'}</span><b>{definition.requiredSkill}</b></div>
          <div><span>{language === 'fi' ? 'Aikaikkuna' : 'Time window'}</span><b>{definition.window[language]}</b></div>
        </div>

        {state.id !== 'mosaic-extra' && target && <ShiftSummary shift={target} language={language} />}

        {state.id === 'aino-absence' && target && <div className="solution-action">
          <div className="solution-action-copy"><Users size={17} /><span><b>{language === 'fi' ? 'Etsi sijainen' : 'Find cover'}</b>{language === 'fi' ? 'Shifty tarkistaa osaamisen, saatavuuden ja päällekkäisyydet.' : 'Shifty checks skills, availability and overlaps.'}</span></div>
          <button className="primary-button" onClick={() => onAbsence(target)}>{language === 'fi' ? 'Avaa sijaisvalinta' : 'Open cover selection'}<ArrowRight size={15} /></button>
        </div>}

        {state.id === 'mosaic-extra' && <div className="solution-action">
          <div className="solution-action-copy"><Plus size={17} /><span><b>{language === 'fi' ? 'Lisää kiireellinen käynti' : 'Add urgent visit'}</b>{language === 'fi' ? 'Valitse Mosaic Studio, huominen päivä ja klo 08–16.' : 'Choose Mosaic Studio, tomorrow, and a time between 08:00 and 16:00.'}</span></div>
          <button className="primary-button" onClick={onCreate}>{language === 'fi' ? 'Luo vuoro' : 'Create shift'}<Plus size={15} /></button>
        </div>}

        {state.id === 'linden-reschedule' && target && <div className="solution-action">
          <div className="solution-action-copy"><Clock3 size={17} /><span><b>{language === 'fi' ? 'Siirrä vuoro' : 'Move shift'}</b>{language === 'fi' ? 'Muuta alkamis- ja päättymisaika samalle päivälle klo 18–20.' : 'Move the start and end to the same day between 18:00 and 20:00.'}</span></div>
          <button className="primary-button" onClick={() => onEdit(target)}>{language === 'fi' ? 'Muokkaa aikaa' : 'Edit time'}<Pencil size={15} /></button>
        </div>}
      </>}

      {pendingCover && <div className="cover-panel scenario-cover-panel">
        <div className="cover-panel-heading">
          <div className="cover-icon"><Users size={18} /></div>
          <div><strong>{language === 'fi' ? 'Valitse tarkistettu sijainen' : 'Choose a checked replacement'}</strong><p>{language === 'fi' ? 'Ehdokkaat on tarkistettu osoitetun vuoron tietoihin.' : 'Candidates are checked against this shift.'}</p></div>
          <button className="quiet-icon" onClick={onDismissCover} aria-label={language === 'fi' ? 'Sulje' : 'Close'}><X size={16} /></button>
        </div>
        {target && <WorkerDecisionData
          compact
          language={language}
          workers={workers.filter(worker => pendingCover.candidates.some(candidate => candidate.id === worker.id))}
          shifts={shifts}
          availability={availability}
          startsAt={new Date(target.startsAt)}
          endsAt={new Date(target.endsAt)}
          requiredSkills={[definition.requiredSkill]}
          ignoredShiftId={target.id}
          onSelect={onCover}
        />}
      </div>}

      <button className="text-button solution-all" onClick={onAllShifts}>{language === 'fi' ? 'Avaa koko työvuoroluettelo' : 'Open the full shift list'}<ArrowRight size={14} /></button>
    </section>
    <aside className="panel solution-help">
      <ShieldCheck size={19} />
      <h3>{language === 'fi' ? 'Ratkaisu tarkistetaan' : 'The solution is checked'}</h3>
      <p>{language === 'fi' ? 'Palvelin hyväksyy tallennuksen, ja tämä näkymä tunnistaa skenaarion ehdot automaattisesti.' : 'The server validates the save, then this view checks every scenario condition automatically.'}</p>
    </aside>
  </div>
}

function ShiftSummary({ shift, language }: { shift: Shift; language: Language }) {
  return <article className="target-shift">
    <div className="target-shift-date"><b>{formatDay(shift.startsAt, language, { day: '2-digit' })}</b><span>{formatDay(shift.startsAt, language, { month: 'short' })}</span></div>
    <div><h3>{shift.siteName}</h3><p>{shift.workerName} · {formatTime(shift.startsAt)}–{formatTime(shift.endsAt)}</p><small>{shift.siteAddress}</small></div>
  </article>
}

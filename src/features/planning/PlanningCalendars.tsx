import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Users } from 'lucide-react'
import type { AvailabilityEntry, Shift, Site, Worker } from '../../types'
import { displaySkill, formatDay, formatTime, type Language } from '../../i18n'
import { shiftsInWeek, startOfWeek, workerWeekLoad } from './planningData'

type Props = {
  language: Language
  shifts: Shift[]
  sites: Site[]
  workers: Worker[]
  availability: AvailabilityEntry[]
  onShift: (shift: Shift) => void
}

export function PlanningCalendars({ language, shifts, sites, workers, availability, onShift }: Props) {
  const initialDate = useMemo(() => {
    const next = shifts.find(shift => new Date(shift.startsAt).getTime() >= Date.now()) ?? shifts[0]
    return startOfWeek(next?.startsAt ?? new Date())
  }, [shifts])
  const [week, setWeek] = useState(initialDate)
  const [view, setView] = useState<'site' | 'worker'>('site')
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(week)
    day.setDate(day.getDate() + index)
    return day
  })
  const visibleShifts = shiftsInWeek(shifts, week)
  const weekEnd = new Date(week)
  weekEnd.setDate(weekEnd.getDate() + 6)

  function moveWeek(direction: number) {
    const next = new Date(week)
    next.setDate(next.getDate() + direction * 7)
    setWeek(next)
  }

  const rows = view === 'site'
    ? sites.map(site => ({ id: site.id, name: site.name, detail: site.requiredSkills.map(skill => displaySkill(skill, language)).join(' · ') }))
    : workers.map(worker => {
      const load = workerWeekLoad(worker.id, shifts, week)
      return {
        id: worker.id,
        name: worker.name,
        detail: `${load.count} ${language === 'fi' ? 'vuoroa' : 'shifts'} · ${load.hours} h · ${worker.skills.map(skill => displaySkill(skill, language)).join(', ')}`,
      }
    })

  return <section className="planning-calendar panel">
    <div className="calendar-toolbar">
      <div className="calendar-view-switch" role="group" aria-label={language === 'fi' ? 'Kalenterinäkymä' : 'Calendar view'}>
        <button className={view === 'site' ? 'active' : ''} onClick={() => setView('site')} title={language === 'fi' ? 'Ryhmittelee oikeat vuorot siivouskohteen mukaan' : 'Group real shifts by cleaning site'}><MapPin size={15} />{language === 'fi' ? 'Kohdekalenterit' : 'Site calendars'}</button>
        <button className={view === 'worker' ? 'active' : ''} onClick={() => setView('worker')} title={language === 'fi' ? 'Ryhmittelee vuorot työntekijän mukaan ja näyttää viikkotunnit' : 'Group shifts by worker and show weekly hours'}><Users size={15} />{language === 'fi' ? 'Työntekijäkalenterit' : 'Worker calendars'}</button>
      </div>
      <div className="calendar-week-picker">
        <button className="quiet-icon" onClick={() => moveWeek(-1)} aria-label={language === 'fi' ? 'Edellinen viikko' : 'Previous week'}><ChevronLeft size={17} /></button>
        <span><CalendarDays size={15} />{formatDay(week.toISOString(), language, { day: 'numeric', month: 'short' })}–{formatDay(weekEnd.toISOString(), language, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <button className="quiet-icon" onClick={() => moveWeek(1)} aria-label={language === 'fi' ? 'Seuraava viikko' : 'Next week'}><ChevronRight size={17} /></button>
      </div>
    </div>

    <div className="weekly-calendar-scroll">
      <div className="weekly-calendar">
        <div className="calendar-corner">{view === 'site'
          ? (language === 'fi' ? 'Kohde ja vaatimus' : 'Site and requirement')
          : (language === 'fi' ? 'Työntekijä, viikko ja osaaminen' : 'Worker, week and skills')}</div>
        {days.map(day => <div className={`calendar-day ${day.toDateString() === new Date().toDateString() ? 'today' : ''}`} key={day.toISOString()}>
          <span>{formatDay(day.toISOString(), language, { weekday: 'short' })}</span><b>{formatDay(day.toISOString(), language, { day: 'numeric' })}</b>
        </div>)}
        {rows.map(row => <CalendarRow
          key={row.id} row={row} view={view} days={days} shifts={visibleShifts} language={language}
          onShift={onShift}
        />)}
      </div>
    </div>

    <div className="calendar-fairness">
      <div className="calendar-fairness-head"><Clock3 size={16} /><div><b>{language === 'fi' ? 'Viikon tasapuolisuus' : 'Weekly fairness'}</b><span>{language === 'fi' ? 'Näkyvän viikon suunnitellut vuorot ja tunnit.' : 'Scheduled shifts and hours in the visible week.'}</span></div></div>
      <div className="workload-chips">
        {workers.map(worker => {
          const load = workerWeekLoad(worker.id, shifts, week)
          const unavailable = availability.some(entry => entry.workerId === worker.id && !entry.isAvailable &&
            new Date(entry.startsAt) < new Date(week.getTime() + 7 * 86400000) && new Date(entry.endsAt) > week)
          return <button key={worker.id} className={unavailable ? 'unavailable' : ''} onClick={() => setView('worker')}>
            <span>{worker.name}</span><b>{load.count} · {load.hours} h</b>
            <small>{unavailable ? (language === 'fi' ? 'Poissaoloja' : 'Unavailability') : (language === 'fi' ? 'Saatavuus tarkistettu' : 'Availability checked')}</small>
          </button>
        })}
      </div>
    </div>
  </section>
}

function CalendarRow({ row, view, days, shifts, language, onShift }: {
  row: { id: string; name: string; detail: string }
  view: 'site' | 'worker'
  days: Date[]
  shifts: Shift[]
  language: Language
  onShift: (shift: Shift) => void
}) {
  return <>
    <div className="calendar-row-label"><b>{row.name}</b><small>{row.detail}</small></div>
    {days.map(day => {
      const dayShifts = shifts.filter(shift =>
        new Date(shift.startsAt).toDateString() === day.toDateString() &&
        (view === 'site' ? shift.siteId === row.id : shift.workerId === row.id),
      )
      return <div className="calendar-cell" key={`${row.id}-${day.toISOString()}`}>
        {dayShifts.map(shift => <button
          className={`calendar-shift status-${shift.status}`} key={shift.id}
          onClick={() => onShift(shift)}
          title={language === 'fi'
            ? `Avaa ${shift.siteName}, ${shift.workerName}. Esihenkilö voi muokata vuoroa tästä.`
            : `Open ${shift.siteName}, ${shift.workerName}. Managers can edit the shift here.`}
        >
          <b>{formatTime(shift.startsAt)}–{formatTime(shift.endsAt)}</b>
          <span>{view === 'site' ? shift.workerName : shift.siteName}</span>
        </button>)}
      </div>
    })}
  </>
}

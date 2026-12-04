import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Filter, MapPin, Users } from 'lucide-react'
import type { AvailabilityEntry, Shift, Site, Worker } from '../../types'
import { formatDay, formatTime, formatTimeRange, type Language } from '../../i18n'
import { startOfWeek, workerWeekLoad } from './planningData'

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
  const [cursor, setCursor] = useState(initialDate)
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const [group, setGroup] = useState<'site' | 'worker'>('site')
  const [siteId, setSiteId] = useState('all')
  const [workerId, setWorkerId] = useState('all')

  const visibleShifts = shifts.filter(shift =>
    (siteId === 'all' || shift.siteId === siteId) &&
    (workerId === 'all' || shift.workerId === workerId) &&
    shift.status !== 'cancelled',
  )
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(cursor, index))
  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const monthGridStart = startOfWeek(monthStart)
  const monthDays = Array.from({ length: 42 }, (_, index) => addDays(monthGridStart, index))
  const periodEnd = period === 'week' ? addDays(cursor, 6) : new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0)

  function move(direction: number) {
    const next = new Date(cursor)
    if (period === 'week')
      next.setDate(next.getDate() + direction * 7)
    else
      next.setMonth(next.getMonth() + direction, 1)
    setCursor(next)
  }

  const rows = group === 'site'
    ? sites.filter(site => siteId === 'all' || site.id === siteId).map(site => ({
      id: site.id,
      name: site.name,
      detail: site.area,
    }))
    : workers.filter(worker => workerId === 'all' || worker.id === workerId).map(worker => {
      const load = workerWeekLoad(worker.id, shifts, cursor)
      return {
        id: worker.id,
        name: worker.name,
        detail: `${load.count} ${language === 'fi' ? 'vuoroa' : 'shifts'} · ${load.hours} h`,
      }
    })

  return <section className="planning-calendar panel">
    <div className="calendar-toolbar">
      <div className="calendar-period-switch" role="group" aria-label={language === 'fi' ? 'Kalenterijakso' : 'Calendar period'}>
        <button className={period === 'week' ? 'active' : ''} onClick={() => setPeriod('week')}>{language === 'fi' ? 'Viikko' : 'Week'}</button>
        <button className={period === 'month' ? 'active' : ''} onClick={() => setPeriod('month')}>{language === 'fi' ? 'Kuukausi' : 'Month'}</button>
      </div>
      <div className="calendar-view-switch" role="group" aria-label={language === 'fi' ? 'Ryhmittely' : 'Group calendar by'}>
        <button className={group === 'site' ? 'active' : ''} onClick={() => setGroup('site')}><MapPin size={15} />{language === 'fi' ? 'Kohde' : 'Site'}</button>
        <button className={group === 'worker' ? 'active' : ''} onClick={() => setGroup('worker')}><Users size={15} />{language === 'fi' ? 'Työntekijä' : 'Worker'}</button>
      </div>
      <div className="calendar-week-picker">
        <button className="quiet-icon" onClick={() => move(-1)} aria-label={language === 'fi' ? 'Edellinen' : 'Previous'}><ChevronLeft size={17} /></button>
        <span><CalendarDays size={15} />{period === 'week'
          ? `${formatDay(cursor.toISOString(), language, { day: 'numeric', month: 'short' })}–${formatDay(periodEnd.toISOString(), language, { day: 'numeric', month: 'short', year: 'numeric' })}`
          : formatDay(cursor.toISOString(), language, { month: 'long', year: 'numeric' })}</span>
        <button className="quiet-icon" onClick={() => move(1)} aria-label={language === 'fi' ? 'Seuraava' : 'Next'}><ChevronRight size={17} /></button>
      </div>
    </div>

    <div className="calendar-filters">
      <span><Filter size={14} />{language === 'fi' ? 'Suodata' : 'Filter'}</span>
      <label>{language === 'fi' ? 'Kohde' : 'Site'}<select value={siteId} onChange={event => setSiteId(event.target.value)}>
        <option value="all">{language === 'fi' ? 'Kaikki kohteet' : 'All sites'}</option>
        {sites.map(site => <option key={site.id} value={site.id}>{site.name}</option>)}
      </select></label>
      <label>{language === 'fi' ? 'Työntekijä' : 'Worker'}<select value={workerId} onChange={event => setWorkerId(event.target.value)}>
        <option value="all">{language === 'fi' ? 'Kaikki työntekijät' : 'All workers'}</option>
        {workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}
      </select></label>
    </div>

    {period === 'week' ? <div className="weekly-calendar-scroll">
      <div className="weekly-calendar">
        <div className="calendar-corner">{group === 'site' ? (language === 'fi' ? 'Kohde ja vaatimus' : 'Site and requirement') : (language === 'fi' ? 'Työntekijä ja kuorma' : 'Worker and load')}</div>
        {weekDays.map(day => <div className={`calendar-day ${sameDay(day, new Date()) ? 'today' : ''}`} key={day.toISOString()}>
          <span>{formatDay(day.toISOString(), language, { weekday: 'short' })}</span><b>{formatDay(day.toISOString(), language, { day: 'numeric' })}</b>
        </div>)}
        {rows.map(row => <CalendarRow key={row.id} row={row} group={group} days={weekDays} shifts={visibleShifts} language={language} onShift={onShift} />)}
      </div>
    </div> : <div className="month-calendar">
      {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(day => <div className="month-weekday" key={day}>
        {formatDay(addDays(startOfWeek(new Date(2024, 0, 1)), ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(day)).toISOString(), language, { weekday: 'short' })}
      </div>)}
      {monthDays.map(day => <div className={`month-day ${day.getMonth() !== cursor.getMonth() ? 'outside' : ''} ${sameDay(day, new Date()) ? 'today' : ''}`} key={day.toISOString()}>
        <span className="month-date">{day.getDate()}</span>
        <div className="month-shifts">{visibleShifts.filter(shift => sameDay(new Date(shift.startsAt), day)).slice(0, 5).map(shift =>
          <button className={`month-shift ${shiftClass(shift)}`} key={shift.id} onClick={() => onShift(shift)}>
            <b>{formatTime(shift.startsAt, language)}</b><span>{shift.siteName}</span><small>{shift.kind === 'lunch' ? (language === 'fi' ? 'Lounastauko' : 'Lunch break') : shift.workerName}</small>
          </button>,
        )}</div>
      </div>)}
    </div>}

    <div className="calendar-legend" aria-label={language === 'fi' ? 'Vuoron värit' : 'Shift colours'}>
      <span className="legend-planned"><i />{language === 'fi' ? 'Vahvistettu' : 'Confirmed'}</span>
      <span className="legend-covered"><i />{language === 'fi' ? 'Paikattu poissaolovuoro' : 'Covered absence'}</span>
      <span className="legend-conflict"><i />{language === 'fi' ? 'Ristiriita / sijainen tarvitaan' : 'Conflict / needs cover'}</span>
      <span className="legend-free"><i />{language === 'fi' ? 'Vapaa kapasiteetti' : 'Open capacity'}</span>
    </div>

    <div className="calendar-fairness">
      <div className="calendar-fairness-head"><Clock3 size={16} /><div><b>{language === 'fi' ? 'Viikon tasapuolisuus' : 'Weekly fairness'}</b><span>{language === 'fi' ? 'Suunnitellut vuorot, tunnit ja saatavuus.' : 'Scheduled shifts, hours and availability.'}</span></div></div>
      <div className="workload-chips">
        {workers.map(worker => {
          const load = workerWeekLoad(worker.id, shifts, cursor)
          const unavailable = availability.some(entry => entry.workerId === worker.id && !entry.isAvailable &&
            new Date(entry.startsAt) < addDays(cursor, 7) && new Date(entry.endsAt) > cursor)
          return <button key={worker.id} className={unavailable ? 'unavailable' : ''} onClick={() => { setWorkerId(worker.id); setGroup('worker') }}>
            <span>{worker.name}</span><b>{load.count} · {load.hours} h</b>
            <small>{unavailable ? (language === 'fi' ? 'Poissaolo paikkailtu' : 'Absence covered') : (language === 'fi' ? 'Saatavuus tarkistettu' : 'Availability checked')}</small>
          </button>
        })}
      </div>
    </div>
  </section>
}

function CalendarRow({ row, group, days, shifts, language, onShift }: {
  row: { id: string; name: string; detail: string }
  group: 'site' | 'worker'
  days: Date[]
  shifts: Shift[]
  language: Language
  onShift: (shift: Shift) => void
}) {
  return <>
    <div className="calendar-row-label"><b>{row.name}</b><small>{row.detail}</small></div>
    {days.map(day => {
      const dayShifts = shifts.filter(shift => sameDay(new Date(shift.startsAt), day) &&
        (group === 'site' ? shift.siteId === row.id : shift.workerId === row.id))
      return <div className="calendar-cell" key={`${row.id}-${day.toISOString()}`}>
        {dayShifts.map(shift => <button className={`calendar-shift ${shiftClass(shift)}`} key={shift.id} onClick={() => onShift(shift)}>
          <b>{formatTimeRange(shift.startsAt, shift.endsAt, language)}</b>
          <span>{group === 'site' ? shift.workerName : shift.siteName}</span>
          {shift.travelMinutesFromPrevious > 0 && shift.kind === 'work' && <small>{shift.travelMinutesFromPrevious} min · {shift.travelKmFromPrevious} km</small>}
          {shift.note?.toLowerCase().includes('cover') && <small>{language === 'fi' ? 'Paikattu poissaolo' : 'Covered absence'}</small>}
        </button>)}
        {!dayShifts.length && group === 'worker' && <span className="open-capacity">{language === 'fi' ? 'Vapaa' : 'Open'}</span>}
      </div>
    })}
  </>
}

function shiftClass(shift: Shift) {
  if (shift.kind === 'lunch') return 'status-lunch'
  if (shift.status === 'proposed') return 'status-proposed'
  if (shift.status === 'needs-cover' || shift.status === 'conflict') return 'status-conflict'
  if (shift.note?.toLowerCase().includes('cover')) return 'status-covered'
  return `status-${shift.status}`
}

function addDays(value: Date, days: number) {
  const result = new Date(value)
  result.setDate(result.getDate() + days)
  return result
}

function sameDay(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate()
}

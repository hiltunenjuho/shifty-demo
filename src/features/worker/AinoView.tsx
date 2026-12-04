import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarClock, CheckCircle2, Clock3, ListChecks, MapPin, Send } from 'lucide-react'
import type { Shift } from '../../types'
import { formatDay, formatTime, type Language } from '../../i18n'

type Props = {
  language: Language
  shifts: Shift[]
  workerName: string
  onClock: (shift: Shift, action: 'start' | 'stop') => void
  onChecklist: (shift: Shift, itemId: string, done: boolean) => void
  onManager: () => void
  onRequest: (value: {
    type: 'shift-swap' | 'leave'
    shiftId: string | null
    startsAt: string | null
    endsAt: string | null
    note: string
  }) => Promise<void>
  canSwitchRole: boolean
}

export function AinoView({ language, shifts, workerName, onClock, onChecklist, onManager, onRequest, canSwitchRole }: Props) {
  const [requestType, setRequestType] = useState<'shift-swap' | 'leave'>('shift-swap')
  const [sending, setSending] = useState(false)
  const [requestError, setRequestError] = useState('')
  const ownShifts = shifts.filter(shift => shift.workerName === workerName && shift.status !== 'cancelled')
  const next = ownShifts.find(shift => !['completed', 'cancelled'].includes(shift.status))

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setSending(true)
    setRequestError('')
    try {
      const startsAt = form.get('leaveStart') ? new Date(`${form.get('leaveStart')}T00:00:00`).toISOString() : null
      const endsAt = form.get('leaveEnd') ? new Date(`${form.get('leaveEnd')}T23:59:59`).toISOString() : null
      await onRequest({
        type: requestType,
        shiftId: requestType === 'shift-swap' ? String(form.get('shiftId') || '') || null : null,
        startsAt,
        endsAt,
        note: String(form.get('note') || '').trim(),
      })
      formElement.reset()
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : (language === 'fi' ? 'Pyyntöä ei voitu lähettää.' : 'The request could not be sent.'))
    } finally {
      setSending(false)
    }
  }

  return <section className="aino-workspace" data-tour="aino-main">
    <div className="aino-welcome panel">
      <div><p className="eyebrow small">{language === 'fi' ? 'AINON NÄKYMÄ' : 'AINO’S VIEW'}</p><h2>{language === 'fi' ? `Hei, ${workerName.split(' ')[0]}. Tässä on työpäiväsi.` : `Hi, ${workerName.split(' ')[0]}. Here is your day.`}</h2><p>{language === 'fi' ? 'Näet vain oman vuorosi, kohteen ohjeet ja seuraavan tehtävän.' : 'You only need your shift, site guidance and the next task.'}</p></div>
      {canSwitchRole && <button className="outline-button" onClick={onManager} title={language === 'fi' ? 'Palaa samaan demotyötilaan esihenkilön roolissa' : 'Return to the same demo workspace as manager'}>{language === 'fi' ? 'Esihenkilön näkymä' : 'Manager view'}<ArrowRight size={15} /></button>}
    </div>
    {next ? <article className="panel aino-next-shift">
      <div className="aino-shift-head">
        <div className="aino-date"><span>{formatDay(next.startsAt, language, { weekday: 'short' })}</span><b>{formatDay(next.startsAt, language, { day: '2-digit' })}</b></div>
        <div><p className="eyebrow small">{language === 'fi' ? 'SEURAAVA VUORO' : 'NEXT SHIFT'}</p><h2>{next.siteName}</h2><p><Clock3 size={14} />{formatTime(next.startsAt, language)} – {formatTime(next.endsAt, language)}</p><p><MapPin size={14} />{next.siteAddress}</p></div>
      </div>
      {next.note && <div className="aino-note">{next.note}</div>}
      <div className="aino-checklist">
        <h3><ListChecks size={17} />{language === 'fi' ? 'Kohteen tehtävät' : 'Site checklist'}</h3>
        {next.checklist.map(item => <label className="checklist-line" key={item.id}><input type="checkbox" checked={item.done} onChange={event => onChecklist(next, item.id, event.target.checked)} /><span>{item.title}</span></label>)}
      </div>
      <div className="aino-actions">
        {next.status === 'planned' && <button className="primary-button" onClick={() => onClock(next, 'start')} title={language === 'fi' ? 'Käynnistää työajan kirjaamisen tälle vuorolle' : 'Start recording time for this shift'}><Clock3 size={15} />{language === 'fi' ? 'Aloita vuoro' : 'Clock in'}</button>}
        {next.status === 'in-progress' && <button className="primary-button" onClick={() => onClock(next, 'stop')} title={language === 'fi' ? 'Päättää vuoron ja kirjaa toteutuneen työajan' : 'End the shift and record completed time'}><CheckCircle2 size={15} />{language === 'fi' ? 'Päätä vuoro' : 'Finish shift'}</button>}
      </div>
    </article> : <div className="panel aino-empty"><CheckCircle2 size={26} /><h2>{language === 'fi' ? 'Ei tulevia vuoroja' : 'No upcoming shifts'}</h2><p>{language === 'fi' ? 'Ratkaisu ei ole vielä lisännyt työpäiväänsi uutta vuoroa.' : 'The current solution has not added a new shift to this day.'}</p></div>}
    <section className="panel worker-requests" data-tour="aino-request">
      <div className="worker-request-head">
        <CalendarClock size={20} />
        <div>
          <h2>{language === 'fi' ? 'Lähetä esihenkilölle pyyntö' : 'Send a request to your manager'}</h2>
          <p>{language === 'fi' ? 'Vuoronvaihtoon ilmoita vuoro. Vapaaseen tai poissaoloon valitse päivämäärät. Pyyntö ei muuta kalenteria automaattisesti.' : 'Choose the shift to swap, or dates for leave or absence. Requests do not change the calendar automatically.'}</p>
        </div>
      </div>
      <div className="worker-request-tabs" role="group" aria-label={language === 'fi' ? 'Pyynnön tyyppi' : 'Request type'}>
        <button className={requestType === 'shift-swap' ? 'active' : ''} type="button" onClick={() => setRequestType('shift-swap')}>{language === 'fi' ? 'Vaihda vuoroa' : 'Swap shift'}</button>
        <button className={requestType === 'leave' ? 'active' : ''} type="button" onClick={() => setRequestType('leave')}>{language === 'fi' ? 'Vapaa / poissaolo' : 'Leave / absence'}</button>
      </div>
      <form className="worker-request-form" onSubmit={submitRequest}>
        {requestError && <p className="form-error" role="alert">{requestError}</p>}
        {requestType === 'shift-swap' ? <label>{language === 'fi' ? 'Vaihdettava vuoro' : 'Shift to swap'}
          <select name="shiftId" required defaultValue="">
            <option value="" disabled>{language === 'fi' ? 'Valitse oma vuoro' : 'Choose one of your shifts'}</option>
            {ownShifts.filter(shift => shift.status === 'planned').map(shift =>
              <option value={shift.id} key={shift.id}>{shift.siteName} · {formatDay(shift.startsAt, language, { day: 'numeric', month: 'short' })} · {formatTime(shift.startsAt, language)}</option>)}
          </select>
        </label> : <div className="worker-request-dates">
          <label>{language === 'fi' ? 'Alkaa' : 'Starts'}<input name="leaveStart" type="date" required /></label>
          <label>{language === 'fi' ? 'Päättyy' : 'Ends'}<input name="leaveEnd" type="date" required /></label>
        </div>}
        <label>{language === 'fi' ? 'Lyhyt viesti' : 'Short message'}
          <textarea name="note" maxLength={300} required placeholder={language === 'fi' ? 'Kerro esihenkilölle syy tai ehdotus toiselle päivälle.' : 'Tell your manager why or suggest another day.'} />
        </label>
        <button className="primary-button" type="submit" disabled={sending}><Send size={15} />{sending ? (language === 'fi' ? 'Lähetetään…' : 'Sending…') : (language === 'fi' ? 'Lähetä pyyntö' : 'Send request')}</button>
      </form>
    </section>
  </section>
}

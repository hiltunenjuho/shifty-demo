import { ArrowRight, CheckCircle2, Clock3, ListChecks, MapPin } from 'lucide-react'
import type { Shift } from '../../types'
import { formatDay, formatTime, type Language } from '../../i18n'

type Props = {
  language: Language
  shifts: Shift[]
  workerName: string
  onClock: (shift: Shift, action: 'start' | 'stop') => void
  onChecklist: (shift: Shift, itemId: string, done: boolean) => void
  onManager: () => void
}

export function AinoView({ language, shifts, workerName, onClock, onChecklist, onManager }: Props) {
  const ownShifts = shifts.filter(shift => shift.workerName === workerName && shift.status !== 'cancelled')
  const next = ownShifts.find(shift => !['completed', 'cancelled'].includes(shift.status))

  return <section className="aino-workspace">
    <div className="aino-welcome panel">
      <div><p className="eyebrow small">{language === 'fi' ? 'AINON NÄKYMÄ' : 'AINO’S VIEW'}</p><h2>{language === 'fi' ? `Hei, ${workerName.split(' ')[0]}. Tässä on työpäiväsi.` : `Hi, ${workerName.split(' ')[0]}. Here is your day.`}</h2><p>{language === 'fi' ? 'Näet vain oman vuorosi, kohteen ohjeet ja seuraavan tehtävän.' : 'You only need your shift, site guidance and the next task.'}</p></div>
      <button className="outline-button" onClick={onManager}>{language === 'fi' ? 'Takaisin ratkaisuun' : 'Back to solution'}<ArrowRight size={15} /></button>
    </div>
    {next ? <article className="panel aino-next-shift">
      <div className="aino-shift-head">
        <div className="aino-date"><span>{formatDay(next.startsAt, language, { weekday: 'short' })}</span><b>{formatDay(next.startsAt, language, { day: '2-digit' })}</b></div>
        <div><p className="eyebrow small">{language === 'fi' ? 'SEURAAVA VUORO' : 'NEXT SHIFT'}</p><h2>{next.siteName}</h2><p><Clock3 size={14} />{formatTime(next.startsAt)}–{formatTime(next.endsAt)}</p><p><MapPin size={14} />{next.siteAddress}</p></div>
      </div>
      {next.note && <div className="aino-note">{next.note}</div>}
      <div className="aino-checklist">
        <h3><ListChecks size={17} />{language === 'fi' ? 'Kohteen tehtävät' : 'Site checklist'}</h3>
        {next.checklist.map(item => <label className="checklist-line" key={item.id}><input type="checkbox" checked={item.done} onChange={event => onChecklist(next, item.id, event.target.checked)} /><span>{item.title}</span></label>)}
      </div>
      <div className="aino-actions">
        {next.status === 'planned' && <button className="primary-button" onClick={() => onClock(next, 'start')}><Clock3 size={15} />{language === 'fi' ? 'Aloita vuoro' : 'Clock in'}</button>}
        {next.status === 'in-progress' && <button className="primary-button" onClick={() => onClock(next, 'stop')}><CheckCircle2 size={15} />{language === 'fi' ? 'Päätä vuoro' : 'Finish shift'}</button>}
      </div>
    </article> : <div className="panel aino-empty"><CheckCircle2 size={26} /><h2>{language === 'fi' ? 'Ei tulevia vuoroja' : 'No upcoming shifts'}</h2><p>{language === 'fi' ? 'Ratkaisu ei ole vielä lisännyt työpäiväänsi uutta vuoroa.' : 'The current solution has not added a new shift to this day.'}</p></div>}
  </section>
}

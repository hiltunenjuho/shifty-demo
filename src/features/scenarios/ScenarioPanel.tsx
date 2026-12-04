import { useState } from 'react'
import {
  ArrowRight, Bot, CalendarDays, Check, CheckCircle2, ChevronDown, Clock3, Info,
  LoaderCircle, RotateCcw, ShieldAlert, ShieldCheck, Sparkles, Users, X,
} from 'lucide-react'
import type { AvailabilityEntry, Shift, Site, Suggestion, Worker } from '../../types'
import type { Language } from '../../i18n'
import { formatDay, formatTime } from '../../i18n'
import { workerHasOverlap, workerIsAvailable, workerWeekLoad } from '../planning/planningData'
import {
  evaluateScenario,
  getScenario,
  scenarioCatalog,
  type ScenarioId,
  type ScenarioState,
} from './catalog'

type Props = {
  language: Language
  shifts: Shift[]
  sites: Site[]
  workers: Worker[]
  availability: AvailabilityEntry[]
  state: ScenarioState | null
  onSelect: (id: ScenarioId) => void
  onSolve: () => void
  onCalendar: () => void
  onAino: () => void
  onReset: () => void
  onAskAi: () => void
  onAcceptAi: () => void
  onPreviewAi: () => void
  aiProposal: ScenarioAiProposal | null
  aiLoading: boolean
  aiError: string
  compact?: boolean
}

export type ScenarioAiProposal = {
  action: 'reassign-shift' | 'create-shift' | 'move-shift'
  suggestion: Suggestion
  shiftId?: string
  siteId: string
  workerId: string
  startsAt: string
  endsAt: string
  reason: string
}

export function ScenarioCatalogView({ language, onSelect }: Pick<Props, 'language' | 'onSelect'>) {
  return <section className="scenario-catalog" aria-labelledby="scenario-catalog-title">
    <div className="scenario-catalog-heading">
      <p className="eyebrow small">{language === 'fi' ? 'VALITSE HARJOITUS' : 'CHOOSE A PRACTICE'}</p>
      <h2 id="scenario-catalog-title">{language === 'fi' ? 'Mikä tilanne ratkaistaan?' : 'Which situation will you solve?'}</h2>
      <p>{language === 'fi' ? 'Kolme lyhyttä tarinaa. Valitse yksi, seuraa ehtoja ja ratkaise se käsin tai AI:n kanssa.' : 'Three short stories. Choose one, follow the checks and solve it manually or with AI.'}</p>
    </div>
    <div className="scenario-card-grid">
      {scenarioCatalog.map((scenario, index) => <article className="scenario-choice panel" key={scenario.id}>
        <div className="scenario-choice-top"><span>{String(index + 1).padStart(2, '0')}</span><span className={`difficulty difficulty-${scenario.difficulty}`}>{scenario.difficulty === 'easy'
          ? (language === 'fi' ? 'Helppo' : 'Easy')
          : (language === 'fi' ? 'Soveltava' : 'Applied')}</span></div>
        <h3>{scenario.title[language]}</h3>
        <p>{scenario.story[language]}</p>
        <dl><div><dt>{language === 'fi' ? 'Kohde' : 'Site'}</dt><dd>{scenario.siteName}</dd></div><div><dt>{language === 'fi' ? 'Tavoite' : 'Goal'}</dt><dd>{scenario.objective[language]}</dd></div></dl>
        <button
          className="primary-button"
          onClick={() => onSelect(scenario.id)}
          data-tour={index === 0 ? 'scenario-start' : undefined}
          title={language === 'fi' ? 'Avaa tämä tilanne varsinaisessa vuorokalenterissa' : 'Open this situation in the real shift calendar'}
        >
          {language === 'fi' ? 'Aloita skenaario' : 'Start scenario'}<ArrowRight size={15} />
        </button>
      </article>)}
    </div>
  </section>
}

export function ScenarioPanel({
  language, shifts, sites, workers, availability, state, onSelect, onSolve,
  onCalendar, onAino, onReset, onAskAi, onAcceptAi, onPreviewAi, aiProposal, aiLoading, aiError,
}: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  if (!state)
    return <ScenarioCatalogView language={language} onSelect={onSelect} />
  const definition = getScenario(state.id)
  const evaluation = evaluateScenario(state, shifts, workers, availability)
  const progress = state.progress === 'solved' || evaluation.solved ? 'solved' : evaluation.progress
  const summary = <div className="scenario-summary-copy">
    <span className={`scenario-status scenario-status-${progress}`}>
      {progress === 'solved' ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}
      {progress === 'solved'
        ? (language === 'fi' ? 'Ratkaistu' : 'Solved')
        : (language === 'fi' ? 'Käynnissä' : 'In progress')}
    </span>
    <h2>{definition.title[language]}</h2>
    <p>{definition.story[language]}</p>
  </div>
  const checks = <ol className="scenario-checks">
    {evaluation.conditions.map(condition => <li key={condition.id} className={`condition-${condition.state}`}>
      <span className="condition-icon">{condition.state === 'met' ? <Check size={14} /> : condition.state === 'conflict' ? <X size={14} /> : <Clock3 size={14} />}</span>
      <span>{condition.label[language]}</span>
      <b>{condition.state === 'met' ? (language === 'fi' ? 'täyttyy' : 'met')
        : condition.state === 'conflict' ? (language === 'fi' ? 'ristiriita' : 'conflict')
          : (language === 'fi' ? 'odottaa' : 'waiting')}</b>
    </li>)}
  </ol>

  const proposal = aiProposal
    ? <AiProposal
        language={language}
        proposal={aiProposal}
        shifts={shifts}
        sites={sites}
        workers={workers}
        availability={availability}
        onAccept={onAcceptAi}
        onPreview={onPreviewAi}
        onRetry={onAskAi}
        loading={aiLoading}
      />
    : null

  const actions = progress === 'solved'
    ? <button className="primary-button" onClick={onAino}>{language === 'fi' ? 'Näytä vaikutus Ainolle' : 'Show Aino’s view'}<ArrowRight size={15} /></button>
    : <div className="scenario-action-stack">
        <button
          className="primary-button ai-primary-button"
          onClick={onAskAi}
          disabled={aiLoading}
          data-tour="scenario-ai"
          title={language === 'fi'
            ? 'Ratkaisee tilanteen palvelimen tarkistamalla tavalla ja päivittää kalenterin heti'
            : 'Solves the situation with server-validated rules and updates the calendar immediately'}
        >
          {aiLoading ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
          {aiLoading
            ? (language === 'fi' ? 'Ratkaistaan...' : 'Solving...')
            : (language === 'fi' ? 'Ratkaise AI-agentilla' : 'Solve with AI agent')}
        </button>
        <button className="outline-button" onClick={onSolve}>{language === 'fi' ? 'Ratkaise itse' : 'Solve manually'}<ArrowRight size={15} /></button>
      </div>

  return <>
    <aside className={`scenario-rail ${progress === 'solved' ? 'scenario-solved' : ''}`} aria-label={language === 'fi' ? 'Aktiivinen skenaario' : 'Active scenario'}>
      <button className="scenario-mobile-summary" onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen}>
        <div>{summary}</div><span className="scenario-mobile-open"><ChevronDown size={17} />{language === 'fi' ? 'Tilanne' : 'Details'}</span>
      </button>
      <div className="scenario-rail-body">
        <div className="scenario-summary-head">{summary}<button className="quiet-icon" onClick={onReset} aria-label={language === 'fi' ? 'Valitse toinen skenaario' : 'Choose another scenario'}><RotateCcw size={15} /></button></div>
        <div className="scenario-objective"><Info size={15} /><span><b>{language === 'fi' ? 'Tavoite' : 'Objective'}</b>{definition.objective[language]}</span></div>
        <div className="scenario-window"><Clock3 size={14} /><span>{definition.window[language]}</span></div>
        {checks}
        <div className="scenario-preview"><Users size={15} /><span><b>{language === 'fi' ? 'Vaikutus Ainoon' : 'Effect on Aino'}</b>{definition.preview[language]}</span></div>
        {aiError && <div className="scenario-ai-error" role="alert">
          <ShieldAlert size={17} />
          <div><b>{language === 'fi' ? 'Ratkaisua ei voitu viimeistellä' : 'The solution could not be completed'}</b>
            <p>{aiError}</p>
            <button className="text-button" onClick={onCalendar}>{language === 'fi' ? 'Ratkaise kalenterissa' : 'Solve in the calendar'}<ArrowRight size={14} /></button>
          </div>
        </div>}
        {proposal}
        <div className="scenario-actions">
          {!aiProposal && actions}
          {progress !== 'solved' && <button className="text-button scenario-reset" onClick={onReset} title={language === 'fi' ? 'Palaa skenaariovalintaan' : 'Return to scenario selection'}><RotateCcw size={13} />{language === 'fi' ? 'Aloita alusta' : 'Start over'}</button>}
        </div>
      </div>
    </aside>
    {drawerOpen && <div className="scenario-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
      <section className="scenario-drawer" role="dialog" aria-modal="true" aria-label={language === 'fi' ? 'Skenaarion tilanne' : 'Scenario status'} onClick={event => event.stopPropagation()}>
        <button className="quiet-icon drawer-close" onClick={() => setDrawerOpen(false)} aria-label={language === 'fi' ? 'Sulje' : 'Close'}><X size={17} /></button>
        {summary}
        <div className="scenario-objective"><Info size={15} /><span><b>{language === 'fi' ? 'Tavoite' : 'Objective'}</b>{definition.objective[language]}</span></div>
        <div className="scenario-window"><Clock3 size={14} /><span>{definition.window[language]}</span></div>
        {checks}
        {aiError && <div className="scenario-ai-error" role="alert"><ShieldAlert size={17} /><div><b>{language === 'fi' ? 'AI ei vastannut' : 'AI did not respond'}</b><p>{aiError}</p></div></div>}
        {proposal}
        <div className="scenario-actions">
          {!aiProposal && actions}
          {!aiProposal && <button className="outline-button" onClick={() => { setDrawerOpen(false); onCalendar() }}>{language === 'fi' ? 'Avaa kalenterit' : 'Open calendars'}</button>}
        </div>
      </section>
    </div>}
  </>
}

function AiProposal({
  language, proposal, shifts, sites, workers, availability, onAccept, onPreview, onRetry, loading,
}: {
  language: Language
  proposal: ScenarioAiProposal
  shifts: Shift[]
  sites: Site[]
  workers: Worker[]
  availability: AvailabilityEntry[]
  onAccept: () => void
  onPreview: () => void
  onRetry: () => void
  loading: boolean
}) {
  const worker = workers.find(item => item.id === proposal.workerId)
  const site = sites.find(item => item.id === proposal.siteId)
  const startsAt = new Date(proposal.startsAt)
  const endsAt = new Date(proposal.endsAt)
  const duration = (endsAt.getTime() - startsAt.getTime()) / 3600000
  const ignoredShiftId = proposal.action === 'create-shift' ? undefined : proposal.shiftId
  const before = workerWeekLoad(proposal.workerId, shifts, startsAt)
  const target = proposal.shiftId ? shifts.find(item => item.id === proposal.shiftId) : undefined
  const addsShift = proposal.action !== 'move-shift' || target?.workerId !== proposal.workerId
  const hasWorker = Boolean(worker && site)
  const available = workerIsAvailable(proposal.workerId, startsAt, endsAt, availability)
  const noOverlap = !workerHasOverlap(proposal.workerId, startsAt, endsAt, shifts, ignoredShiftId)
  const checks = [
    [hasWorker, language === 'fi' ? 'Tiimiläinen ja kohde' : 'Worker and site'],
    [available, language === 'fi' ? 'Saatavuus' : 'Availability'],
    [noOverlap, language === 'fi' ? 'Ei päällekkäisyyksiä' : 'No overlaps'],
  ] as const
  const actionLabel = proposal.action === 'reassign-shift'
    ? (language === 'fi' ? 'Vaihda sijainen' : 'Reassign cover')
    : proposal.action === 'create-shift'
      ? (language === 'fi' ? 'Luo uusi vuoro' : 'Create shift')
      : (language === 'fi' ? 'Siirrä vuoro' : 'Move shift')

  return <section className="scenario-ai-card" aria-label={language === 'fi' ? 'AI:n ratkaisuehdotus' : 'AI solution proposal'}>
    <div className="scenario-ai-card-head">
      <span><Bot size={17} /></span>
      <div><b>{actionLabel}</b><small><ShieldCheck size={12} />{language === 'fi' ? 'Palvelin tarkistanut ehdot' : 'Conditions checked by the server'}</small></div>
      <span className="ai-chip"><Sparkles size={11} />AI</span>
    </div>
    <h3>{site?.name ?? (language === 'fi' ? 'Kohde' : 'Site')}</h3>
    {target && (target.siteId !== proposal.siteId || target.workerId !== proposal.workerId) &&
      <p className="scenario-change-summary"><b>{target.workerName}</b> · {target.siteName} → <b>{worker?.name}</b> · {site?.name}</p>}
    <p className="scenario-ai-assignment">
      <b>{worker?.name ?? (language === 'fi' ? 'Työntekijä' : 'Worker')}</b>
      <span>{formatDay(proposal.startsAt, language, { weekday: 'short', day: 'numeric', month: 'short' })} · {formatTime(proposal.startsAt, language)} – {formatTime(proposal.endsAt, language)}</span>
    </p>
    <p className="scenario-ai-reason">{proposal.reason}</p>
    <div className="scenario-ai-checks">
      {checks.map(([passed, label]) => <span className={passed ? 'valid' : 'invalid'} key={label}>
        {passed ? <CheckCircle2 size={13} /> : <ShieldAlert size={13} />}{label}
      </span>)}
    </div>
    <div className="scenario-fairness">
      <span>{language === 'fi' ? 'Tasapuolisuusvaikutus' : 'Fairness impact'}</span>
      <strong>{before.count} → {before.count + (addsShift ? 1 : 0)} {language === 'fi' ? 'vuoroa' : 'shifts'}</strong>
      <strong>{before.hours} → {Math.round((before.hours + (addsShift ? duration : 0)) * 10) / 10} h</strong>
    </div>
    <button className="outline-button ai-preview-button" onClick={onPreview}><CalendarDays size={15} />{language === 'fi' ? 'Esikatsele kalenterissa' : 'Preview in calendar'}</button>
    <button className="primary-button ai-accept-button" onClick={onAccept} disabled={loading || checks.some(([passed]) => !passed)}>
      <Check size={15} />{loading ? (language === 'fi' ? 'Hyväksytään...' : 'Approving...') : (language === 'fi' ? 'Hyväksy ratkaisu' : 'Approve solution')}
    </button>
    <button className="text-button ai-retry-button" onClick={onRetry} disabled={loading}><RotateCcw size={13} />{language === 'fi' ? 'Pyydä vaihtoehto' : 'Ask for an alternative'}</button>
  </section>
}

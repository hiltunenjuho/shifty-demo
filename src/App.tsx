import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, ArrowRight, ArrowUp, ArrowUpRight, Bell, CalendarDays, Check,
  CheckCircle2, CircleHelp, Clock3, CloudOff, Command,
  DoorOpen, Download, ExternalLink, FileText, Info, Languages, Leaf, ListChecks,
  LockKeyhole, Menu, Moon, Plus, RotateCcw, Send, ShieldCheck,
  Sparkles, Sun, Users, WandSparkles, X,
} from 'lucide-react'
import { api, ApiError, offlineQueueKey } from './api'
import type {
  ActivityEntry, AuthResponse, AvailabilityEntry, Notice, Shift, ShiftInput, Site, Summary, Suggestion, Worker,
} from './types'
import {
  formatDay, formatTime, formatTimeRange, initialLanguage, words as translations,
  type Language, type Translation,
} from './i18n'
import { ScenarioCatalogView, ScenarioPanel, type ScenarioAiProposal } from './features/scenarios/ScenarioPanel'
import {
  createScenarioState, evaluateScenario, findScenarioTarget,
  type ScenarioId, type ScenarioState,
} from './features/scenarios/catalog'
import { AinoView } from './features/worker/AinoView'
import { PlanningCalendars } from './features/planning/PlanningCalendars'
import { WorkerDecisionData } from './features/planning/WorkerDecisionData'
import { AppSwitcher } from './AppSwitcher'
type Tab = 'scenario' | 'solution' | 'aino' | 'overview' | 'schedule' | 'team' | 'insights' | 'assistant' | 'activity' | 'inbox'
type Modal = 'shift' | 'worker' | 'site' | 'about' | 'nerds' | 'availability' | 'invite' | 'reset' | 'game' | null
type PendingShift = {
  id: string
  input: ShiftInput
  weeks: number
  siteName: string
  siteAddress: string
  workerName: string
  timeZone?: string
}

const linkSet = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/hiltunenjuho/', icon: ArrowUpRight },
  { label: 'Portfolio', href: 'https://hiltunenjuho.github.io/', icon: ArrowUpRight },
  { label: 'GitHub', href: 'https://github.com/hiltunenjuho', icon: ArrowUpRight },
]
const projectLinks = [
  { label: 'Pharmacy Finder', href: 'https://hiltunenjuho.github.io/nearest-pharmacy-web/' },
  { label: 'Knowdium', href: 'https://hiltunenjuho.github.io/knowdium/' },
]

type TutorialDefinition = { tab: Tab; selector: string; title: string; text: string }

function tutorialSteps(manager: boolean, language: Language): TutorialDefinition[] {
  if (language === 'fi')
    return manager ? [
      { tab: 'overview', selector: 'dashboard-tab', title: 'Aloita Dashboardista', text: 'Näet päivän vuorot, työkuorman ja muutokset yhdessä paikassa.' },
      { tab: 'schedule', selector: 'calendar-tab', title: 'Avaa kalenteri', text: 'Vaihda viikko- ja kuukausinäkymän välillä tai suodata kohteen ja työntekijän mukaan.' },
      { tab: 'schedule', selector: 'new-shift', title: 'Luo vuoro', text: 'Avaa tarkistetun vuoroluonnoksen. Valitse kohde, työntekijä ja aika, niin ristiriidat näkyvät heti.' },
    ] : [
      { tab: 'aino', selector: 'aino-main', title: 'Oma työpäivä', text: 'Näet vain omat vuorosi, tehtävälistasi ja työajan kirjauksen.' },
      { tab: 'aino', selector: 'aino-request', title: 'Lähetä pyyntö', text: 'Pyydä vuoronvaihtoa, vapaapäivää tai poissaoloa ilman, että muiden työntekijöiden tiedot näkyvät.' },
    ]
  return manager ? [
    { tab: 'overview', selector: 'dashboard-tab', title: 'Start on the dashboard', text: 'See today’s shifts, workload and changes in one place.' },
    { tab: 'schedule', selector: 'calendar-tab', title: 'Open calendars', text: 'Switch between week and month views or filter by site and worker.' },
    { tab: 'schedule', selector: 'new-shift', title: 'Create a shift', text: 'Opens the checked shift form. Choose a site, worker and time to see conflicts immediately.' },
  ] : [
    { tab: 'aino', selector: 'aino-main', title: 'Your own workday', text: 'Only your own shifts, checklist and time entry are shown here.' },
    { tab: 'aino', selector: 'aino-request', title: 'Send a request', text: 'Request a shift swap, leave or absence without seeing other workers’ information.' },
  ]
}

function initialTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readQueue(username: string): PendingShift[] {
  try {
    const key = `${offlineQueueKey}:${username.toLowerCase()}`
    const saved: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    if (!Array.isArray(saved))
      throw new Error('Invalid offline draft data.')
    let migrated = false
    const drafts = saved.map(item => {
      if (typeof item === 'object' && item !== null && 'input' in item) {
        const draft = item as PendingShift
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(draft.id))
          return draft
        migrated = true
        return { ...draft, id: crypto.randomUUID() }
      }
      migrated = true
      return {
        id: crypto.randomUUID(),
        input: item as ShiftInput,
        weeks: 1,
        siteName: '',
        siteAddress: '',
        workerName: '',
      }
    })
    if (migrated)
      localStorage.setItem(key, JSON.stringify(drafts))
    return drafts
  } catch (reason) {
    throw new Error('Offline drafts could not be read. They have not been deleted.', { cause: reason })
  }
}

function pendingRows(draft: PendingShift): Shift[] {
  return Array.from({ length: draft.weeks }, (_, index) => {
    const startsAt = new Date(draft.input.startsAt)
    const endsAt = new Date(draft.input.endsAt)
    startsAt.setDate(startsAt.getDate() + index * 7)
    endsAt.setDate(endsAt.getDate() + index * 7)
    return {
      id: `${draft.id}-${index}`,
      workerId: draft.input.workerId,
      workerName: draft.workerName,
      siteId: draft.input.siteId,
      siteName: draft.siteName,
      siteAddress: draft.siteAddress,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      status: 'pending',
      note: draft.input.note,
      checklist: [],
      recurrenceGroup: null,
      clockedInAt: null,
      clockedOutAt: null,
      pending: true,
      draftId: draft.id,
      kind: 'work',
      siteArea: '',
      travelMinutesFromPrevious: 0,
      travelKmFromPrevious: 0,
    }
  })
}

function localDateValue() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function localDateTimeValue(value: string) {
  const date = new Date(value)
  return {
    date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
  }
}

function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem('shifty-language')
    return stored === 'fi' || stored === 'en' ? stored : initialLanguage()
  })
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const stored = localStorage.getItem('shifty-theme')
    return stored === 'dark' || stored === 'light' ? stored : initialTheme()
  })
  const [auth, setAuth] = useState<AuthResponse | null>(() => {
    try {
      const saved = sessionStorage.getItem('shifty-session')
      return saved ? JSON.parse(saved) as AuthResponse : null
    } catch {
      return null
    }
  })
  const [tab, setTab] = useState<Tab>('overview')
  const [modal, setModal] = useState<Modal>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installDismissed, setInstallDismissed] = useState(false)
  const [mobileInstallHint, setMobileInstallHint] = useState(() =>
    window.matchMedia('(max-width: 700px)').matches && !window.matchMedia('(display-mode: standalone)').matches)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [syncingDrafts, setSyncingDrafts] = useState(false)
  const [syncVersion, setSyncVersion] = useState(0)
  const [authLoading, setAuthLoading] = useState(false)
  const [showAuthOverlay, setShowAuthOverlay] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [workers, setWorkers] = useState<Worker[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([])
  const [notifications, setNotifications] = useState<Notice[]>([])
  const [gameNotice, setGameNotice] = useState<Notice | null>(null)
  const [activity, setActivity] = useState<ActivityEntry[]>([])
  const [analytics, setAnalytics] = useState<Awaited<ReturnType<typeof api.analytics>> | null>(null)
  const [pendingCover, setPendingCover] = useState<{ shiftId: string; candidates: Array<{ id: string; name: string }> } | null>(null)
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'assistant' | 'user'; text: string }>>([])
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [scenarioAiProposal, setScenarioAiProposal] = useState<ScenarioAiProposal | null>(null)
  const [scenarioAiLoading, setScenarioAiLoading] = useState(false)
  const [scenarioAiError, setScenarioAiError] = useState('')
  const [previewSource, setPreviewSource] = useState<'assistant' | 'scenario' | null>(null)
  const [tutorialStep, setTutorialStep] = useState<number | null>(null)
  const [scenario, setScenario] = useState<ScenarioState | null>(null)
  const languageRef = useRef(language)
  const syncInProgress = useRef(false)
  const authRef = useRef(auth)
  const authLoadingDialogRef = useRef<HTMLElement>(null)
  languageRef.current = language
  authRef.current = auth
  const t: Translation = key => translations[language][key]
  const manager = auth?.role === 'Manager'
  const inboxNotices = gameNotice ? [gameNotice, ...notifications.filter(item => item.id !== gameNotice.id)] : notifications
  const unreadCount = inboxNotices.filter(item => !item.read).length

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.lang = language
    localStorage.setItem('shifty-theme', theme)
    localStorage.setItem('shifty-language', language)
  }, [theme, language])

  useEffect(() => {
    if (!authLoading) {
      setShowAuthOverlay(false)
      return
    }
    const timer = window.setTimeout(() => setShowAuthOverlay(true), 500)
    return () => window.clearTimeout(timer)
  }, [authLoading])

  useEffect(() => {
    if (!showAuthOverlay)
      return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    authLoadingDialogRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [showAuthOverlay])

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    const onInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onInstall)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beforeinstallprompt', onInstall)
    }
  }, [])

  const refresh = useCallback(async (token: string, username: string) => {
    setLoading(true)
    setError('')
    try {
      const workerRole = authRef.current?.role === 'Worker'
      const [nextWorkers, nextSites, nextShifts, nextSummary, nextAvailability, nextNotifications, nextActivity, nextAnalytics] =
        await Promise.all([
          api.workers(token),
          api.sites(token),
          api.shifts(token),
          workerRole ? Promise.resolve(null) : api.summary(token),
          api.availability(token),
          workerRole ? Promise.resolve([]) : api.notifications(token),
          workerRole ? Promise.resolve([]) : api.activity(token),
          workerRole ? Promise.resolve(null) : api.analytics(token),
        ])
      if (authRef.current?.token !== token)
        return
      setWorkers(nextWorkers)
      setSites(nextSites)
      const localDrafts = readQueue(username)
      setShifts([...nextShifts, ...localDrafts.flatMap(pendingRows)]
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()))
      setSummary(nextSummary)
      setAvailability(nextAvailability)
      setNotifications(nextNotifications)
      setActivity(nextActivity)
      setAnalytics(nextAnalytics)
    } catch (reason) {
      if (authRef.current?.token !== token)
        return
      if (reason instanceof ApiError && reason.status === 401) {
        sessionStorage.removeItem('shifty-session')
        setAuth(null)
        setError(languageRef.current === 'fi' ? 'Istunto vanheni. Kirjaudu uudelleen.' : 'Your session expired. Please sign in again.')
        return
      }
      try {
        const localDrafts = readQueue(username).flatMap(pendingRows)
        if (localDrafts.length)
          setShifts(previous => [...previous.filter(item => !item.pending), ...localDrafts]
            .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()))
        setError(reason instanceof Error ? reason.message : 'Could not load the workspace.')
      } catch (queueError) {
        setError(queueError instanceof Error ? queueError.message : 'Could not read offline drafts.')
      }
    } finally {
      if (authRef.current?.token === token) {
        setLoading(false)
        setAuthLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (auth)
      void refresh(auth.token, auth.username)
  }, [auth, refresh])

  useEffect(() => {
    if (auth && !sessionStorage.getItem(`shifty-tutorial:${auth.role}`)) {
      setTab(auth.role === 'Worker' ? 'aino' : 'overview')
      setTutorialStep(0)
    }
  }, [auth])

  useEffect(() => {
    if (!auth?.isDemo) {
      setScenario(null)
      return
    }
    const saved = sessionStorage.getItem(`shifty-scenario:${auth.username}`)
    if (saved) {
      try {
        setScenario(JSON.parse(saved) as ScenarioState)
      } catch {
        sessionStorage.removeItem(`shifty-scenario:${auth.username}`)
      }
    }
  }, [auth])

  useEffect(() => {
    if (!auth?.isDemo)
      return
    const key = `shifty-scenario:${auth.username}`
    if (!scenario) {
      sessionStorage.removeItem(key)
      return
    }
    sessionStorage.setItem(key, JSON.stringify(scenario))
    if (shifts.length && scenario.progress !== 'solved' &&
      evaluateScenario(scenario, shifts, workers, availability).solved) {
      const solved = { ...scenario, progress: 'solved' as const, solvedAt: new Date().toISOString() }
      setScenario(solved)
      sessionStorage.setItem(key, JSON.stringify(solved))
    }
  }, [auth, availability, scenario, shifts, workers])

  useEffect(() => {
    if (!auth || !isOnline || syncInProgress.current)
      return
    const queueKey = `${offlineQueueKey}:${auth.username.toLowerCase()}`
    let queued: PendingShift[]
    try {
      queued = readQueue(auth.username)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not read offline drafts.')
      return
    }
    if (!queued.length)
      return
    let cancelled = false
    const sync = async () => {
      syncInProgress.current = true
      setSyncingDrafts(true)
      setNotice(languageRef.current === 'fi' ? 'Synkronoidaan tallennettuja vuoroluonnoksia…' : 'Syncing your saved shift drafts…')
      let remaining = [...queued]
      let firstError = ''
      for (const draft of queued) {
        try {
          if (draft.weeks > 1)
            await api.createRecurring(auth.token, draft.input, draft.weeks, draft.id, draft.timeZone)
          else
            await api.createShift(auth.token, draft.input, draft.id)
          remaining = readQueue(auth.username).filter(item => item.id !== draft.id)
          localStorage.setItem(queueKey, JSON.stringify(remaining))
        } catch (reason) {
          if (!firstError)
            firstError = reason instanceof Error ? reason.message : 'Sync failed.'
        }
      }
      syncInProgress.current = false
      setSyncingDrafts(false)
      if (cancelled) {
        if (navigator.onLine && authRef.current?.token === auth.token)
          setSyncVersion(version => version + 1)
        return
      }
      await refresh(auth.token, auth.username)
      if (remaining.length) {
        setNotice('')
        setError(`${languageRef.current === 'fi' ? 'Osa luonnoksista ei synkronoitunut. Ne säilyvät laitteella.' : 'Some drafts could not sync. They remain saved on this device.'} ${firstError}`)
      } else {
        setNotice(languageRef.current === 'fi' ? 'Vuoroluonnokset synkronoitu.' : 'Shift drafts synced.')
      }
    }
    void sync()
    return () => { cancelled = true }
  }, [auth, isOnline, refresh, syncVersion])

  function removeDraft(draftId: string) {
    if (!auth || !window.confirm(language === 'fi' ? 'Poistetaanko tämä synkronoimaton luonnos?' : 'Remove this unsynced draft?'))
      return
    try {
      const key = `${offlineQueueKey}:${auth.username.toLowerCase()}`
      localStorage.setItem(key, JSON.stringify(readQueue(auth.username).filter(item => item.id !== draftId)))
      setShifts(items => items.filter(item => item.draftId !== draftId))
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove the offline draft.')
    }
  }

  const upcoming = useMemo(() => shifts.filter(shift => shift.status !== 'cancelled')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()), [shifts])
  const previewSuggestions = previewSource === 'scenario' && scenarioAiProposal
    ? [scenarioAiProposal.suggestion]
    : previewSource === 'assistant' ? suggestions : []
  const calendarShifts = useMemo(() => {
    if (!previewSource || !previewSuggestions.length)
      return upcoming
    const next = upcoming.map(shift => {
      const proposal = previewSuggestions.find(item => item.shiftId === shift.id ||
        (item.planMode === 'cover' && item.siteId === shift.siteId &&
          item.startsAt === shift.startsAt && item.endsAt === shift.endsAt))
      if (!proposal)
        return shift
      const worker = workers.find(item => item.id === proposal.workerId)
      const site = sites.find(item => item.id === proposal.siteId)
      return {
        ...shift,
        workerId: proposal.workerId, workerName: worker?.name ?? shift.workerName,
        siteId: proposal.siteId, siteName: site?.name ?? shift.siteName,
        siteAddress: site?.address ?? shift.siteAddress, siteArea: site?.area ?? shift.siteArea,
        startsAt: proposal.startsAt, endsAt: proposal.endsAt,
        status: 'proposed', note: proposal.reason,
      }
    })
    previewSuggestions.filter(item => !item.shiftId && !item.planMode?.includes('cover')).forEach((proposal, index) => {
      const worker = workers.find(item => item.id === proposal.workerId)
      const site = sites.find(item => item.id === proposal.siteId)
      if (!site)
        return
      next.push({
        id: `proposed-${index}`, workerId: proposal.workerId,
        workerName: worker?.name ?? t('worker'), siteId: proposal.siteId,
        siteName: site.name, siteAddress: site.address, startsAt: proposal.startsAt,
        endsAt: proposal.endsAt, status: 'proposed', note: proposal.reason, checklist: [],
        recurrenceGroup: null, clockedInAt: null, clockedOutAt: null, kind: 'work',
        siteArea: site.area, travelMinutesFromPrevious: 0, travelKmFromPrevious: 0,
      })
    })
    return next.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
  }, [previewSource, previewSuggestions, sites, upcoming, workers, t])

  function signOut() {
    sessionStorage.removeItem('shifty-session')
    setAuth(null)
    setWorkers([])
    setSites([])
    setShifts([])
    setSummary(null)
    setAvailability([])
    setNotifications([])
    setGameNotice(null)
    setActivity([])
    setAnalytics(null)
    setPendingCover(null)
    setAiMessages([])
    setSuggestions([])
    setScenarioAiProposal(null)
    setScenarioAiError('')
    setPreviewSource(null)
    setTutorialStep(null)
    setScenario(null)
    setModal(null)
    setEditingShift(null)
    setError('')
    setNotice('')
    setLoading(false)
    setMenuOpen(false)
    setTab('overview')
  }

  async function saveShift(input: ShiftInput, weeks = 1, editingId?: string) {
    if (!auth)
      return
    setError('')
    if (!isOnline && !editingId) {
      const queueKey = `${offlineQueueKey}:${auth.username.toLowerCase()}`
      const site = sites.find(item => item.id === input.siteId)
      const worker = workers.find(item => item.id === input.workerId)
      const draft: PendingShift = {
        id: crypto.randomUUID(),
        input,
        weeks,
        siteName: site?.name ?? '',
        siteAddress: site?.address ?? '',
        workerName: worker?.name ?? t('unassigned'),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }
      try {
        const queued = [...readQueue(auth.username), draft]
        localStorage.setItem(queueKey, JSON.stringify(queued))
        setShifts(previous => [...previous, ...pendingRows(draft)]
          .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()))
        setNotice(t('shiftQueued'))
        setModal(null)
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Could not save the offline draft.')
      }
      return
    }
    try {
      if (editingId)
        await api.updateShift(auth.token, editingId, input)
      else if (weeks > 1)
        await api.createRecurring(auth.token, input, weeks)
      else
        await api.createShift(auth.token, input)
      await refresh(auth.token, auth.username)
      setNotice(editingId ? t('shiftUpdated') : language === 'fi' ? (weeks > 1 ? `${weeks} viikkovuoroa luotu.` : t('shiftSaved')) : (weeks > 1 ? `${weeks} weekly shifts created.` : t('shiftSaved')))
      setModal(null)
      setEditingShift(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this shift.')
    }
  }

  async function cancelShift(shift: Shift) {
    if (!auth || !window.confirm(t('confirmCancel')))
      return
    try {
      await api.cancelShift(auth.token, shift.id)
      await refresh(auth.token, auth.username)
      setNotice(t('shiftCancelled'))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not cancel this shift.')
    }
  }

  async function reportAbsence(shift: Shift) {
    if (!auth)
      return
    setError('')
    try {
      const result = shift.status === 'needs-cover'
        ? await api.coverCandidates(auth.token, shift.id)
        : await api.markAbsence(auth.token, shift.id)
      setPendingCover({ shiftId: shift.id, candidates: result.candidates })
      if (tab === 'overview')
        setTab('schedule')
      await refresh(auth.token, auth.username)
      setNotice(t('absenceDone'))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not report this absence.')
    }
  }

  async function chooseCover(workerId: string) {
    if (!auth || !pendingCover)
      return
    try {
      await api.reassign(auth.token, pendingCover.shiftId, workerId)
      setPendingCover(null)
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? 'Sijainen lisätty vuoroon.' : 'Replacement assigned to the shift.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not reassign the shift.')
    }
  }

  async function toggleChecklist(shift: Shift, itemId: string, done: boolean) {
    if (!auth)
      return
    try {
      await api.setChecklist(auth.token, shift.id, itemId, done)
      setShifts(items => items.map(item => item.id === shift.id
        ? { ...item, checklist: item.checklist.map(task => task.id === itemId ? { ...task, done } : task) }
        : item))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the checklist.')
    }
  }

  async function clockShift(shift: Shift, action: 'start' | 'stop') {
    if (!auth)
      return
    try {
      await api.clock(auth.token, shift.id, action)
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? (action === 'start' ? 'Vuoro aloitettu.' : 'Vuoro päätetty.') : (action === 'start' ? 'Shift started.' : 'Shift completed.'))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the time entry.')
    }
  }

  async function sendAssistant(message: string) {
    if (!auth || !message.trim())
      return
    setAiMessages(items => [...items, { role: 'user', text: message.trim() }])
    setSuggestions([])
    try {
      const result = await api.plan(auth.token, message.trim())
      setAiMessages(items => [...items, { role: 'assistant', text: result.reply }])
      setSuggestions(result.suggestions)
    } catch (reason) {
      const text = reason instanceof Error ? reason.message : 'The AI assistant could not respond.'
      setAiMessages(items => [...items, { role: 'assistant', text }])
    }
  }

  async function applySuggestions() {
    if (!auth || !suggestions.length)
      return
    try {
      const result = await api.applyPlan(auth.token, suggestions)
      setSuggestions([])
      setPreviewSource(null)
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? `${result.created} ehdotettua vuoroa tallennettu.` : `${result.created} suggested shifts saved.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The suggestions could not be applied.')
    }
  }

  async function addWorker(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!auth)
      return
    const form = new FormData(event.currentTarget)
    try {
      await api.addWorker(auth.token, String(form.get('name') || ''))
      setModal(null)
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? 'Tiimin jäsen lisätty.' : 'Team member added.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add this team member.')
    }
  }

  async function addSite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!auth)
      return
    const form = new FormData(event.currentTarget)
    const checklist = String(form.get('checklist') || '').split('\n').map(item => item.trim()).filter(Boolean)
    try {
      await api.addSite(auth.token, {
        name: String(form.get('name') || ''),
        address: String(form.get('address') || ''),
        visitNotes: String(form.get('visitNotes') || ''),
        checklist,
        area: String(form.get('area') || 'Keskusta'),
        latitude: Number(form.get('latitude') || 60.1699),
        longitude: Number(form.get('longitude') || 24.9384),
      })
      setModal(null)
      await refresh(auth.token, auth.username)
      setNotice(t('siteAdded'))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add this site.')
    }
  }

  async function addAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!auth)
      return
    const form = new FormData(event.currentTarget)
    const start = new Date(String(form.get('date')) + 'T00:00:00')
    const end = new Date(start)
    end.setDate(end.getDate() + 1)
    try {
      await api.addAvailability(auth.token, {
        workerId: String(form.get('workerId')),
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        isAvailable: false,
        label: String(form.get('label') || ''),
      })
      setModal(null)
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? 'Poissaolo merkitty.' : 'Unavailability recorded.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update availability.')
    }
  }

  async function createInvite() {
    if (!auth)
      return
    try {
      const result = await api.invite(auth.token)
      setNotice(`${t('inviteCreated')} ${result.code}`)
      setModal('invite')
      sessionStorage.setItem('shifty-invite-code', result.code)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create an invite.')
    }
  }

  async function resetDemo() {
    if (!auth || !window.confirm(t('confirmReset')))
      return
    try {
      await api.resetDemo(auth.token)
      setModal(null)
      setScenario(null)
      setPendingCover(null)
      await refresh(auth.token, auth.username)
      setTab('overview')
      setNotice(language === 'fi' ? 'Demoympäristö palautettu.' : 'Demo workspace reset.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not reset the demo.')
    }
  }

  async function readNotice(id: string) {
    if (!auth)
      return
    if (id === gameNotice?.id) {
      setGameNotice(item => item ? { ...item, read: true } : item)
      return
    }
    try {
      await api.markNoticeRead(auth.token, id)
      setNotifications(items => items.map(item => item.id === id ? { ...item, read: true } : item))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update notification.')
    }
  }

  async function installApp() {
    if (!installEvent)
      return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
    setInstallDismissed(true)
  }

  function selectTab(next: Tab) {
    setTab(next)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function finishTutorial() {
    if (auth)
      sessionStorage.setItem(`shifty-tutorial:${auth.role}`, 'done')
    setTutorialStep(null)
  }

  function startScenario(id: ScenarioId) {
    setScenario(createScenarioState(id, shifts))
    setScenarioAiProposal(null)
    setScenarioAiError('')
    setModal(null)
    const title = id === 'aino-absence'
      ? (language === 'fi' ? 'Aino tarvitsee sijaisen' : 'Aino needs cover')
      : id === 'mosaic-extra'
        ? (language === 'fi' ? 'Mosaic Studio tarvitsee lisäkäynnin' : 'Mosaic Studio needs an extra visit')
        : (language === 'fi' ? 'Linden Housen aika muuttui' : 'Linden House changed its time')
    setGameNotice({
      id: `game-${id}`,
      title,
      detail: language === 'fi'
        ? 'Uusi Game Mode -tehtävä odottaa. Avaa se ja ratkaise yhdellä AI-ehdotuksella tai kalenterista käsin.'
        : 'A new Game Mode task is waiting. Open it and solve it with one AI suggestion or manually in the calendar.',
      createdAt: new Date().toISOString(),
      read: false,
    })
    selectTab('inbox')
  }

  function resetScenario() {
    setScenario(null)
    setScenarioAiProposal(null)
    setScenarioAiError('')
    selectTab('overview')
  }

  function solveScenario() {
    if (!scenario)
      return
    setScenarioAiProposal(null)
    setScenarioAiError('')
    const target = findScenarioTarget(scenario.id, shifts)
    if (scenario.id === 'aino-absence' && target)
      void reportAbsence(target)
    else if (scenario.id === 'mosaic-extra') {
      setEditingShift(null)
      setModal('shift')
    } else if (scenario.id === 'linden-reschedule' && target) {
      setEditingShift(target)
      setModal('shift')
    }
  }

  async function requestScenarioAi() {
    if (!auth || !scenario)
      return
    setScenarioAiLoading(true)
    setScenarioAiError('')
    setScenarioAiProposal(null)
    try {
      const target = findScenarioTarget(scenario.id, shifts)
      const start = scenario.id === 'mosaic-extra' ? new Date() :
        target ? new Date(target.startsAt) : null
      if (scenario.id !== 'aino-absence' && !start)
        throw new Error(language === 'fi' ? 'Kohdevuoroa ei löytynyt.' : 'The target shift was not found.')
      if (start && scenario.id === 'mosaic-extra') {
        start.setDate(start.getDate() + 1)
        start.setHours(9, 0, 0, 0)
      } else if (start) {
        start.setHours(18, 0, 0, 0)
      }
      const end = start ? new Date(start) : null
      end?.setHours(scenario.id === 'mosaic-extra' ? 11 : 20, 0, 0, 0)
      const result = await api.solveScenario(
        auth.token, scenario.id, start?.toISOString(), end?.toISOString(),
      )
      setScenarioAiProposal({
        action: result.action,
        shiftId: result.shiftId ?? undefined,
        siteId: result.siteId,
        workerId: result.workerId,
        startsAt: result.startsAt,
        endsAt: result.endsAt,
        reason: result.reason,
        suggestion: {
          workerId: result.workerId,
          siteId: result.siteId,
          startsAt: result.startsAt,
          endsAt: result.endsAt,
          reason: result.reason,
          planMode: result.action === 'create-shift' ? 'single' : 'move',
          shiftId: result.shiftId,
          travelKmImprovement: 0,
          travelMinutesImprovement: 0,
          lunchMinutes: 30,
        },
      })
      setNotice(language === 'fi'
        ? `Ratkaisuehdotus on valmis. Esikatsele muutos kalenterissa ennen hyväksyntää. ${result.usedFallback ? 'Sääntömoottori tarkisti ehdotuksen.' : 'Palvelin validoi AI-valinnan.'}`
        : `The proposal is ready. Preview it in the calendar before approval. ${result.usedFallback ? 'The rule engine checked it.' : 'The server validated the AI choice.'}`)
    } catch (reason) {
      setScenarioAiError(reason instanceof Error ? reason.message : (language === 'fi'
        ? 'AI-ratkaisua ei voitu hakea. Voit ratkaista tilanteen suoraan kalenterissa.'
        : 'The AI solution could not be loaded. You can solve the situation directly in the calendar.'))
    } finally {
      setScenarioAiLoading(false)
    }
  }

  async function acceptScenarioAi() {
    if (!auth || !scenario || !scenarioAiProposal)
      return
    setScenarioAiLoading(true)
    setScenarioAiError('')
    try {
      if (scenarioAiProposal.shiftId) {
        const target = shifts.find(item => item.id === scenarioAiProposal.shiftId)
        if (!target)
          throw new Error('The target shift no longer exists.')
        await api.updateShift(auth.token, target.id, {
          siteId: scenarioAiProposal.siteId,
          workerId: scenarioAiProposal.workerId,
          startsAt: scenarioAiProposal.startsAt,
          endsAt: scenarioAiProposal.endsAt,
          note: target.note ?? '',
        })
      } else {
        await api.applyPlan(auth.token, [scenarioAiProposal.suggestion])
      }
      setScenarioAiProposal(null)
      setPreviewSource(null)
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? 'AI-ratkaisu hyväksyttiin ja skenaario tarkistetaan.' : 'AI solution approved. The scenario is being verified.')
    } catch (reason) {
      setScenarioAiError(reason instanceof Error ? reason.message : (language === 'fi'
        ? 'Ratkaisua ei voitu hyväksyä. Kalenteriin ei tehty muutosta.'
        : 'The solution could not be approved. No calendar change was made.'))
    } finally {
      setScenarioAiLoading(false)
    }
  }

  async function switchDemoRole() {
    if (!auth?.isDemo)
      return
    setError('')
    try {
      const next = await api.switchDemoRole(auth.token)
      sessionStorage.setItem('shifty-session', JSON.stringify(next))
      setAuth(next)
      setTab(next.role === 'Worker' ? 'aino' : 'overview')
      setTutorialStep(null)
      setMenuOpen(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not switch demo role.')
    }
  }

  async function sendWorkerRequest(value: {
    type: 'shift-swap' | 'leave'
    shiftId: string | null
    startsAt: string | null
    endsAt: string | null
    note: string
  }) {
    if (!auth)
      return
    setError('')
    await api.workerRequest(auth.token, value)
    setNotice(language === 'fi'
      ? 'Pyyntö lähetettiin esihenkilölle. Kalenteri ei muuttunut vielä.'
      : 'The request was sent to your manager. The calendar has not changed yet.')
  }

  const tutorial = tutorialSteps(manager, language)

  const mainTabs: Array<{ id: Tab; label: string }> = manager
    ? [
      { id: 'overview', label: 'Dashboard' },
      { id: 'schedule', label: language === 'fi' ? 'Kalenterit' : 'Calendars' },
      { id: 'team', label: language === 'fi' ? 'Tiimi' : 'Team' },
      { id: 'insights', label: 'Insights' },
      { id: 'assistant', label: 'AI' },
    ] : [
    { id: 'aino', label: 'Aino' },
  ]

  return (
    <div id="top" className="app-shell">
      <a className="skip-link" href="#main-content">{language === 'fi' ? 'Siirry sisältöön' : 'Skip to content'}</a>
      <header className="topbar">
        <div className="brand">
          <AppSwitcher
            currentApp="shifty"
            labels={{
              open: t('openApps'),
              close: t('closeApps'),
              menu: t('apps'),
              hint: t('tryApps'),
              portfolio: 'Portfolio Website',
              pharmacy: 'Pharmacy Finder',
              knowdium: 'knowdium!',
              shifty: 'shifty',
            }}
            assets={{
              portfolio: '/portfolio-logo.svg',
              pharmacy: '/pharmacy-logo.svg',
              knowdium: '/knowdium-logo.svg',
              knowdiumWordmark: '/Honk-styled-text-transparent-1x-319x81px.png',
              shifty: '/logo.svg',
            }}
            onOpen={() => setMenuOpen(false)}
          />
          <a className="brand-wordmark" href="#top" onClick={() => selectTab(manager ? 'overview' : 'aino')} aria-label={language === 'fi' ? 'Shiftin etusivu' : 'Shifty home'}>
            shifty
          </a>
        </div>
        {auth && <nav className="top-tabs" aria-label={language === 'fi' ? 'Päänavigaatio' : 'Main navigation'}>
          {mainTabs.map(item => (
            <button
              key={item.id}
              className={`top-tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => selectTab(item.id)}
              data-tour={item.id === 'schedule' ? 'calendar-tab' : item.id === 'overview' ? 'dashboard-tab' : undefined}
              title={item.id === 'schedule'
                ? (language === 'fi' ? 'Avaa oikea vuorosuunnittelukalenteri' : 'Open the real shift planning calendar')
                : item.label}
            >
              {item.label}
            </button>
          ))}
        </nav>}
        <div className="top-actions">
          {auth && manager && auth.isDemo && <button className="game-mode-button" onClick={() => setModal('game')} data-tour="game-mode" aria-label="Game Mode">
            <Sparkles size={15} /><span>Game Mode</span>
          </button>}
          {auth && manager && <button className="inbox-button icon-switch" onClick={() => selectTab('inbox')} aria-label={`${t('inbox')}${unreadCount ? `, ${unreadCount}` : ''}`}>
            <Bell size={16} />{unreadCount > 0 && <span className="inbox-badge">{unreadCount}</span>}
          </button>}
          <button className="icon-switch language-switch" onClick={() => setLanguage(language === 'en' ? 'fi' : 'en')} aria-label={language === 'fi' ? 'Switch language to English' : 'Vaihda kieleksi suomi'}>
            <Languages size={16} /><span>{language === 'en' ? 'EN' : 'FI'}</span>
          </button>
          <button className="icon-switch theme-switch" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}>
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          {auth && <div className="menu-anchor">
            <button className={`menu-toggle ${menuOpen ? 'selected' : ''}`} onClick={() => setMenuOpen(open => !open)} aria-label={t('menu')} aria-expanded={menuOpen}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {menuOpen && <div className="dropdown-menu">
              <div className="dropdown-heading">{manager ? t('manager') : `${t('worker')} · Aino Laine`}</div>
              {mainTabs.map(item => <button key={item.id} onClick={() => selectTab(item.id)}>{item.label}</button>)}
              {manager && <>
                <div className="menu-separator" />
                <div className="dropdown-heading">{language === 'fi' ? 'Lisätilat' : 'More demo views'}</div>
                <button onClick={() => selectTab('inbox')}><Bell size={16} />{t('notifications')} {unreadCount > 0 && <span className="menu-count">{unreadCount}</span>}</button>
                <button onClick={() => selectTab('activity')}><Activity size={16} />{t('activity')}</button>
              </>}
              <button onClick={() => { setModal('about'); setMenuOpen(false) }}><CircleHelp size={16} />{t('info')}</button>
              <div className="menu-separator" />
              <div className="dropdown-heading">{language === 'fi' ? 'Kehittäjän linkit' : 'Developer links'}</div>
              {linkSet.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer"><link.icon size={15} />{link.label}</a>)}
              {projectLinks.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer"><ExternalLink size={15} />{link.label}</a>)}
              {auth && <>
                <div className="menu-separator" />
                <button onClick={() => { setTab(manager ? 'overview' : 'aino'); setTutorialStep(0); setMenuOpen(false) }}><CircleHelp size={16} />{language === 'fi' ? 'Avaa opastus' : 'Open tutorial'}</button>
                {manager && (auth.isDemo || auth.username === 'demo') && <button onClick={() => { setModal('reset'); setMenuOpen(false) }}><RotateCcw size={16} />{t('resetDemo')}</button>}
                <button onClick={signOut}><DoorOpen size={16} />{t('signout')}</button>
              </>}
            </div>}
          </div>}
        </div>
      </header>

      <main id="main-content" className="main-wrap">
        {!isOnline && <div className="offline-banner"><CloudOff size={16} /><span>{t('offline')}</span></div>}
        {!auth ? (
          <section className="auth-layout">
            <div className="auth-copy">
              <div className="eyebrow"><span className="eyebrow-dot" />{t('live')}</div>
              <h1>{t('welcome')}</h1>
              <p>{t('welcomeSub')}</p>
              <div className="auth-art" aria-hidden="true">
                <div className="art-glow" />
                <div className="art-calendar">
                  <div className="art-calendar-head"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span></div>
                  <div className="art-row"><b /><b /><b className="wine-block" /><b /><b /></div>
                  <div className="art-row"><b className="sage-block" /><b /><b /><b className="cream-block" /><b /></div>
                  <div className="art-row"><b /><b className="wine-block" /><b /><b /><b className="sage-block" /></div>
                  <div className="art-calendar-foot"><span /><strong>MADE FOR THE EVERYDAY</strong></div>
                </div>
                <div className="art-note"><Leaf size={17} /> {language === 'fi' ? 'Hyvin suunniteltu. Rauhallisempi arki.' : 'A little more clarity, every day.'}</div>
              </div>
              <p className="fictional-note"><ShieldCheck size={15} />{t('noEmail')}</p>
            </div>
            <div className="auth-card">
              <div className="auth-card-top">
                <div className="auth-icon"><LockKeyhole size={20} /></div>
                <div><p className="eyebrow small">{language === 'fi' ? 'JULKINEN DEMO' : 'PUBLIC DEMO'}</p><h2>{language === 'fi' ? 'Valitse demorooli' : 'Choose a demo role'}</h2></div>
              </div>
              <div className="auth-mode-tabs">
                <button className={authMode === 'login' ? 'active' : ''} onClick={() => { setAuthMode('login'); setError('') }}>{language === 'fi' ? 'Valitse rooli' : 'Choose a role'}</button>
                <button className={authMode === 'register' ? 'active' : ''} onClick={() => { setAuthMode('register'); setError('') }}>{t('signup')}</button>
              </div>
              {error && <div className="form-error" role="alert"><Info size={15} />{error}</div>}
              {authMode === 'login' ? <div className="demo-role-grid">
                <button className="demo-role-card manager-role" disabled={authLoading} onClick={() => void loginDemo('demo')}>
                  <span className="demo-role-icon"><CalendarDays size={21} /></span>
                  <span><b>{language === 'fi' ? 'Esihenkilö' : 'Manager'}</b><small>{language === 'fi' ? 'Suunnittele viikko, jaa vuoroja ja valitse sijaisia.' : 'Plan the week, assign shifts and choose replacements.'}</small></span>
                  <ArrowRight size={17} />
                </button>
                <button className="demo-role-card worker-role" disabled={authLoading} onClick={() => void loginDemo('demo-worker')}>
                  <span className="demo-role-avatar">AL</span>
                  <span><b>{language === 'fi' ? 'Työntekijä (Aino Laine)' : 'Worker (Aino Laine)'}</b><small>{language === 'fi' ? 'Näe omat vuorot, tehtävät ja työaika.' : 'See your own shifts, tasks and working time.'}</small></span>
                  <ArrowRight size={17} />
                </button>
              </div> : <div className="registration-disabled">
                <LockKeyhole size={22} />
                <h3>{language === 'fi' ? 'Rekisteröinti on pois päältä demossa' : 'Registration is disabled in this demo'}</h3>
                <p>{language === 'fi'
                  ? 'Julkisessa demossa käyttäjätilien luonti on pois päältä, jotta esihenkilön ja työntekijän kokemus pysyy selkeänä. Tuotantotuen käyttäjätilit on rakennettu taustajärjestelmään.'
                  : 'Account creation is disabled in the public demo to keep the manager and worker experience clear. Production account support is implemented in the backend.'}</p>
                <button className="primary-button full-button" disabled><Plus size={16} />{language === 'fi' ? 'Luo käyttäjätili' : 'Create account'}</button>
              </div>}
              <p className="auth-footnote"><ShieldCheck size={14} />{language === 'fi' ? 'Ei sähköpostia. Ei oikeita yritysjärjestelmiä. Vain kuvitteellista demodataa.' : 'No email. No real business systems. Fictional demo data only.'}</p>
            </div>
          </section>
        ) : (
          <>
            <div className="workspace-heading">
              <div>
                <div className="eyebrow"><span className="eyebrow-dot" />{t('live')} <span className="eyebrow-divider">/</span> {auth.workspaceName}</div>
                <h1>{tabTitle(tab, t)}<span className="title-period">.</span></h1>
                <p>{tabSubtitle(tab, t)}</p>
              </div>
            </div>

            {error && !modal && <div className="error-banner" role="alert"><Info size={17} /><span>{error}</span><button aria-label={t('close')} onClick={() => setError('')}><X size={16} /></button></div>}
            {notice && <div className="success-banner" role="status"><CheckCircle2 size={17} /><span>{notice}</span><button aria-label={t('close')} onClick={() => setNotice('')}><X size={16} /></button></div>}

            {loading && <div className="loading-inline"><span className="spinner" />{t('loading')}</div>}
            <div className={manager && scenario && tab === 'solution' ? 'workspace-body game-mode-layout has-scenario' : 'workspace-body'}>
            {manager && scenario && tab === 'solution' && <ScenarioPanel
              language={language} shifts={upcoming} sites={sites} workers={workers} availability={availability} state={scenario}
              onSelect={startScenario} onSolve={solveScenario} onCalendar={() => selectTab('schedule')}
              onAino={() => void switchDemoRole()} onReset={resetScenario}
              onAskAi={() => void requestScenarioAi()} onAcceptAi={() => void acceptScenarioAi()}
              onPreviewAi={() => { setPreviewSource('scenario'); selectTab('schedule') }}
              aiProposal={scenarioAiProposal} aiLoading={scenarioAiLoading} aiError={scenarioAiError}
            />}
            <div className="workspace-body-content">
            {(tab === 'scenario' || tab === 'solution') && manager && scenario && <Schedule
              shifts={calendarShifts} sites={sites} availability={availability} language={language} t={t} onShift={() => { setEditingShift(null); setModal('shift') }}
              onAbsence={reportAbsence} onClock={clockShift} onChecklist={toggleChecklist}
              onEdit={shift => { setEditingShift(shift); setModal('shift') }} onCancelShift={cancelShift}
              pendingCover={pendingCover} onCover={chooseCover} onDismissCover={() => setPendingCover(null)}
              manager={manager} workerId={auth.workerId} workers={workers} isOnline={isOnline} syncingDrafts={syncingDrafts}
              onRetryDrafts={() => setSyncVersion(version => version + 1)} onRemoveDraft={removeDraft}
              previewing={Boolean(previewSource)} onAcceptPreview={() => void (previewSource === 'scenario' ? acceptScenarioAi() : applySuggestions())}
              onDismissPreview={() => setPreviewSource(null)}
            />}
            {tab === 'aino' && <AinoView
              language={language} shifts={upcoming} workerName="Aino Laine"
              onClock={clockShift} onChecklist={toggleChecklist} onManager={() => void switchDemoRole()}
              onRequest={sendWorkerRequest} canSwitchRole={auth.isDemo}
            />}
            {tab === 'overview' && <Overview
              summary={summary} upcoming={upcoming.filter(shift => shift.status !== 'completed' && (shift.status === 'in-progress' || new Date(shift.startsAt).getTime() >= Date.now()))} workers={workers} availability={availability} language={language} t={t}
              onSchedule={() => selectTab('schedule')} onShift={() => { setEditingShift(null); setModal('shift') }}
              onAbsence={reportAbsence} onClock={clockShift} manager={manager} workerId={auth.workerId}
            />}
            {tab === 'schedule' && <Schedule
              shifts={calendarShifts} sites={sites} availability={availability} language={language} t={t} onShift={() => { setEditingShift(null); setModal('shift') }}
              onAbsence={reportAbsence} onClock={clockShift} onChecklist={toggleChecklist}
              onEdit={shift => { setEditingShift(shift); setModal('shift') }} onCancelShift={cancelShift}
              pendingCover={pendingCover} onCover={chooseCover} onDismissCover={() => setPendingCover(null)}
              manager={manager} workerId={auth.workerId} workers={workers} isOnline={isOnline} syncingDrafts={syncingDrafts}
              onRetryDrafts={() => setSyncVersion(version => version + 1)} onRemoveDraft={removeDraft}
              previewing={Boolean(previewSource)} onAcceptPreview={() => void (previewSource === 'scenario' ? acceptScenarioAi() : applySuggestions())}
              onDismissPreview={() => setPreviewSource(null)}
            />}
            {tab === 'team' && <Team
              workers={workers} sites={sites} availability={availability} language={language} t={t}
              manager={manager} isDemo={auth.isDemo} onAdd={() => setModal('worker')} onAddSite={() => setModal('site')} onAvailability={() => setModal('availability')}
              onInvite={() => void createInvite()}
            />}
            {tab === 'insights' && <Insights analytics={analytics} summary={summary} availability={availability} shifts={upcoming} language={language} t={t} />}
            {tab === 'assistant' && <Assistant
              language={language} t={t} messages={aiMessages} suggestions={suggestions}
              workers={workers} sites={sites} onSend={sendAssistant} onApply={applySuggestions}
              shifts={upcoming}
              onPreview={() => { setPreviewSource('assistant'); selectTab('schedule') }}
            />}
            {tab === 'activity' && <ActivityView entries={activity} language={language} t={t} />}
            {tab === 'inbox' && <Inbox notices={inboxNotices} language={language} t={t} onRead={readNotice} hasScenario={Boolean(scenario)} onOpenScenario={() => {
              setGameNotice(item => item ? { ...item, read: true } : item)
              selectTab('solution')
            }} />}
            </div>
            </div>
          </>
        )}
        {!(auth?.isDemo) && (installEvent || mobileInstallHint) && !installDismissed && <div className="install-banner">
          <div className="install-glyph"><Download size={19} /></div><div><strong>{t('install')}</strong><p>{t('installHint')}</p></div>
          {installEvent ? <button className="install-cta" onClick={() => void installApp()}>{t('installNow')}<ArrowRight size={15} /></button>
            : <span className="install-manual">{/iPhone|iPad|iPod/i.test(navigator.userAgent)
              ? (language === 'fi' ? 'Safarissa: Jaa · Lisää Koti-valikkoon' : 'In Safari: Share · Add to Home Screen')
              : t('installManual')}</span>}
          <button className="quiet-icon" aria-label={t('close')} onClick={() => { setInstallDismissed(true); setInstallEvent(null); setMobileInstallHint(false) }}><X size={17} /></button>
        </div>}
      </main>

      {!auth?.isDemo && <Footer t={t} language={language} />}

      {modal && <ModalShell title={modalTitle(modal, t, editingShift)} closeLabel={t('close')} onClose={() => { setModal(null); setEditingShift(null) }}>
        {error && <div className="form-error" role="alert"><Info size={15} />{error}</div>}
        {modal === 'shift' && <ShiftForm shift={editingShift} sites={sites} workers={workers} shifts={upcoming} availability={availability} language={language} t={t} onSubmit={saveShift} onCancel={() => { setModal(null); setEditingShift(null) }} />}
        {modal === 'worker' && <WorkerForm language={language} t={t} onSubmit={addWorker} onCancel={() => setModal(null)} />}
        {modal === 'site' && <SiteForm language={language} t={t} onSubmit={addSite} onCancel={() => setModal(null)} />}
        {modal === 'availability' && <AvailabilityForm workers={workers} language={language} t={t} onSubmit={addAvailability} onCancel={() => setModal(null)} />}
        {modal === 'about' && <AboutContent language={language} t={t} onNerds={() => setModal('nerds')} />}
        {modal === 'nerds' && <NerdContent language={language} />}
        {modal === 'invite' && <InviteContent code={sessionStorage.getItem('shifty-invite-code') || ''} t={t} />}
        {modal === 'reset' && <button className="danger-button" onClick={() => void resetDemo()}><RotateCcw size={16} />{t('resetDemo')}</button>}
        {modal === 'game' && <ScenarioCatalogView language={language} onSelect={startScenario} />}
      </ModalShell>}
      {auth && tutorialStep !== null && <SpotlightTutorial
        step={tutorial[tutorialStep]}
        index={tutorialStep}
        total={tutorial.length}
        language={language}
        onBack={() => {
          const next = tutorialStep - 1
          setTab(tutorial[next].tab)
          setTutorialStep(next)
        }}
        onNext={() => {
          if (tutorialStep === tutorial.length - 1) {
            finishTutorial()
            return
          }
          const next = tutorialStep + 1
          setTab(tutorial[next].tab)
          setTutorialStep(next)
        }}
        onClose={finishTutorial}
      />}
      {showAuthOverlay && <div className="auth-loading-backdrop">
        <section
          ref={authLoadingDialogRef}
          className="auth-loading-dialog"
          role="dialog"
          aria-modal="true"
          aria-busy="true"
          aria-labelledby="auth-loading-title"
          aria-describedby="auth-loading-description"
          tabIndex={-1}
        >
          <div className="auth-loading-visual" aria-hidden="true">
            <span className="auth-loading-halo" />
            <span className="spinner auth-loading-spinner" />
          </div>
          <h2 id="auth-loading-title">{t('authLoadingTitle')}</h2>
          <p id="auth-loading-description">{t('authLoadingText')}</p>
        </section>
      </div>}
    </div>
  )

  async function loginDemo(username: 'demo' | 'demo-worker') {
    setAuthLoading(true)
    setError('')
    try {
      const result = await api.login(username, 'ShiftyDemo2026!')
      sessionStorage.setItem('shifty-session', JSON.stringify(result))
      setAuth(result)
      setTab(result.role === 'Worker' ? 'aino' : 'overview')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Demo sign-in failed.')
      setAuthLoading(false)
    }
  }
}

function SpotlightTutorial({
  step, index, total, language, onBack, onNext, onClose,
}: {
  step: TutorialDefinition
  index: number
  total: number
  language: Language
  onBack: () => void
  onNext: () => void
  onClose: () => void
}) {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    let target: HTMLElement | null = null
    const updateTarget = () => {
      const nextTarget = document.querySelector<HTMLElement>(`[data-tour="${step.selector}"]`)
      if (!nextTarget)
        return
      target?.classList.remove('tutorial-target')
      target = nextTarget
      target.classList.add('tutorial-target')
      setTargetRect(target.getBoundingClientRect())
    }
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLElement>(`[data-tour="${step.selector}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      updateTarget()
    }, 80)
    window.addEventListener('resize', updateTarget)
    window.addEventListener('scroll', updateTarget, true)
    updateTarget()
    return () => {
      window.clearTimeout(timer)
      target?.classList.remove('tutorial-target')
      window.removeEventListener('resize', updateTarget)
      window.removeEventListener('scroll', updateTarget, true)
    }
  }, [step.selector])

  const popoverLeft = targetRect
    ? Math.min(Math.max(16, targetRect.left), window.innerWidth - 356)
    : 16
  const roomBelow = targetRect ? window.innerHeight - targetRect.bottom : 500
  const popoverTop = targetRect && roomBelow > 235
    ? targetRect.bottom + 14
    : Math.max(16, (targetRect?.top ?? 120) - 210)

  return <div className="tutorial-spotlight-layer" aria-live="polite">
    {targetRect && <div
      className="spotlight-ring"
      style={{
        top: targetRect.top - 7,
        left: targetRect.left - 7,
        width: targetRect.width + 14,
        height: targetRect.height + 14,
      }}
    />}
    <section
      className="tutorial-popover"
      role="dialog"
      aria-label={language === 'fi' ? 'Käyttöliittymäopastus' : 'Interface guide'}
      style={{ left: popoverLeft, top: popoverTop }}
    >
      <button className="quiet-icon tutorial-close" onClick={onClose} aria-label={language === 'fi' ? 'Ohita opastus' : 'Skip tutorial'}><X size={15} /></button>
      <p className="tutorial-step-count">{language === 'fi' ? `Vaihe ${index + 1} / ${total}` : `Step ${index + 1} / ${total}`}</p>
      <h3>{step.title}</h3>
      <p className="tutorial-instruction"><b>{language === 'fi' ? 'Paina tästä:' : 'Press here:'}</b> {step.text}</p>
      <div className="button-row">
        {index > 0 && <button className="outline-button" onClick={onBack}>{language === 'fi' ? 'Edellinen' : 'Back'}</button>}
        <button className="primary-button" onClick={onNext}>{index === total - 1 ? (language === 'fi' ? 'Valmis' : 'Done') : (language === 'fi' ? 'Seuraava' : 'Next')}<ArrowRight size={14} /></button>
      </div>
    </section>
  </div>
}

function tabTitle(tab: Tab, t: (key: keyof typeof translations.en) => string) {
  const values: Record<Tab, keyof typeof translations.en> = {
    scenario: 'hello', solution: 'scheduleTitle', aino: 'hello',
    overview: 'hello', schedule: 'scheduleTitle', team: 'teamTitle', insights: 'analyticsTitle',
    assistant: 'chatTitle', activity: 'recentActivity', inbox: 'notifications',
  }
  return t(values[tab])
}

function tabSubtitle(tab: Tab, t: (key: keyof typeof translations.en) => string) {
  const values: Record<Tab, keyof typeof translations.en> = {
    scenario: 'week', solution: 'weekOf', aino: 'nextUp',
    overview: 'week', schedule: 'weekOf', team: 'teamMembers', insights: 'progress',
    assistant: 'chatSub', activity: 'emptyActivity', inbox: 'notifications',
  }
  return t(values[tab])
}

function modalTitle(modal: Modal, t: (key: keyof typeof translations.en) => string, shift: Shift | null) {
  if (modal === 'game') return 'Game Mode'
  const values: Partial<Record<Exclude<Modal, null>, keyof typeof translations.en>> = {
    shift: shift ? 'editShift' : 'newShift', worker: 'addWorker', site: 'addSite', availability: 'availability', about: 'info', nerds: 'nerds',
    invite: 'inviteMember', reset: 'resetDemo',
  }
  return modal ? t(values[modal] || 'info') : ''
}

function Overview({
  summary, upcoming, workers, availability, language, t, onSchedule, onShift, onAbsence, onClock, manager, workerId,
}: {
  summary: Summary | null; upcoming: Shift[]; workers: Worker[]; availability: AvailabilityEntry[]; language: Language
  t: (key: keyof typeof translations.en) => string; onSchedule: () => void; onShift: () => void
  onAbsence: (shift: Shift) => void; onClock: (shift: Shift, action: 'start' | 'stop') => void; manager: boolean; workerId: string | null
}) {
  const cards = [
    { label: t('upcoming'), value: summary?.upcomingShifts ?? 0, icon: CalendarDays, tone: 'wine' },
    { label: t('cover'), value: summary?.needsCover ?? 0, icon: Users, tone: 'sage' },
    { label: t('completed'), value: summary?.completedThisWeek ?? 0, icon: CheckCircle2, tone: 'ink' },
    { label: t('hours'), value: `${summary?.hoursThisWeek || upcoming.slice(0, 16).reduce((sum, shift) =>
      sum + (new Date(shift.endsAt).getTime() - new Date(shift.startsAt).getTime()) / 3600000, 0)}h`, icon: Clock3, tone: 'cream' },
  ]
  return <div className="overview-content">
    <section className="hero-panel">
      <div className="hero-copy">
        <div className="hero-label"><span className="live-pulse" />{t('upNext')}</div>
        <h2>{language === 'fi' ? 'Työvuorot ja päivän muutokset' : 'Shifts and daily changes'}</h2>
        <p>{language === 'fi' ? 'Tarkastele vuoroja ja ratkaise poissaolot samassa näkymässä.' : 'Review shifts and resolve absences in one place.'}</p>
        <button className="hero-button" onClick={onSchedule}>{t('seeSchedule')}<ArrowRight size={16} /></button>
      </div>
      <div className="hero-illustration" aria-hidden="true">
        <div className="sun-disc" /><div className="hero-building building-one"><i /><i /><i /><i /></div>
        <div className="hero-building building-two"><i /><i /><i /></div>
        <div className="hero-plant"><span /><span /><span /><b /></div>
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="hero-card-float"><span className="float-check"><Check size={13} /></span><span><b>{language === 'fi' ? 'Suunnitelma valmis' : 'Plan in good shape'}</b><small>{language === 'fi' ? 'Tiimi ajan tasalla' : 'Team in the know'}</small></span></div>
      </div>
      <div className="hero-index"><span>01</span><span className="index-line" /><span>04</span></div>
    </section>

    <div className="stats-grid">
      {cards.map(({ label, value, icon: Icon, tone }) => <div className={`stat-card stat-${tone}`} key={label}>
        <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={16} /></span></div>
        <div className="stat-value">{value}</div>
        <div className="stat-foot">{language === 'fi' ? 'työtilan tiedoista' : 'from your workspace'}</div>
      </div>)}
    </div>

    <div className="dashboard-grid">
      <section className="panel upcoming-panel">
        <div className="panel-head"><div><p className="eyebrow small">{t('nextUp')}</p><h2>{t('shiftPlan')}</h2></div><button className="text-button" onClick={onSchedule}>{t('allShifts')}<ArrowRight size={15} /></button></div>
        {upcoming.length ? <div className="upcoming-list">
          {upcoming.slice(0, 4).map(shift => <ShiftRow key={shift.id} shift={shift} language={language} t={t} onAbsence={onAbsence} onClock={onClock} manager={manager} workerId={workerId} />)}
        </div> : <EmptyState title={t('noShifts')} action={manager ? t('createShift') : undefined} onAction={onShift} />}
        {manager && <button className="mobile-add-shift" onClick={onShift}><Plus size={16} />{t('createShift')}</button>}
      </section>
      <aside className="panel side-panel">
        <div className="panel-head compact"><div><p className="eyebrow small">{t('teamMembers')}</p><h2>{language === 'fi' ? 'Valmiina vuoroon' : 'Ready when you are'}</h2></div><Users size={19} className="muted-icon" /></div>
        <div className="team-mini-list">
          {workers.slice(0, 4).map((worker, index) => {
            const isAway = availability.some(item => item.workerId === worker.id && !item.isAvailable &&
              new Date(item.startsAt).getTime() <= Date.now() && new Date(item.endsAt).getTime() > Date.now())
            return <div className="team-mini" key={worker.id}>
            <Avatar name={worker.name} index={index} /><div className="mini-person"><b>{worker.name}</b><small>{t('worker')}</small></div>
            <span className={`presence-dot ${isAway ? 'away' : ''}`} />
          </div>
          })}
        </div>
      </aside>
    </div>
  </div>
}

function ShiftRow({ shift, language, t, onAbsence, onClock, manager, workerId, compact = false }: {
  shift: Shift; language: Language; t: (key: keyof typeof translations.en) => string
  onAbsence: (shift: Shift) => void; onClock: (shift: Shift, action: 'start' | 'stop') => void
  manager: boolean; workerId: string | null; compact?: boolean
}) {
  const statusLabel = shift.pending ? (language === 'fi' ? 'Synkronoimaton' : 'Pending sync')
    : shift.status === 'needs-cover' ? t('cover') : shift.status === 'in-progress' ? (language === 'fi' ? 'Käynnissä' : 'In progress')
      : shift.status === 'completed' ? t('completed') : t('plannedStatus')
  const action = shift.status === 'planned' ? t('clockIn') : shift.status === 'in-progress' ? t('clockOut') : null
  return <article className={`shift-row ${compact ? 'compact-row' : ''} ${shift.pending ? 'pending-row' : ''}`}>
    <div className="shift-time"><strong>{formatTime(shift.startsAt, language)}</strong><span>{formatDay(shift.startsAt, language, { weekday: 'short', day: 'numeric' })}</span></div>
    <div className="shift-separator"><span /></div>
    <div className="shift-main">
      <div className="shift-title-line"><h3>{shift.siteName}</h3><span className={`status-pill status-${shift.status}`}>{statusLabel}</span></div>
      <p>{shift.workerName} <span className="middot">·</span> {formatTimeRange(shift.startsAt, shift.endsAt, language)}</p>
      {!compact && <span className="shift-address">{shift.siteAddress}</span>}
      {shift.checklist?.length > 0 && <div className="shift-task-preview"><ListChecks size={13} />{shift.checklist.filter(item => item.done).length}/{shift.checklist.length} {t('checklist').toLowerCase()}</div>}
    </div>
    <div className="shift-actions">
      {action && (manager || shift.workerId === workerId) && <button className="quiet-action" onClick={() => void onClock(shift, shift.status === 'planned' ? 'start' : 'stop')}><Clock3 size={14} />{action}</button>}
      {manager && ['planned', 'unassigned', 'needs-cover'].includes(shift.status) && <button className="quiet-action warn-action" onClick={() => void onAbsence(shift)}><Users size={14} />{t('reportAbsence')}</button>}
      {shift.status === 'needs-cover' && <span className="cover-tag">{t('cover')}</span>}
    </div>
  </article>
}

function Schedule({ shifts, sites, availability, language, t, onShift, pendingCover, onCover, onDismissCover, manager, workers, onEdit, previewing, onAcceptPreview, onDismissPreview }: {
  shifts: Shift[]; sites: Site[]; availability: AvailabilityEntry[]; language: Language; t: (key: keyof typeof translations.en) => string
  onShift: () => void; onAbsence: (shift: Shift) => void; onClock: (shift: Shift, action: 'start' | 'stop') => void
  onChecklist: (shift: Shift, itemId: string, done: boolean) => void
  pendingCover: { shiftId: string; candidates: Array<{ id: string; name: string }> } | null
  onCover: (workerId: string) => void; onDismissCover: () => void; manager: boolean; workerId: string | null; workers: Worker[]
  onEdit: (shift: Shift) => void; onCancelShift: (shift: Shift) => void
  isOnline: boolean; syncingDrafts: boolean; onRetryDrafts: () => void; onRemoveDraft: (draftId: string) => void
  previewing: boolean; onAcceptPreview: () => void; onDismissPreview: () => void
}) {
  const coverShift = pendingCover ? shifts.find(shift => shift.id === pendingCover.shiftId) : undefined
  const candidateWorkers = pendingCover
    ? workers.filter(worker => pendingCover.candidates.some(candidate => candidate.id === worker.id))
    : []

  return <div className="schedule-calendar-workspace">
    {previewing && <div className="calendar-preview-banner" role="status">
      <div><Sparkles size={18} /><span><b>{language === 'fi' ? 'Ehdotus näkyy korostettuna kalenterissa' : 'The proposal is highlighted in the calendar'}</b><small>{language === 'fi' ? 'Tarkista uusien ja siirrettyjen vuorojen ajat, reitit ja lounastauot ennen tallentamista.' : 'Review new and moved shifts, routes and lunches before saving.'}</small></span></div>
      <div className="button-row">
        <button className="outline-button" onClick={onDismissPreview}>{language === 'fi' ? 'Hylkää esikatselu' : 'Discard preview'}</button>
        <button className="primary-button" onClick={onAcceptPreview}><Check size={15} />{language === 'fi' ? 'Hyväksy muutokset' : 'Approve changes'}</button>
      </div>
    </div>}
    <div className="schedule-page-actions">
      <div><p className="eyebrow small">{language === 'fi' ? 'VIIKKOSUUNNITTELU' : 'WEEKLY PLANNING'}</p><h2>{language === 'fi' ? 'Yksi viikko, kaksi näkökulmaa' : 'One week, two clear views'}</h2></div>
      {manager && <button className="primary-button" onClick={onShift} data-tour="new-shift" title={language === 'fi' ? 'Avaa lomake uuden tarkistetun vuoron luomiseen' : 'Open a form to create a validated shift'}><Plus size={15} />{t('newShift')}</button>}
    </div>
    <PlanningCalendars
      language={language} shifts={shifts} sites={sites} workers={workers} availability={availability}
      onShift={shift => {
        if (manager)
          onEdit(shift)
      }}
    />
    {pendingCover && <div className="cover-panel calendar-cover-panel">
      <div className="cover-panel-heading"><div className="cover-icon"><Users size={18} /></div><div><strong>{t('chooseReplacement')}</strong><p>{t('absenceDone')}</p></div><button className="quiet-icon" aria-label={t('close')} onClick={onDismissCover}><X size={17} /></button></div>
      {coverShift && candidateWorkers.length ? <WorkerDecisionData
        compact language={language} workers={candidateWorkers} shifts={shifts} availability={availability}
        startsAt={new Date(coverShift.startsAt)} endsAt={new Date(coverShift.endsAt)}
        ignoredShiftId={coverShift.id} onSelect={onCover}
      /> : <p className="empty-candidates">{t('noCandidates')}</p>}
    </div>}
  </div>
}

function Team({ workers, sites, availability, language, t, manager, isDemo, onAdd, onAddSite, onAvailability, onInvite }: {
  workers: Worker[]; sites: Site[]; availability: AvailabilityEntry[]; language: Language
  t: (key: keyof typeof translations.en) => string; manager: boolean; isDemo: boolean; onAdd: () => void; onAddSite: () => void
  onAvailability: () => void; onInvite: () => void
}) {
  return <div className="team-layout">
    <div className="team-toolbar"><div><p className="eyebrow small">{t('teamMembers')} · {workers.length}</p><h2>{language === 'fi' ? 'Tiimi ja työpäivät' : 'People and workdays'}</h2></div>
      {manager && <div className="button-row"><button className="outline-button" onClick={onAvailability}><CalendarDays size={15} />{t('availability')}</button>{!isDemo && <button className="outline-button" onClick={onInvite}><Plus size={15} />{t('inviteMember')}</button>}<button className="primary-button" onClick={onAdd}><Plus size={16} />{t('addWorker')}</button></div>}
    </div>
    <div className="workers-grid">
      {workers.map((worker, index) => {
        const away = availability.some(item => item.workerId === worker.id && !item.isAvailable && new Date(item.startsAt).getTime() < Date.now() + 86400000 && new Date(item.endsAt).getTime() > Date.now())
        return <article className="worker-card" key={worker.id}>
          <div className="worker-card-top"><Avatar name={worker.name} index={index} large /><span className={`availability-state ${away ? 'is-away' : ''}`}><i />{away ? t('unavailable') : t('available')}</span></div>
          <h3>{worker.name}</h3><p className="worker-subtitle">{t('worker')}</p>
          <div className="worker-day-summary"><Clock3 size={14} />{language === 'fi' ? 'Reitit, siirtymät ja lounas tarkistettuina' : 'Routes, travel and lunch checked'}</div>
          <div className="worker-card-foot"><span><CalendarDays size={14} />{worker.upcomingCount} {t('upcomingCount')}</span><span className="worker-next">{worker.nextShift ? formatDay(worker.nextShift, language, { weekday: 'short', day: 'numeric' }) : '—'}</span></div>
        </article>
      })}
    </div>
    <section className="panel sites-panel">
      <div className="panel-head"><div><p className="eyebrow small">{t('sites')}</p><h2>{language === 'fi' ? 'Kohteet ja tehtävät' : 'Sites and tasks'}</h2></div>
        <div className="button-row"><span className="small-count">{sites.length} {language === 'fi' ? 'kohdetta' : 'sites'}</span>{manager && <button className="outline-button" onClick={onAddSite}><Plus size={15} />{t('addSite')}</button>}</div>
      </div>
      <div className="sites-grid">
        {sites.map((site, index) => <article className="site-card" key={site.id}>
          <div className={`site-art site-art-${index % 3}`}><span>{String(index + 1).padStart(2, '0')}</span><div className="site-art-lines"><i /><i /><i /></div></div>
          <div className="site-copy"><h3>{site.name}</h3><p>{site.address}</p><div className="site-meta"><span><ListChecks size={14} />{site.checklist.length} {language === 'fi' ? 'tehtävää' : 'tasks'}</span><span>{site.area}</span></div></div>
          {site.visitNotes && <div className="site-note"><Info size={14} />{site.visitNotes}</div>}
        </article>)}
      </div>
    </section>
  </div>
}

function Insights({ analytics, summary, availability, shifts, language, t }: {
  analytics: Awaited<ReturnType<typeof api.analytics>> | null; summary: Summary | null; availability: AvailabilityEntry[]; shifts: Shift[]
  language: Language; t: (key: keyof typeof translations.en) => string
}) {
  const scheduleWeekStart = shifts.length ? new Date(shifts[0].startsAt) : new Date()
  scheduleWeekStart.setHours(0, 0, 0, 0)
  scheduleWeekStart.setDate(scheduleWeekStart.getDate() - ((scheduleWeekStart.getDay() + 6) % 7))
  const scheduleWeekEnd = new Date(scheduleWeekStart)
  scheduleWeekEnd.setDate(scheduleWeekEnd.getDate() + 7)
  const scheduleWeek = shifts.filter(shift => shift.status !== 'cancelled' &&
    new Date(shift.startsAt) >= scheduleWeekStart && new Date(shift.startsAt) < scheduleWeekEnd)
  const useSeedWeek = !analytics?.plannedHours && scheduleWeek.length > 0
  const workload = useSeedWeek
    ? [...new Set(scheduleWeek.map(shift => shift.workerName))].map(worker => {
      const own = scheduleWeek.filter(shift => shift.workerName === worker)
      return { worker, shifts: own.length, hours: own.reduce((sum, shift) => sum + (new Date(shift.endsAt).getTime() - new Date(shift.startsAt).getTime()) / 3600000, 0) }
    })
    : analytics?.byWorker ?? []
  const plannedHours = useSeedWeek ? workload.reduce((sum, item) => sum + item.hours, 0) : analytics?.plannedHours ?? summary?.hoursThisWeek ?? 0
  const totalShifts = useSeedWeek ? scheduleWeek.length : analytics?.totalShifts ?? summary?.upcomingShifts ?? 0
  const maxHours = Math.max(1, ...workload.map(item => item.hours))
  const completionRate = analytics?.totalShifts ? Math.round((analytics.completed / analytics.totalShifts) * 100) : 0
  const loads = workload.map(item => item.hours)
  const spread = loads.length ? Math.max(...loads) - Math.min(...loads) : 0
  const coveredAbsences = availability.filter(item => !item.isAvailable).length
  const busiest = workload.reduce<(typeof workload)[number] | undefined>((current, item) => !current || item.hours > current.hours ? item : current, undefined)
  return <div className="insights-layout">
    <section className="ai-summary-card">
      <div className="ai-summary-icon"><Sparkles size={20} /></div>
      <div>
        <p className="eyebrow small">{language === 'fi' ? 'AI-YHTEENVETO' : 'AI SUMMARY'}</p>
        <h2>{language === 'fi' ? 'Tiimi on suunnitelman mukaisessa vauhdissa' : 'The team is on track'}</h2>
        <p>{language === 'fi'
          ? `Työkuorman ero on ${spread} h. ${coveredAbsences ? `${coveredAbsences} poissaolo on huomioitu ja paikkailtu kalenterissa.` : 'Poissaoloja ei tarvitse nyt paikkailtata.'} ${busiest ? `${busiest.worker} kantaa eniten kuormaa; AI voi tasata seuraavaa vuoroa automaattisesti.` : 'Siirry AI-välilehdelle luodaksesi seuraavan kuukauden suunnitelman.'}`
          : `The workload gap is ${spread}h. ${coveredAbsences ? `${coveredAbsences} absence is reflected in the covered schedule.` : 'No active absences need cover.'} ${busiest ? `${busiest.worker} has the highest load; AI can balance the next assignment automatically.` : 'Open AI to build next month’s plan.'}`}</p>
      </div>
      <span className="ai-chip"><Sparkles size={13} />{language === 'fi' ? 'Säännöt tarkistettu' : 'Rules checked'}</span>
    </section>
    <section className="insights-hero">
      <div><p className="eyebrow small">{language === 'fi' ? 'VIIKON TILANNE' : 'THIS WEEK'}</p><h2>{t('analyticsTitle')}</h2><p>{language === 'fi' ? 'Näe kuormitus ja työn eteneminen yhdellä silmäyksellä.' : 'A gentle overview of the work moving through your week.'}</p></div>
      <div className="progress-ring" style={{ '--progress': `${completionRate}%` } as React.CSSProperties}><span><b>{completionRate}%</b><small>{language === 'fi' ? 'valmis' : 'complete'}</small></span></div>
    </section>
    <div className="insight-stat-grid">
      <InsightStat icon={<Clock3 size={17} />} label={t('planned')} value={`${plannedHours}h`} detail={language === 'fi' ? 'suunniteltuja tunteja' : 'scheduled hours'} />
      <InsightStat icon={<CheckCircle2 size={17} />} label={t('actual')} value={`${analytics?.completedHours ?? 0}h`} detail={language === 'fi' ? 'kirjattuja tunteja' : 'clocked hours'} />
      <InsightStat icon={<CalendarDays size={17} />} label={t('upcoming')} value={`${totalShifts}`} detail={language === 'fi' ? 'vuoroa suunnitelmaviikolla' : 'shifts in the planned week'} />
      <InsightStat icon={<Users size={17} />} label={t('cover')} value={`${analytics?.needsCover ?? 0}`} detail={language === 'fi' ? 'avointa sijaisvuoroa' : 'open cover requests'} />
    </div>
    <section className="panel workload-panel">
      <div className="panel-head"><div><p className="eyebrow small">{t('progress')}</p><h2>{language === 'fi' ? 'Tunnit tiimin kesken' : 'A fair share of the week'}</h2></div><span className="range-label">{language === 'fi' ? 'TÄMÄ VIIKKO' : 'THIS WEEK'}</span></div>
      <div className="workload-list">
        {workload.map((item, index) => <div className="workload-row" key={item.worker}>
          <Avatar name={item.worker} index={index} /><div className="workload-name"><strong>{item.worker}</strong><small>{item.shifts} {language === 'fi' ? 'vuoroa' : 'shifts'}</small></div>
          <div className="bar-track"><span className={`bar-fill bar-${index % 4}`} style={{ width: `${Math.max(4, item.hours / maxHours * 100)}%` }} /></div>
          <b className="hours-label">{item.hours}h</b>
        </div>)}
      </div>
      <div className="workload-note"><Sparkles size={15} />{language === 'fi' ? 'Kuormitus auttaa tekemään näkyväksi, miten viikko jakautuu.' : 'A clear view helps spot where the week could feel more balanced.'}</div>
    </section>
  </div>
}

function InsightStat({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail: string }) {
  return <div className="insight-stat"><div className="insight-stat-icon">{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
}

function Assistant({ language, t, messages, suggestions, workers, sites, shifts, onSend, onApply, onPreview }: {
  language: Language; t: (key: keyof typeof translations.en) => string
  messages: Array<{ role: 'assistant' | 'user'; text: string }>; suggestions: Suggestion[]
  workers: Worker[]; sites: Site[]; shifts: Shift[]; onSend: (message: string) => void; onApply: () => void
  onPreview: () => void
}) {
  const [message, setMessage] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!message.trim())
      return
    onSend(message)
    setMessage('')
  }
  return <div className="assistant-layout">
    <section className="panel assistant-panel">
      <div className="assistant-header"><div className="assistant-badge"><WandSparkles size={20} /></div><div><p className="eyebrow small">{language === 'fi' ? 'SHIFTY-APURI' : 'YOUR SHIFTS, THOUGHT THROUGH'}</p><h2>{t('chatTitle')}</h2></div><span className="ai-chip"><Sparkles size={13} />AI</span></div>
      <p className="assistant-desc">{t('chatSub')}</p>
      <div className="assistant-quick-actions">
        <button type="button" onClick={() => onSend(language === 'fi' ? 'Etsi sijainen seuraavalle avoimelle vuorolle' : 'Find a replacement for the next open shift')}><Users size={14} />{language === 'fi' ? 'Etsi sijainen' : 'Find replacement'}</button>
        <button type="button" onClick={() => onSend(language === 'fi' ? 'Optimoi ensi viikon vuorot tasapuolisesti' : 'Optimize next week fairly')}><Sparkles size={14} />{language === 'fi' ? 'Optimoi viikko' : 'Optimize week'}</button>
        <button type="button" onClick={() => onSend(language === 'fi' ? 'Luo seuraavan kuukauden vuorot' : 'Create next month shifts')}><CalendarDays size={14} />{language === 'fi' ? 'Luo seuraavan kuukauden vuorot' : 'Create next month shifts'}</button>
      </div>
      <div className="chat-thread">
        {!messages.length && <div className="assistant-intro"><div className="assistant-intro-icon"><Sparkles size={17} /></div><p>{t('aiIntro')}</p></div>}
        {messages.map((item, index) => <div className={`chat-message ${item.role}`} key={`${index}-${item.role}`}>
          {item.role === 'assistant' && <span className="chat-avatar"><Sparkles size={14} /></span>}
          <p>{item.text}</p>
        </div>)}
        {suggestions.length > 0 && <div className="suggestion-card">
          <div className="suggestion-head"><span><CheckCircle2 size={16} /></span><b>{language === 'fi' ? `${suggestions.length} ehdotusta tarkistettu` : `${suggestions.length} suggestions checked`}</b></div>
          {suggestions.map((suggestion, index) => {
            const worker = workers.find(item => item.id === suggestion.workerId)
            const site = sites.find(item => item.id === suggestion.siteId)
            const previous = suggestion.shiftId ? shifts.find(item => item.id === suggestion.shiftId) : undefined
            return <div className="suggestion-row" key={`${suggestion.startsAt}-${index}`}><span className="suggestion-time">{formatDay(suggestion.startsAt, language, { weekday: 'short', day: 'numeric' })}<small>{formatTime(suggestion.startsAt, language)}</small></span><span><b>{previous ? `${previous.siteName} → ${site?.name ?? previous.siteName}` : site?.name || (language === 'fi' ? 'Kohde' : 'Site')}</b><small>{previous && previous.workerId !== suggestion.workerId ? `${previous.workerName} → ` : ''}{worker?.name || (language === 'fi' ? 'Tiimin jäsen' : 'Team member')} · {suggestion.reason}</small>{suggestion.travelMinutesImprovement > 0 && <small className="route-impact">-{suggestion.travelMinutesImprovement} min · -{suggestion.travelKmImprovement} km · {suggestion.lunchMinutes} min {language === 'fi' ? 'lounas' : 'lunch'}</small>}</span></div>
          })}
          <div className="suggestion-actions"><button className="outline-button" onClick={onPreview}><CalendarDays size={16} />{language === 'fi' ? 'Esikatsele kalenterissa' : 'Preview in calendar'}</button><button className="primary-button apply-button" onClick={onApply}><Check size={16} />{t('applying')}</button></div>
        </div>}
      </div>
      <form className="chat-composer" onSubmit={submit}>
        <input aria-label={t('askAi')} value={message} onChange={event => setMessage(event.target.value)} placeholder={t('askAi')} maxLength={500} />
        <button className="send-button" type="submit" aria-label={t('send')} disabled={!message.trim()}><Send size={17} /></button>
      </form>
      <div className="assistant-privacy"><ShieldCheck size={14} />{language === 'fi' ? 'Määritetty AI-palvelu saa vain rajatun suunnittelukontekstin. Ilman palveluavainta Shifty käyttää paikallista sääntömoottoria. Ehdotukset vaativat hyväksynnän.' : 'A configured AI provider receives only limited planning context. Without one, Shifty uses the local rules engine. Suggestions require approval.'}</div>
    </section>
    <aside className="panel assistant-side"><div className="sparkle-orbit"><Sparkles size={22} /><span /><i /></div><p className="eyebrow small">{language === 'fi' ? 'EHDOTA, ÄLÄ PÄÄTÄ' : 'A HELPER, NOT THE BOSS'}</p>
      <h3>{language === 'fi' ? 'Sinä pidät ohjat.' : 'You stay in control.'}</h3>
      <p>{language === 'fi' ? 'Apuri tarkistaa saatavuuden, reittien pituudet, lounastauot ja päällekkäisyydet. Kalenteri ei muutu ennen hyväksyntääsi.' : 'The assistant checks availability, route distance, lunches and overlaps. The calendar does not change until you approve.'}</p>
      <div className="assistant-side-rule" /><div className="assistant-side-note"><LockKeyhole size={15} />{language === 'fi' ? 'API-avain pysyy palvelimella.' : 'The provider key stays on the server.'}</div>
    </aside>
  </div>
}

function ActivityView({ entries, language, t }: { entries: ActivityEntry[]; language: Language; t: (key: keyof typeof translations.en) => string }) {
  const iconFor = (action: string) => action.startsWith('shift') ? CalendarDays : action.startsWith('worker') ? Users : Activity
  return <section className="panel activity-panel">
    <div className="panel-head"><div><p className="eyebrow small">{language === 'fi' ? 'TYÖTILAN HISTORIA' : 'WORKSPACE HISTORY'}</p><h2>{t('recentActivity')}</h2></div><span className="small-count">{entries.length}</span></div>
    {entries.length ? <div className="activity-list">{entries.map((entry, index) => {
      const Icon = iconFor(entry.action)
      return <div className="activity-entry" key={entry.id}><span className={`activity-entry-icon activity-${index % 4}`}><Icon size={16} /></span><div><b>{entry.detail}</b><p>{entry.actor} · {formatDay(entry.createdAt, language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p></div></div>
    })}</div> : <EmptyState title={t('emptyActivity')} />}
  </section>
}

function Inbox({ notices, language, t, onRead, hasScenario, onOpenScenario }: {
  notices: Notice[]; language: Language; t: (key: keyof typeof translations.en) => string
  onRead: (id: string) => void; hasScenario: boolean; onOpenScenario: () => void
}) {
  return <section className="panel inbox-panel">
    <div className="panel-head"><div><p className="eyebrow small">{language === 'fi' ? 'PYSY KARTALLA' : 'STAY IN THE LOOP'}</p><h2>{t('notifications')}</h2></div><span className="small-count">{notices.filter(item => !item.read).length} {language === 'fi' ? 'uutta' : 'new'}</span></div>
    {notices.length ? <div className="notice-list">{notices.map(notice => <article className={`notice-card ${notice.read ? 'is-read' : ''}`} key={notice.id}>
      <span className="notice-icon"><Bell size={17} /></span><div className="notice-copy"><b>{notice.title}</b><p>{notice.detail}</p><small>{formatDay(notice.createdAt, language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div>
      {notice.id.startsWith('game-') && hasScenario
        ? <button className="primary-button inbox-task-button" onClick={onOpenScenario}>{language === 'fi' ? 'Avaa tehtävä' : 'Open task'}<ArrowRight size={14} /></button>
        : !notice.read && <button className="text-button" onClick={() => onRead(notice.id)}>{t('markRead')}<Check size={14} /></button>}
    </article>)}</div> : <EmptyState title={t('noNotifications')} />}
  </section>
}

function ShiftForm({ shift, sites, workers, shifts, availability, language, t, onSubmit, onCancel }: {
  shift: Shift | null; sites: Site[]; workers: Worker[]; shifts: Shift[]; availability: AvailabilityEntry[]
  language: Language; t: (key: keyof typeof translations.en) => string
  onSubmit: (input: ShiftInput, weeks: number, shiftId?: string) => void; onCancel: () => void
}) {
  const [repeat, setRepeat] = useState(false)
  const [timeError, setTimeError] = useState('')
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const defaultDate = shift ? localDateTimeValue(shift.startsAt).date : `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
  const [siteId, setSiteId] = useState(shift?.siteId || '')
  const [workerId, setWorkerId] = useState(shift?.workerId || '')
  const [date, setDate] = useState(defaultDate)
  const [startTime, setStartTime] = useState(shift ? localDateTimeValue(shift.startsAt).time : '08:00')
  const [endTime, setEndTime] = useState(shift ? localDateTimeValue(shift.endsAt).time : '10:00')
  const selectedSite = sites.find(site => site.id === siteId)
  const selectedStart = new Date(`${date}T${startTime}:00`)
  const selectedEnd = new Date(`${date}T${endTime}:00`)
  if (selectedEnd < selectedStart)
    selectedEnd.setDate(selectedEnd.getDate() + 1)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const startAt = new Date(`${date}T${String(form.get('start'))}:00`)
    const endAt = new Date(`${date}T${String(form.get('end'))}:00`)
    if (endAt.getTime() <= startAt.getTime() && String(form.get('end')) === String(form.get('start'))) {
      setTimeError(language === 'fi' ? 'Aloitus- ja lopetusajan täytyy olla eri.' : 'Start and end times must be different.')
      return
    }
    setTimeError('')
    if (endAt < startAt)
      endAt.setDate(endAt.getDate() + 1)
    onSubmit({
      siteId: String(form.get('siteId')),
      workerId: String(form.get('workerId')) || null,
      startsAt: startAt.toISOString(),
      endsAt: endAt.toISOString(),
      note: String(form.get('note') || ''),
    }, repeat ? Number(form.get('weeks')) : 1, shift?.id)
  }
  return <form className="modal-form" onSubmit={submit}>
    <label>{t('site')}<select name="siteId" required value={siteId} onChange={event => setSiteId(event.target.value)}><option value="" disabled>{t('selectSite')}</option>{sites.map(site => <option value={site.id} key={site.id}>{site.name} · {site.area}</option>)}</select></label>
    <label>{t('cleaner')}<select name="workerId" value={workerId} onChange={event => setWorkerId(event.target.value)}><option value="">{t('unassigned')}</option>{workers.map(worker => <option value={worker.id} key={worker.id}>{worker.name}</option>)}</select></label>
    <div className="form-grid"><label>{t('date')}<input type="date" name="date" value={date} onChange={event => setDate(event.target.value)} required /></label><label>{language === 'fi' ? 'Kesto' : 'Hours'}<div className="time-pair"><input type="time" name="start" value={startTime} onChange={event => setStartTime(event.target.value)} required aria-label={t('start')} /><span>—</span><input type="time" name="end" value={endTime} onChange={event => setEndTime(event.target.value)} required aria-label={t('end')} /></div></label></div>
    {!Number.isNaN(selectedStart.getTime()) && selectedSite && <WorkerDecisionData
      language={language} workers={workers} shifts={shifts} availability={availability}
      startsAt={selectedStart} endsAt={selectedEnd}
      ignoredShiftId={shift?.id} selectedWorkerId={workerId} onSelect={setWorkerId}
    />}
    <label>{t('note')}<input name="note" maxLength={180} defaultValue={shift?.note || ''} placeholder={language === 'fi' ? 'Esim. avain noudetaan toimistolta' : 'e.g. Pick up keys at the office'} /></label>
    {timeError && <p className="form-error" role="alert">{timeError}</p>}
    {!shift && <label className="repeat-toggle"><input type="checkbox" checked={repeat} onChange={event => setRepeat(event.target.checked)} /><span>{t('repeat')}</span><RotateCcw size={15} /></label>}
    {repeat && !shift && <label>{t('weeks')}<input name="weeks" type="number" defaultValue={4} min={2} max={12} /></label>}
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><Check size={16} />{shift ? t('saveChanges') : t('save')}</button></div>
  </form>
}

function WorkerForm({ language, t, onSubmit, onCancel }: {
  language: Language; t: (key: keyof typeof translations.en) => string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void
}) {
  return <form className="modal-form" onSubmit={onSubmit}>
    <label>{t('addName')}<input name="name" required maxLength={80} data-autofocus placeholder={language === 'fi' ? 'Esimerkkihenkilö' : 'Fictional team member'} /></label>
    <p className="field-note"><ShieldCheck size={14} />{language === 'fi' ? 'Käytä vain kuvitteellisia nimiä ja tietoja.' : 'Use fictional names and details only.'}</p>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><Plus size={16} />{t('saveWorker')}</button></div>
  </form>
}

function SiteForm({ language, t, onSubmit, onCancel }: {
  language: Language; t: (key: keyof typeof translations.en) => string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void
}) {
  return <form className="modal-form site-form" onSubmit={onSubmit}>
    <div className="form-grid site-primary-fields">
      <label>{t('siteName')}<input name="name" required maxLength={100} data-autofocus placeholder={language === 'fi' ? 'Esim. Satamatalo' : 'e.g. Harbour House'} /></label>
      <label>{t('address')}<input name="address" required maxLength={180} placeholder={language === 'fi' ? 'Kuvitteellinen osoite' : 'Fictional address'} /></label>
    </div>
    <div className="form-grid site-primary-fields">
      <label>{language === 'fi' ? 'Alue' : 'Area'}<input name="area" maxLength={60} defaultValue="Keskusta" /></label>
      <label>{language === 'fi' ? 'Koordinaatit' : 'Coordinates'}<div className="coordinate-pair"><input name="latitude" inputMode="decimal" type="number" step="0.0001" defaultValue="60.1699" aria-label="Latitude" /><input name="longitude" inputMode="decimal" type="number" step="0.0001" defaultValue="24.9384" aria-label="Longitude" /></div></label>
    </div>
    <label>{t('siteChecklist')}<textarea name="checklist" rows={4} maxLength={1200} placeholder={language === 'fi' ? 'Aula ja lasipinnat\nNeuvotteluhuoneet' : 'Reception & glass\nMeeting rooms'} /></label>
    <label>{t('siteNotes')}<textarea name="visitNotes" rows={2} maxLength={500} placeholder={language === 'fi' ? 'Esim. käytä henkilökunnan sisäänkäyntiä' : 'e.g. Use the staff entrance'} /></label>
    <p className="field-note"><ShieldCheck size={14} />{language === 'fi' ? 'Lisää vain kuvitteellisia kohteita.' : 'Add fictional sites only.'}</p>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><Plus size={16} />{t('addSite')}</button></div>
  </form>
}

function AvailabilityForm({ workers, language, t, onSubmit, onCancel }: {
  workers: Worker[]; language: Language; t: (key: keyof typeof translations.en) => string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void
}) {
  return <form className="modal-form" onSubmit={onSubmit}>
    <label>{t('cleaner')}<select name="workerId" required>{workers.map(worker => <option value={worker.id} key={worker.id}>{worker.name}</option>)}</select></label>
    <label>{t('date')}<input name="date" type="date" required defaultValue={localDateValue()} /></label>
    <label>{language === 'fi' ? 'Lisätieto' : 'Note'}<input name="label" required maxLength={100} placeholder={language === 'fi' ? 'Esim. vapaapäivä' : 'e.g. Day off'} /></label>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><CalendarDays size={16} />{t('markUnavailable')}</button></div>
  </form>
}

function AboutContent({ language, t, onNerds }: { language: Language; t: (key: keyof typeof translations.en) => string; onNerds: () => void }) {
  return <div className="about-content"><div className="about-emblem"><img className="about-logo" src="/shifty-mark.svg" alt="Shifty" /></div><p>{t('aboutText')}</p><div className="about-principles"><span><Leaf size={15} />{t('fictional')}</span><span><ShieldCheck size={15} />{t('noEmail')}</span></div><p className="about-credit">{t('portfolioProject')}</p><button className="nerd-button" onClick={onNerds}><Command size={16} /><span>{t('nerds')}<small>{language === 'fi' ? 'Miten kokonaisuus toimii' : 'How the pieces fit together'}</small></span><ArrowRight size={16} /></button></div>
}

function NerdContent({ language }: { language: Language }) {
  const details = language === 'fi' ? [
    ['Käyttöliittymä', 'React 18 · TypeScript · Vite · Tailwind CSS · Lucide'],
    ['API ja toimialalogiikka', 'ASP.NET Core 10 minimal API · C# · REST · JWT'],
    ['Tietokanta', 'PostgreSQL / EF Core · EF InMemory kehitystilassa'],
    ['Vuorosäännöt', 'Palvelin tarkistaa reitit, lounaat, saatavuuden ja päällekkäisyydet ennen tallennusta.'],
    ['AI-avustin', 'Palvelinpuolinen OpenAI-yhteensopiva LLM-kutsu · avain ympäristömuuttujassa · ehdotukset vaativat hyväksynnän.'],
    ['PWA ja offline', 'Vite PWA · Workbox shell-cache · paikalliset, näkyvästi synkronoimattomat vuoroluonnokset. API-vastauksia ei tallenneta välimuistiin.'],
    ['Julkaisu', 'Render frontend ja API · Neon Postgres.'],
    ['Tietoturva', 'PBKDF2-SHA256-salasanatiivisteet · käyttöoikeustarkistukset · työtilakohtainen kyselyrajautus · erilliset tilapäiset demotyötilat.'],
    ['Testaus', 'ESLint · TypeScript strict · Playwright · oikean API:n ja PostgreSQL:n integraatiotestit.'],
  ] : [
    ['Frontend', 'React 18 · TypeScript · Vite · Tailwind CSS · Lucide'],
    ['API & domain logic', 'ASP.NET Core 10 minimal API · C# · REST · JWT'],
    ['Persistence', 'PostgreSQL / EF Core · EF InMemory in development'],
    ['Scheduling rules', 'The API validates availability, route windows and overlapping shifts before saving.'],
    ['AI helper', 'Server-side OpenAI-compatible LLM call · key in an environment secret · suggestions require approval.'],
    ['PWA & offline', 'Vite PWA · Workbox app-shell cache · local, visibly unsynced shift drafts. API responses are never cached.'],
    ['Hosting', 'Render frontend and API · Neon Postgres.'],
    ['Security', 'PBKDF2-SHA256 password hashes · authorization policies · workspace-scoped queries · isolated temporary demo workspaces.'],
    ['Quality', 'ESLint · strict TypeScript · Playwright · real API and PostgreSQL integration tests.'],
  ]
  return <div className="nerd-content"><p className="nerd-intro">{language === 'fi' ? 'Shifty on selainkäyttöliittymä, erillinen API ja työtilaan rajattu tietomalli.' : 'Shifty separates the browser app, API and workspace-scoped data model.'}</p>
    {details.map(([title, detail], index) => <div className="nerd-row" key={title}><span className="nerd-index">{String(index + 1).padStart(2, '0')}</span><div><b>{title}</b><p>{detail}</p></div></div>)}
    <div className="nerd-foot"><ShieldCheck size={15} />{language === 'fi' ? 'Demossa käytetään vain kuvitteellisia tietoja; oikeita yritysjärjestelmiä ei yhdistetä.' : 'The demo uses fictional data only and has no connections to real business systems.'}</div>
  </div>
}

function InviteContent({ code, t }: { code: string; t: (key: keyof typeof translations.en) => string }) {
  return <div className="invite-content"><div className="invite-code">{code || '—'}</div><p>{t('inviteCreated')}</p><small>{translations.en.noEmail}</small></div>
}

function Footer({ t, language }: { t: (key: keyof typeof translations.en) => string; language: Language }) {
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand"><a className="brand" href="#top"><img className="brand-logo" src="/shifty-mark.svg" alt="" /><span>shifty</span></a><p>{t('footerText')}</p><div className="footer-socials">{linkSet.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}<ArrowUpRight size={13} /></a>)}</div></div>
      <div className="footer-col"><span className="footer-label">{language === 'fi' ? 'LÖYDÄ LISÄÄ' : 'MORE FROM JUHO'}</span>{projectLinks.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}<ArrowUpRight size={13} /></a>)}</div>
      <div className="footer-col footer-contact"><span className="footer-label">{language === 'fi' ? 'JATKETAAN JUTTUA' : 'LET’S KEEP IN TOUCH'}</span><p>{language === 'fi' ? 'Ajatus tai kysymys? Portfolio on paras paikka aloittaa.' : 'An idea or a question? The portfolio is a good place to start.'}</p><a className="contact-button" href="https://hiltunenjuho.github.io/#contact">{t('contact')}<ArrowUpRight size={14} /></a></div>
      <a className="back-top" href="#top" onClick={event => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><ArrowUp size={15} />{t('backTop')}</a>
    </div>
    <div className="footer-bottom"><span>© Juho Hiltunen 2026</span><span className="footer-license"><FileText size={13} />MIT License</span><span>{t('portfolioProject')}</span></div>
  </footer>
}

function ModalShell({ title, children, closeLabel, onClose }: { title: string; children: ReactNode; closeLabel: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ) ?? [])
    const initialFocus = dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? focusable()[0]
    initialFocus?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape')
        closeRef.current()
      if (event.key === 'Tab') {
        const elements = focusable()
        if (!elements.length) {
          event.preventDefault()
          return
        }
        if (event.shiftKey && document.activeElement === elements[0]) {
          event.preventDefault()
          elements[elements.length - 1].focus()
        } else if (!event.shiftKey && document.activeElement === elements[elements.length - 1]) {
          event.preventDefault()
          elements[0].focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previousFocus?.focus()
    }
  }, [])
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head"><h2>{title}</h2><button className="quiet-icon" onClick={onClose} aria-label={closeLabel}><X size={19} /></button></div>
      {children}
    </section>
  </div>
}

function EmptyState({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span className="empty-illustration"><CalendarDays size={22} /></span><p>{title}</p>{action && onAction && <button className="text-button" onClick={onAction}>{action}<ArrowRight size={14} /></button>}</div>
}

function Avatar({ name, index, large = false }: { name: string; index: number; large?: boolean }) {
  const initials = name.split(' ').map(word => word[0]).slice(0, 2).join('').toUpperCase()
  return <span className={`avatar avatar-${index % 5} ${large ? 'avatar-large' : ''}`}>{initials}</span>
}

export default App

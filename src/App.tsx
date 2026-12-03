import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, ArrowRight, ArrowUp, ArrowUpRight, Bell, CalendarDays, Check,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, CloudOff, Command,
  DoorOpen, Download, ExternalLink, FileText, Info, Languages, Leaf, ListChecks,
  LockKeyhole, LogIn, Menu, Moon, Pencil, Plus, RotateCcw, Send, ShieldCheck,
  Sparkles, Sun, Users, WandSparkles, X,
} from 'lucide-react'
import { api, ApiError, offlineQueueKey } from './api'
import type {
  ActivityEntry, AuthResponse, AvailabilityEntry, Notice, Shift, ShiftInput, Site, Summary, Suggestion, Worker,
} from './types'

type Language = 'en' | 'fi'
type Tab = 'overview' | 'schedule' | 'team' | 'insights' | 'assistant' | 'activity' | 'inbox'
type Modal = 'shift' | 'worker' | 'site' | 'about' | 'nerds' | 'availability' | 'invite' | 'reset' | null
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

const words = {
  en: {
    overview: 'Today', schedule: 'Schedule', team: 'Team', insights: 'Insights', assistant: 'AI planner',
    activity: 'Activity', inbox: 'Inbox', signin: 'Sign in', signup: 'Create account', password: 'Password',
    username: 'Username', workspace: 'Team name', invite: 'Invite code (optional)', demo: 'Try the demo',
    welcome: 'A calmer way to run the day.', welcomeSub: 'Shifts, people and little surprises — all in one thoughtful place.',
    live: 'Fictional demo workspace', upNext: 'YOUR DAY, IN GOOD ORDER', createShift: 'Plan a shift',
    hello: 'Good to see you', week: 'This week at a glance', upcoming: 'Upcoming shifts', cover: 'Need cover',
    completed: 'Completed', teamMembers: 'Team members', hours: 'Hours planned', nextUp: 'Coming up',
    seeSchedule: 'See schedule', shiftPlan: 'Your shift plan', allShifts: 'All shifts', noShifts: 'Nothing on the calendar yet.',
    newShift: 'New shift', site: 'Cleaning site', selectSite: 'Choose a site', cleaner: 'Team member',
    unassigned: 'Leave unassigned', date: 'Date', start: 'Starts', end: 'Ends', note: 'Shift note',
    repeat: 'Repeat weekly', weeks: 'Number of weeks', save: 'Save shift', cancel: 'Cancel',
    editShift: 'Edit shift', saveChanges: 'Save changes', shiftUpdated: 'Shift updated.', cancelShift: 'Cancel shift', confirmCancel: 'Cancel this shift?', shiftCancelled: 'Shift cancelled.',
    siteAdded: 'Site added.',
    teamTitle: 'Team and sites', addWorker: 'Add team member', addSite: 'Add site', availability: 'Availability',
    siteName: 'Site name', address: 'Address', requiredSkills: 'Required skills', siteChecklist: 'Visit checklist', siteNotes: 'Visit notes',
    sites: 'Sites', skills: 'Skills', upcomingCount: 'upcoming shifts', addName: 'Name',
    saveWorker: 'Add person', scheduleTitle: 'A clear view of what’s next', weekOf: 'Week of',
    noCover: 'No cover needed', reportAbsence: 'Find cover', chooseReplacement: 'Choose a replacement',
    markUnavailable: 'Mark unavailable', available: 'Available', unavailable: 'Unavailable',
    clockIn: 'Clock in', clockOut: 'Finish shift', checklist: 'Visit checklist', noCandidates: 'No suitable replacement found. Check skills and availability.',
    analyticsTitle: 'Workload summary', planned: 'Hours planned', actual: 'Hours completed',
    progress: 'Team workload', recentActivity: 'Recent activity', notifications: 'Notifications',
    markRead: 'Mark as read', noNotifications: 'You’re all caught up.', chatTitle: 'Planning assistant',
    chatSub: 'Ask for a schedule suggestion. Shifty checks skills and conflicts before you apply anything.',
    askAi: 'Ask Shifty to suggest a balanced plan…', send: 'Send', applying: 'Apply suggestion',
    aiIntro: 'Try “Suggest cover for tomorrow morning” or “Plan next week fairly.”',
    noAi: 'The AI planner is not configured yet. Ask the demo owner to add the server-side LLM key.',
    info: 'About Shifty', nerds: 'Info for nerds', aboutText: 'Shifty brings a cleaning team’s daily operations into one calm, practical workspace. Plan shifts, keep site routines close at hand, and find a replacement when the unexpected happens.',
    portfolioProject: 'A portfolio project by an independent full-stack developer.',
    install: 'Install Shifty', installHint: 'Keep your shift plan one tap away.', installNow: 'Install app',
    installManual: 'Open your browser menu · Add to Home screen',
    offline: 'You’re offline. New shift drafts stay on this device until you reconnect.',
    syncing: 'Syncing your saved shift drafts…', backTop: 'Back to top', contact: 'Contact the developer',
    footerText: 'Made for smoother mornings and more confident handovers.',
    menu: 'Menu', close: 'Close', signout: 'Sign out', manager: 'Manager', worker: 'Team member',
    plannedStatus: 'Planned', fictional: 'Fictional data',
    inviteMember: 'Invite a teammate', inviteCreated: 'Share this one-use code with your teammate.',
    resetDemo: 'Reset demo workspace', confirmReset: 'Reset demo data to its original sample schedule?',
    reset: 'Reset demo', emptyActivity: 'Your team’s updates will show here.',
    error: 'Something needs attention', loading: 'Getting your workspace ready…', done: 'Done',
    authLoadingTitle: 'Getting Shifty ready',
    authLoadingText: 'The demo may take a moment while Render wakes the API and PostgreSQL database.',
    welcomeBack: 'Welcome back', createYourTeam: 'Create your own team workspace',
    shiftSaved: 'Shift saved', shiftQueued: 'Draft saved on this device. It will sync when you’re back online.',
    absenceDone: 'Shift marked for cover. Choose an available teammate below.',
    noEmail: 'No email or real personal information is required.',
  },
  fi: {
    overview: 'Tänään', schedule: 'Työvuorot', team: 'Tiimi', insights: 'Yhteenveto', assistant: 'AI-suunnittelija',
    activity: 'Tapahtumat', inbox: 'Ilmoitukset', signin: 'Kirjaudu', signup: 'Luo tili', password: 'Salasana',
    username: 'Käyttäjätunnus', workspace: 'Tiimin nimi', invite: 'Kutsukoodi (valinnainen)', demo: 'Kokeile demoa',
    welcome: 'Rauhallisempi tapa johtaa päivää.', welcomeSub: 'Vuorot, ihmiset ja pienet yllätykset — kaikki yhdessä paikassa.',
    live: 'Kuvitteellinen demoympäristö', upNext: 'PÄIVÄ HYVÄSSÄ JÄRJESTYKSESSÄ', createShift: 'Suunnittele vuoro',
    hello: 'Mukava nähdä', week: 'Viikko yhdellä silmäyksellä', upcoming: 'Tulevat vuorot', cover: 'Sijainen tarvitaan',
    completed: 'Valmiit', teamMembers: 'Tiimin jäsenet', hours: 'Suunnitellut tunnit', nextUp: 'Seuraavaksi',
    seeSchedule: 'Avaa työvuorot', shiftPlan: 'Työvuorosuunnitelma', allShifts: 'Kaikki vuorot', noShifts: 'Kalenterissa ei ole vielä vuoroja.',
    newShift: 'Uusi vuoro', site: 'Siivouskohde', selectSite: 'Valitse kohde', cleaner: 'Tiimin jäsen',
    unassigned: 'Älä vielä osoita', date: 'Päivä', start: 'Alkaa', end: 'Päättyy', note: 'Vuoron lisätieto',
    repeat: 'Toista viikoittain', weeks: 'Viikkojen määrä', save: 'Tallenna vuoro', cancel: 'Peruuta',
    editShift: 'Muokkaa vuoroa', saveChanges: 'Tallenna muutokset', shiftUpdated: 'Vuoro päivitetty.', cancelShift: 'Peru vuoro', confirmCancel: 'Perutaanko tämä vuoro?', shiftCancelled: 'Vuoro peruttu.',
    siteAdded: 'Kohde lisätty.',
    teamTitle: 'Tiimi ja kohteet', addWorker: 'Lisää tiimin jäsen', addSite: 'Lisää kohde', availability: 'Saatavuus',
    siteName: 'Kohteen nimi', address: 'Osoite', requiredSkills: 'Vaadittu osaaminen', siteChecklist: 'Kohteen tehtävälista', siteNotes: 'Kohteen lisätiedot',
    sites: 'Kohteet', skills: 'Osaaminen', upcomingCount: 'tulevaa vuoroa', addName: 'Nimi',
    saveWorker: 'Lisää henkilö', scheduleTitle: 'Selkeä näkymä tulevaan', weekOf: 'Viikko alkaen',
    noCover: 'Sijaista ei tarvita', reportAbsence: 'Etsi sijainen', chooseReplacement: 'Valitse sijainen',
    markUnavailable: 'Merkitse poissaolevaksi', available: 'Saatavilla', unavailable: 'Poissa',
    clockIn: 'Aloita vuoro', clockOut: 'Päätä vuoro', checklist: 'Kohteen tarkistuslista', noCandidates: 'Sopivaa sijaista ei löytynyt. Tarkista osaamiset ja saatavuus.',
    analyticsTitle: 'Työkuorman yhteenveto', planned: 'Suunnitellut tunnit', actual: 'Toteutuneet tunnit',
    progress: 'Tiimin työkuorma', recentActivity: 'Viimeisimmät tapahtumat', notifications: 'Ilmoitukset',
    markRead: 'Merkitse luetuksi', noNotifications: 'Kaikki ajan tasalla.', chatTitle: 'Apu suunnitteluun',
    chatSub: 'Pyydä työvuoroihin ehdotus. Shifty tarkistaa osaamiset ja päällekkäisyydet ennen hyväksyntää.',
    askAi: 'Pyydä Shiftyä ehdottamaan tasapainoista vuorojakoa…', send: 'Lähetä', applying: 'Hyväksy ehdotus',
    aiIntro: 'Kokeile: ”Ehdota sijaista huomisaamulle” tai ”Suunnittele ensi viikolle tasainen jako.”',
    noAi: 'AI-suunnittelijaa ei ole vielä yhdistetty. Pyydä demon ylläpitäjää lisäämään palvelimen LLM-avain.',
    info: 'Tietoa Shifystä', nerds: 'Info for nerds', aboutText: 'Shifty kokoaa siivoustiimin päivittäisen työn yhteen selkeään ja käytännölliseen työtilaan. Suunnittele vuorot, pidä kohteiden rutiinit mukana ja löydä sijainen yllättävään tilanteeseen.',
    portfolioProject: 'Yksittäisen full-stack-kehittäjän portfolioprojekti.',
    install: 'Asenna Shifty', installHint: 'Pidä työvuorot yhden napautuksen päässä.', installNow: 'Asenna sovellus',
    installManual: 'Avaa selaimen valikko · Lisää aloitusnäyttöön',
    offline: 'Olet offline-tilassa. Uudet vuoroluonnokset säilyvät laitteella yhteyden palautumiseen asti.',
    syncing: 'Synkronoidaan tallennettuja vuoroluonnoksia…', backTop: 'Takaisin ylös', contact: 'Ota yhteyttä kehittäjään',
    footerText: 'Sujuvampiin aamuihin ja varmempiin vuoronvaihtoihin.',
    menu: 'Valikko', close: 'Sulje', signout: 'Kirjaudu ulos', manager: 'Esihenkilö', worker: 'Tiimin jäsen',
    plannedStatus: 'Suunniteltu', fictional: 'Kuvitteelliset tiedot',
    inviteMember: 'Kutsu tiimiläinen', inviteCreated: 'Jaa tämä kertakäyttöinen koodi tiimiläiselle.',
    resetDemo: 'Palauta demo', confirmReset: 'Palautetaanko demon esimerkkivuorot alkuperäiseen tilaan?',
    reset: 'Palauta demo', emptyActivity: 'Tiimin tapahtumat näkyvät täällä.',
    error: 'Jokin vaatii huomiota', loading: 'Avataan työtila…', done: 'Valmis',
    authLoadingTitle: 'Avataan Shiftyä',
    authLoadingText: 'Demo voi kestää hetken, kun Renderin taustapalvelu ja PostgreSQL-tietokanta käynnistyvät.',
    welcomeBack: 'Tervetuloa takaisin', createYourTeam: 'Luo oma tiimityötila',
    shiftSaved: 'Vuoro tallennettu', shiftQueued: 'Luonnos tallennettu tälle laitteelle. Se synkronoidaan verkkoyhteyden palauduttua.',
    absenceDone: 'Vuoro tarvitsee sijaisen. Valitse alta saatavilla oleva tiimiläinen.',
    noEmail: 'Sähköpostia tai oikeita henkilötietoja ei tarvita.',
  },
} as const

function tutorialSteps(manager: boolean, language: Language, isDemo: boolean): Array<{ tab: Tab; title: string; text: string }> {
  if (language === 'fi')
    return manager ? [
      { tab: 'overview', title: 'Päivän tilanne', text: isDemo ? 'Näet tulevat vuorot ja sijaista tarvitsevat vuorot. Demotilanne-painikkeella voit arpoa harjoiteltavan tilanteen.' : 'Näet tulevat vuorot ja sijaista tarvitsevat vuorot.' },
      { tab: 'schedule', title: 'Työvuorot ja poissaolot', text: 'Luo tai muokkaa vuoroja. Kun vuoro tarvitsee sijaisen, valitse Etsi sijainen ja vahvista sopiva työntekijä.' },
      { tab: 'team', title: 'Tiimi ja kohteet', text: 'Tarkastele osaamista, kohteiden tehtävälistoja ja saatavuutta. Osaaminen ja päällekkäisyydet tarkistetaan vuoroja suunniteltaessa.' },
      { tab: 'assistant', title: 'AI-suunnittelija', text: 'Pyydä suunnitteluehdotus kuvitteellisilla tiedoilla. Tarkista ehdotus ja hyväksy se erikseen ennen tallennusta.' },
    ] : [
      { tab: 'overview', title: 'Oma työpäivä', text: isDemo ? 'Tässä demossa toimit Aino Laineena. Näet tulevat vuorot ja voit aloittaa oman vuorosi.' : 'Näet tulevat vuorot ja voit aloittaa oman vuorosi.' },
      { tab: 'schedule', title: 'Työvuorot ja tehtävät', text: 'Avaa oma vuorosi, merkitse kohteen tehtäviä ja päätä vuoro sen valmistuttua. Muiden vuoroja et voi muokata.' },
      { tab: 'team', title: 'Tiimi ja kohteet', text: 'Näet kuvitteellisen tiimin osaamisen sekä kohteiden tiedot.' },
    ]
  return manager ? [
    { tab: 'overview', title: 'Today', text: isDemo ? 'See upcoming shifts and shifts needing cover. Use the demo scenario button to draw a situation to practise.' : 'See upcoming shifts and shifts needing cover.' },
    { tab: 'schedule', title: 'Shifts and absences', text: 'Create or edit shifts. When a shift needs cover, select Find cover and confirm a suitable replacement.' },
    { tab: 'team', title: 'Team and sites', text: 'Review skills, site checklists and availability. Skills and conflicts are checked when planning shifts.' },
    { tab: 'assistant', title: 'AI planner', text: 'Request a plan using fictional data. Review and approve suggestions separately before saving.' },
  ] : [
    { tab: 'overview', title: 'Your workday', text: isDemo ? 'In this demo you are Aino Laine. See upcoming shifts and start your own shift.' : 'See upcoming shifts and start your own shift.' },
    { tab: 'schedule', title: 'Shifts and tasks', text: 'Open your own shift, check off site tasks and finish the shift when done. You cannot edit other people’s shifts.' },
    { tab: 'team', title: 'Team and sites', text: 'Review the fictional team’s skills and site information.' },
  ]
}

function initialLanguage(): Language {
  return navigator.language.toLowerCase().startsWith('fi') ? 'fi' : 'en'
}

function displaySkill(skill: string, language: Language) {
  const finnish: Record<string, string> = {
    'Office care': 'Toimistosiivous',
    'Home care': 'Kotisiivous',
    'Floor care': 'Lattianhoito',
    'Window care': 'Ikkunanpesu',
    'Eco products': 'Ekologiset tuotteet',
    'Key holder': 'Avainvastuu',
  }
  return language === 'fi' ? (finnish[skill] ?? skill) : skill
}

function initialTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

function formatDay(value: string, language: Language, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat(language === 'fi' ? 'fi-FI' : 'en-GB', options).format(new Date(value))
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
  const [activity, setActivity] = useState<ActivityEntry[]>([])
  const [analytics, setAnalytics] = useState<Awaited<ReturnType<typeof api.analytics>> | null>(null)
  const [pendingCover, setPendingCover] = useState<{ shiftId: string; candidates: Array<{ id: string; name: string; skills: string[] }> } | null>(null)
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'assistant' | 'user'; text: string }>>([])
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [tutorialStep, setTutorialStep] = useState<number | null>(null)
  const [scenario, setScenario] = useState<{ kind: 'absence'; shiftId: string } | { kind: 'new-shift' } | { kind: 'unavailable' } | null>(null)
  const languageRef = useRef(language)
  const syncInProgress = useRef(false)
  const authRef = useRef(auth)
  const authLoadingDialogRef = useRef<HTMLElement>(null)
  languageRef.current = language
  authRef.current = auth
  const t = (key: keyof typeof words.en) => words[language][key]
  const manager = auth?.role === 'Manager'
  const unreadCount = notifications.filter(item => !item.read).length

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
      const [nextWorkers, nextSites, nextShifts, nextSummary, nextAvailability, nextNotifications, nextActivity, nextAnalytics] =
        await Promise.all([
          api.workers(token), api.sites(token), api.shifts(token), api.summary(token),
          api.availability(token), api.notifications(token), api.activity(token), api.analytics(token),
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
      setTab('overview')
      setTutorialStep(0)
    }
  }, [auth])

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

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthLoading(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username') || '')
    const password = String(form.get('password') || '')
    try {
      const result = await api.login(username, password)
      sessionStorage.setItem('shifty-session', JSON.stringify(result))
      setAuth(result)
      setTab('overview')
      setNotice(language === 'fi' ? 'Tervetuloa Shiftyyn.' : 'Welcome to Shifty.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sign-in failed.')
      setAuthLoading(false)
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthLoading(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const result = await api.register(
        String(form.get('username') || ''),
        String(form.get('password') || ''),
        String(form.get('workspace') || ''),
        String(form.get('invite') || ''),
      )
      sessionStorage.setItem('shifty-session', JSON.stringify(result))
      setAuth(result)
      setTab('overview')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Account creation failed.')
      setAuthLoading(false)
    }
  }

  function signOut() {
    sessionStorage.removeItem('shifty-session')
    setAuth(null)
    setWorkers([])
    setSites([])
    setShifts([])
    setSummary(null)
    setAvailability([])
    setNotifications([])
    setActivity([])
    setAnalytics(null)
    setPendingCover(null)
    setAiMessages([])
    setSuggestions([])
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
    const selected = form.getAll('skill').map(String)
    try {
      await api.addWorker(auth.token, String(form.get('name') || ''), selected)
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
        requiredSkills: form.getAll('requiredSkill').map(String),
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
      await refresh(auth.token, auth.username)
      setNotice(language === 'fi' ? 'Demoympäristö palautettu.' : 'Demo workspace reset.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not reset the demo.')
    }
  }

  async function readNotice(id: string) {
    if (!auth)
      return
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

  function drawScenario() {
    const choices: Array<'absence' | 'new-shift'> = ['absence', 'new-shift']
    const selected = choices[Math.floor(Math.random() * choices.length)]
    if (selected === 'new-shift') {
      setScenario({ kind: 'new-shift' })
      return
    }
    const eligible = shifts.filter(shift => !shift.pending && shift.status === 'planned' && shift.workerId && new Date(shift.startsAt).getTime() > Date.now())
    const shift = eligible[Math.floor(Math.random() * eligible.length)]
    setScenario(shift ? { kind: 'absence', shiftId: shift.id } : { kind: 'unavailable' })
  }

  const scenarioShift = scenario?.kind === 'absence' ? shifts.find(shift => shift.id === scenario.shiftId) : undefined
  const scenarioShiftEligible = scenarioShift && scenarioShift.status === 'planned' &&
    !!scenarioShift.workerId && new Date(scenarioShift.startsAt).getTime() > Date.now()
  const tutorial = tutorialSteps(manager, language, auth?.isDemo ?? false)

  const tabs: Array<{ id: Tab; label: string; icon: typeof CalendarDays }> = [
    { id: 'overview', label: t('overview'), icon: Activity },
    { id: 'schedule', label: t('schedule'), icon: CalendarDays },
    { id: 'team', label: t('team'), icon: Users },
    { id: 'insights', label: t('insights'), icon: Activity },
  ]

  return (
    <div id="top" className="app-shell">
      <a className="skip-link" href="#main-content">{language === 'fi' ? 'Siirry sisältöön' : 'Skip to content'}</a>
      <header className="topbar">
        <a className="brand" href="#top" onClick={() => selectTab('overview')} aria-label="Shifty home">
          <span className="brand-mark"><span>S</span><i /></span>
          <span>shifty<span className="brand-period">.</span></span>
        </a>
        {auth && <nav className="top-tabs" aria-label={language === 'fi' ? 'Päänavigaatio' : 'Main navigation'}>
          {tabs.map(item => (
            <button key={item.id} className={`top-tab ${tab === item.id ? 'active' : ''}`} onClick={() => selectTab(item.id)}>
              {item.label}
            </button>
          ))}
        </nav>}
        <div className="top-actions">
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
              <div className="dropdown-heading">{t('menu')}</div>
              {tabs.map(item => <button key={item.id} onClick={() => selectTab(item.id)}><item.icon size={16} />{item.label}</button>)}
              <div className="menu-separator" />
              {manager && <button onClick={() => selectTab('assistant')}><Sparkles size={16} />{t('assistant')}</button>}
              <button onClick={() => selectTab('inbox')}><Bell size={16} />{t('notifications')} {unreadCount > 0 && <span className="menu-count">{unreadCount}</span>}</button>
              <button onClick={() => selectTab('activity')}><Activity size={16} />{t('activity')}</button>
              <button onClick={() => { setModal('about'); setMenuOpen(false) }}><CircleHelp size={16} />{t('info')}</button>
              <div className="menu-separator" />
              <div className="dropdown-heading">{language === 'fi' ? 'Kehittäjän linkit' : 'Developer links'}</div>
              {linkSet.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer"><link.icon size={15} />{link.label}</a>)}
              {projectLinks.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer"><ExternalLink size={15} />{link.label}</a>)}
              {auth && <>
                <div className="menu-separator" />
                <button onClick={() => { setTab('overview'); setTutorialStep(0); setMenuOpen(false) }}><CircleHelp size={16} />{language === 'fi' ? 'Avaa opastus' : 'Open tutorial'}</button>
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
                <div><h2>{authMode === 'login' ? t('signin') : t('createYourTeam')}</h2></div>
              </div>
              <div className="auth-mode-tabs">
                <button className={authMode === 'login' ? 'active' : ''} onClick={() => { setAuthMode('login'); setError('') }}>{t('signin')}</button>
                <button className={authMode === 'register' ? 'active' : ''} onClick={() => { setAuthMode('register'); setError('') }}>{t('signup')}</button>
              </div>
              <form className="auth-form" onSubmit={authMode === 'login' ? handleLogin : handleRegister}>
                <label>{t('username')}<input name="username" autoComplete="username" required minLength={3} maxLength={32} placeholder="e.g. teamlead" /></label>
                <label>{t('password')}<input name="password" type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} required minLength={authMode === 'register' ? 12 : 1} placeholder={authMode === 'register' ? (language === 'fi' ? 'Vähintään 12 merkkiä' : 'At least 12 characters') : '••••••••••••'} /></label>
                {authMode === 'register' && <>
                  <label>{t('workspace')}<input name="workspace" maxLength={60} placeholder={language === 'fi' ? 'Esim. Aamun Apu' : 'e.g. Morning & Co.'} /></label>
                  <label>{t('invite')}<input name="invite" autoComplete="off" maxLength={12} placeholder="AB12CD34" /></label>
                </>}
                {error && <div className="form-error" role="alert"><Info size={15} />{error}</div>}
                <button className="primary-button full-button" type="submit" disabled={authLoading}>
                  {authLoading ? <span className="spinner" /> : authMode === 'login' ? <LogIn size={17} /> : <Plus size={17} />}
                  {authLoading ? t('loading') : authMode === 'login' ? t('signin') : t('signup')}
                </button>
              </form>
              {authMode === 'login' && <div className="demo-access">
                <div className="demo-access-copy"><span className="demo-star"><Sparkles size={14} /></span><div>
                  <strong>{t('demo')}</strong>
                  <small>{language === 'fi' ? 'Esihenkilö: demo / ShiftyDemo2026!' : 'Manager: demo / ShiftyDemo2026!'}</small>
                  <small>{language === 'fi' ? 'Työntekijä: demo-worker / ShiftyDemo2026!' : 'Worker: demo-worker / ShiftyDemo2026!'}</small>
                  <small>{language === 'fi' ? 'Molemmat avaavat oman tilapäisen työtilan; muutokset eivät siirry roolien välillä.' : 'Each login opens a separate temporary workspace; changes do not transfer between roles.'}</small>
                  <div className="demo-role-actions">
                    <button className="outline-button" disabled={authLoading} onClick={() => void loginDemo('demo')}>{language === 'fi' ? 'Kokeile demoa esihenkilönä' : 'Try the demo as manager'}</button>
                    <button className="outline-button" disabled={authLoading} onClick={() => void loginDemo('demo-worker')}>{language === 'fi' ? 'Kokeile työntekijänä' : 'Try as a worker'}</button>
                  </div>
                </div></div>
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
              {manager && <button className="primary-button create-top" onClick={() => { setEditingShift(null); setModal('shift') }}><Plus size={17} />{t('createShift')}</button>}
            </div>

            {error && !modal && <div className="error-banner" role="alert"><Info size={17} /><span>{error}</span><button aria-label={t('close')} onClick={() => setError('')}><X size={16} /></button></div>}
            {notice && <div className="success-banner" role="status"><CheckCircle2 size={17} /><span>{notice}</span><button aria-label={t('close')} onClick={() => setNotice('')}><X size={16} /></button></div>}

            {loading && <div className="loading-inline"><span className="spinner" />{t('loading')}</div>}
            {tab === 'overview' && manager && auth.isDemo && <section className="panel scenario-panel">
              <div><h2>{language === 'fi' ? 'Harjoittele demotilannetta' : 'Practise a demo scenario'}</h2>
                <p>{language === 'fi' ? 'Arvo tilanne ja ratkaise se työvuorojen avulla. Arpominen ei muuta tietoja.' : 'Draw a situation and resolve it using the schedule. Drawing does not change data.'}</p>
                {scenario?.kind === 'new-shift' && <p>{language === 'fi' ? 'Asiakas pyytää ylimääräistä siivouskäyntiä. Suunnittele uusi vuoro ja tarkista sopiva työntekijä.' : 'A client requests an extra cleaning visit. Plan a shift and find a suitable worker.'}</p>}
                {scenario?.kind === 'absence' && scenarioShift && scenarioShiftEligible && <p>{language === 'fi' ? `${scenarioShift.workerName} on ilmoittanut poissaolosta: ${scenarioShift.siteName}, ${formatDay(scenarioShift.startsAt, language)} ${formatTime(scenarioShift.startsAt)}. Etsi vuorolle sijainen.` : `${scenarioShift.workerName} is absent: ${scenarioShift.siteName}, ${formatDay(scenarioShift.startsAt, language)} ${formatTime(scenarioShift.startsAt)}. Find cover for the shift.`}</p>}
                {(scenario?.kind === 'unavailable' || (scenario?.kind === 'absence' && !scenarioShiftEligible)) && <p>{language === 'fi' ? 'Sopivaa suunniteltua vuoroa ei ole enää saatavilla. Arvo uusi tilanne.' : 'A suitable planned shift is no longer available. Draw another scenario.'}</p>}
              </div>
              <div className="button-row">
                <button className="outline-button" disabled={loading} onClick={drawScenario}>{language === 'fi' ? 'Arvo demotilanne' : 'Draw a scenario'}</button>
                {scenario?.kind === 'new-shift' && <button className="primary-button" onClick={() => { setEditingShift(null); setModal('shift') }}>{t('createShift')}</button>}
                {scenario?.kind === 'absence' && scenarioShift && scenarioShiftEligible && <button className="primary-button" onClick={() => void reportAbsence(scenarioShift)}>{t('reportAbsence')}</button>}
              </div>
            </section>}
            {tab === 'overview' && <Overview
              summary={summary} upcoming={upcoming.filter(shift => shift.status !== 'completed' && (shift.status === 'in-progress' || new Date(shift.startsAt).getTime() >= Date.now()))} workers={workers} availability={availability} language={language} t={t}
              onSchedule={() => selectTab('schedule')} onShift={() => { setEditingShift(null); setModal('shift') }}
              onAbsence={reportAbsence} onClock={clockShift} manager={manager} workerId={auth.workerId}
            />}
            {tab === 'schedule' && <Schedule
              shifts={upcoming} language={language} t={t} onShift={() => { setEditingShift(null); setModal('shift') }}
              onAbsence={reportAbsence} onClock={clockShift} onChecklist={toggleChecklist}
              onEdit={shift => { setEditingShift(shift); setModal('shift') }} onCancelShift={cancelShift}
              pendingCover={pendingCover} onCover={chooseCover} onDismissCover={() => setPendingCover(null)}
              manager={manager} workerId={auth.workerId} workers={workers} isOnline={isOnline} syncingDrafts={syncingDrafts}
              onRetryDrafts={() => setSyncVersion(version => version + 1)} onRemoveDraft={removeDraft}
            />}
            {tab === 'team' && <Team
              workers={workers} sites={sites} availability={availability} language={language} t={t}
              manager={manager} isDemo={auth.isDemo} onAdd={() => setModal('worker')} onAddSite={() => setModal('site')} onAvailability={() => setModal('availability')}
              onInvite={() => void createInvite()}
            />}
            {tab === 'insights' && <Insights analytics={analytics} summary={summary} language={language} t={t} />}
            {tab === 'assistant' && <Assistant
              language={language} t={t} messages={aiMessages} suggestions={suggestions}
              workers={workers} sites={sites} onSend={sendAssistant} onApply={applySuggestions}
            />}
            {tab === 'activity' && <ActivityView entries={activity} language={language} t={t} />}
            {tab === 'inbox' && <Inbox notices={notifications} language={language} t={t} onRead={readNotice} />}
          </>
        )}
        {(installEvent || mobileInstallHint) && !installDismissed && <div className="install-banner">
          <div className="install-glyph"><Download size={19} /></div><div><strong>{t('install')}</strong><p>{t('installHint')}</p></div>
          {installEvent ? <button className="install-cta" onClick={() => void installApp()}>{t('installNow')}<ArrowRight size={15} /></button>
            : <span className="install-manual">{/iPhone|iPad|iPod/i.test(navigator.userAgent)
              ? (language === 'fi' ? 'Safarissa: Jaa · Lisää Koti-valikkoon' : 'In Safari: Share · Add to Home Screen')
              : t('installManual')}</span>}
          <button className="quiet-icon" aria-label={t('close')} onClick={() => { setInstallDismissed(true); setInstallEvent(null); setMobileInstallHint(false) }}><X size={17} /></button>
        </div>}
      </main>

      <Footer t={t} language={language} />

      {modal && <ModalShell title={modalTitle(modal, t, editingShift)} closeLabel={t('close')} onClose={() => { setModal(null); setEditingShift(null) }}>
        {error && <div className="form-error" role="alert"><Info size={15} />{error}</div>}
        {modal === 'shift' && <ShiftForm shift={editingShift} sites={sites} workers={workers} language={language} t={t} onSubmit={saveShift} onCancel={() => { setModal(null); setEditingShift(null) }} />}
        {modal === 'worker' && <WorkerForm language={language} t={t} onSubmit={addWorker} onCancel={() => setModal(null)} />}
        {modal === 'site' && <SiteForm language={language} t={t} onSubmit={addSite} onCancel={() => setModal(null)} />}
        {modal === 'availability' && <AvailabilityForm workers={workers} language={language} t={t} onSubmit={addAvailability} onCancel={() => setModal(null)} />}
        {modal === 'about' && <AboutContent language={language} t={t} onNerds={() => setModal('nerds')} />}
        {modal === 'nerds' && <NerdContent language={language} />}
        {modal === 'invite' && <InviteContent code={sessionStorage.getItem('shifty-invite-code') || ''} t={t} />}
        {modal === 'reset' && <button className="danger-button" onClick={() => void resetDemo()}><RotateCcw size={16} />{t('resetDemo')}</button>}
      </ModalShell>}
      {auth && tutorialStep !== null && <ModalShell title={language === 'fi' ? 'Shiftyn opastus' : 'Shifty tutorial'} closeLabel={language === 'fi' ? 'Ohita opastus' : 'Skip tutorial'} onClose={finishTutorial}>
        <div className="tutorial-content">
          <p>{language === 'fi' ? `Vaihe ${tutorialStep + 1} / ${tutorial.length}` : `Step ${tutorialStep + 1} / ${tutorial.length}`}</p>
          <h3>{tutorial[tutorialStep].title}</h3>
          <p>{tutorial[tutorialStep].text}</p>
          <div className="button-row">
            <button className="outline-button" onClick={finishTutorial}>{language === 'fi' ? 'Ohita' : 'Skip'}</button>
            {tutorialStep > 0 && <button className="outline-button" onClick={() => { setTutorialStep(tutorialStep - 1); setTab(tutorial[tutorialStep - 1].tab) }}>{language === 'fi' ? 'Edellinen' : 'Back'}</button>}
            <button className="primary-button" onClick={() => {
              if (tutorialStep === tutorial.length - 1) finishTutorial()
              else { setTutorialStep(tutorialStep + 1); setTab(tutorial[tutorialStep + 1].tab) }
            }}>{tutorialStep === tutorial.length - 1 ? t('done') : language === 'fi' ? 'Seuraava' : 'Next'}</button>
          </div>
        </div>
      </ModalShell>}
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
      setTab('overview')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Demo sign-in failed.')
      setAuthLoading(false)
    }
  }
}

function tabTitle(tab: Tab, t: (key: keyof typeof words.en) => string) {
  const values: Record<Tab, keyof typeof words.en> = {
    overview: 'hello', schedule: 'scheduleTitle', team: 'teamTitle', insights: 'analyticsTitle',
    assistant: 'chatTitle', activity: 'recentActivity', inbox: 'notifications',
  }
  return t(values[tab])
}

function tabSubtitle(tab: Tab, t: (key: keyof typeof words.en) => string) {
  const values: Record<Tab, keyof typeof words.en> = {
    overview: 'week', schedule: 'weekOf', team: 'teamMembers', insights: 'progress',
    assistant: 'chatSub', activity: 'emptyActivity', inbox: 'notifications',
  }
  return t(values[tab])
}

function modalTitle(modal: Modal, t: (key: keyof typeof words.en) => string, shift: Shift | null) {
  const values: Partial<Record<Exclude<Modal, null>, keyof typeof words.en>> = {
    shift: shift ? 'editShift' : 'newShift', worker: 'addWorker', site: 'addSite', availability: 'availability', about: 'info', nerds: 'nerds',
    invite: 'inviteMember', reset: 'resetDemo',
  }
  return modal ? t(values[modal] || 'info') : ''
}

function Overview({
  summary, upcoming, workers, availability, language, t, onSchedule, onShift, onAbsence, onClock, manager, workerId,
}: {
  summary: Summary | null; upcoming: Shift[]; workers: Worker[]; availability: AvailabilityEntry[]; language: Language
  t: (key: keyof typeof words.en) => string; onSchedule: () => void; onShift: () => void
  onAbsence: (shift: Shift) => void; onClock: (shift: Shift, action: 'start' | 'stop') => void; manager: boolean; workerId: string | null
}) {
  const cards = [
    { label: t('upcoming'), value: summary?.upcomingShifts ?? 0, icon: CalendarDays, tone: 'wine' },
    { label: t('cover'), value: summary?.needsCover ?? 0, icon: Users, tone: 'sage' },
    { label: t('completed'), value: summary?.completedThisWeek ?? 0, icon: CheckCircle2, tone: 'ink' },
    { label: t('hours'), value: `${summary?.hoursThisWeek ?? 0}h`, icon: Clock3, tone: 'cream' },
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
            <Avatar name={worker.name} index={index} /><div className="mini-person"><b>{worker.name}</b><small>{worker.skills[0] ? displaySkill(worker.skills[0], language) : t('worker')}</small></div>
            <span className={`presence-dot ${isAway ? 'away' : ''}`} />
          </div>
          })}
        </div>
      </aside>
    </div>
  </div>
}

function ShiftRow({ shift, language, t, onAbsence, onClock, manager, workerId, compact = false }: {
  shift: Shift; language: Language; t: (key: keyof typeof words.en) => string
  onAbsence: (shift: Shift) => void; onClock: (shift: Shift, action: 'start' | 'stop') => void
  manager: boolean; workerId: string | null; compact?: boolean
}) {
  const statusLabel = shift.pending ? (language === 'fi' ? 'Synkronoimaton' : 'Pending sync')
    : shift.status === 'needs-cover' ? t('cover') : shift.status === 'in-progress' ? (language === 'fi' ? 'Käynnissä' : 'In progress')
      : shift.status === 'completed' ? t('completed') : t('plannedStatus')
  const action = shift.status === 'planned' ? t('clockIn') : shift.status === 'in-progress' ? t('clockOut') : null
  return <article className={`shift-row ${compact ? 'compact-row' : ''} ${shift.pending ? 'pending-row' : ''}`}>
    <div className="shift-time"><strong>{formatTime(shift.startsAt)}</strong><span>{formatDay(shift.startsAt, language, { weekday: 'short', day: 'numeric' })}</span></div>
    <div className="shift-separator"><span /></div>
    <div className="shift-main">
      <div className="shift-title-line"><h3>{shift.siteName}</h3><span className={`status-pill status-${shift.status}`}>{statusLabel}</span></div>
      <p>{shift.workerName} <span className="middot">·</span> {formatTime(shift.startsAt)}–{formatTime(shift.endsAt)}</p>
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

function Schedule({ shifts, language, t, onShift, onAbsence, onClock, onChecklist, pendingCover, onCover, onDismissCover, manager, workerId, workers, onEdit, onCancelShift, isOnline, syncingDrafts, onRetryDrafts, onRemoveDraft }: {
  shifts: Shift[]; language: Language; t: (key: keyof typeof words.en) => string
  onShift: () => void; onAbsence: (shift: Shift) => void; onClock: (shift: Shift, action: 'start' | 'stop') => void
  onChecklist: (shift: Shift, itemId: string, done: boolean) => void
  pendingCover: { shiftId: string; candidates: Array<{ id: string; name: string; skills: string[] }> } | null
  onCover: (workerId: string) => void; onDismissCover: () => void; manager: boolean; workerId: string | null; workers: Worker[]
  onEdit: (shift: Shift) => void; onCancelShift: (shift: Shift) => void
  isOnline: boolean; syncingDrafts: boolean; onRetryDrafts: () => void; onRemoveDraft: (draftId: string) => void
}) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const filtered = shifts.filter(shift => filter === 'all' || shift.status === filter)
  return <div className="schedule-layout">
    <section className="panel schedule-panel">
      <div className="panel-head"><div><p className="eyebrow small">{t('weekOf')}</p><h2>{formatDay(new Date().toISOString(), language, { month: 'long', year: 'numeric' })}</h2></div>
        {manager && <button className="outline-button" onClick={onShift}><Plus size={15} />{t('newShift')}</button>}
      </div>
      <div className="schedule-toolbar">
        <div className="filter-pills">
          {['all', 'planned', 'needs-cover', 'completed'].map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>
            {value === 'all' ? t('allShifts') : value === 'needs-cover' ? t('cover') : value === 'planned' ? (language === 'fi' ? 'Suunnitellut' : 'Planned') : t('completed')}
          </button>)}
        </div>
        <span className="count-label">{filtered.length} {language === 'fi' ? 'vuoroa' : 'shifts'}</span>
      </div>
      {pendingCover && <div className="cover-panel">
        <div className="cover-panel-heading"><div className="cover-icon"><Users size={18} /></div><div><strong>{t('chooseReplacement')}</strong><p>{t('absenceDone')}</p></div><button className="quiet-icon" aria-label={t('close')} onClick={onDismissCover}><X size={17} /></button></div>
        {pendingCover.candidates.length ? <div className="candidate-list">
          {pendingCover.candidates.map(candidate => <button key={candidate.id} className="candidate" onClick={() => onCover(candidate.id)}>
            <span className="candidate-avatar">{candidate.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span>
            <span><b>{candidate.name}</b><small>{candidate.skills.slice(0, 2).map(skill => displaySkill(skill, language)).join(' · ')}</small></span><ArrowRight size={16} />
          </button>)}
        </div> : <p className="empty-candidates">{t('noCandidates')}</p>}
      </div>}
      {filtered.length ? <div className="schedule-list">
        {filtered.map(shift => <div key={shift.id} className="schedule-item">
          <button className="schedule-expand" onClick={() => setExpanded(expanded === shift.id ? null : shift.id)} aria-expanded={expanded === shift.id}>
            <ChevronRight className={expanded === shift.id ? 'rotated' : ''} size={17} />
            <span className="schedule-date"><b>{formatDay(shift.startsAt, language, { day: '2-digit' })}</b><small>{formatDay(shift.startsAt, language, { weekday: 'short' })}</small></span>
            <span className="schedule-item-main"><strong>{shift.siteName}</strong><small>{shift.workerName} · {formatTime(shift.startsAt)}–{formatTime(shift.endsAt)}</small></span>
            <span className={`status-pill status-${shift.status}`}>{shift.pending ? (language === 'fi' ? 'Luonnos' : 'Draft') : shift.status === 'needs-cover' ? t('cover') : shift.status === 'completed' ? t('completed') : shift.status === 'in-progress' ? (language === 'fi' ? 'Käynnissä' : 'In progress') : (language === 'fi' ? 'Suunniteltu' : 'Planned')}</span>
            <span className="schedule-chevron"><ChevronDown size={16} /></span>
          </button>
          {expanded === shift.id && <div className="shift-details">
            <div className="shift-detail-top"><span>{shift.siteAddress}</span>{shift.note && <span>{shift.note}</span>}</div>
            {shift.checklist.length > 0 && <div className="checklist-block"><h4><ListChecks size={15} />{t('checklist')}</h4>
              {shift.checklist.map(item => <label className="checklist-line" key={item.id}><input type="checkbox" checked={item.done} disabled={!manager && shift.workerId !== workerId} onChange={event => onChecklist(shift, item.id, event.target.checked)} /><span>{item.title}</span></label>)}
            </div>}
            <div className="detail-actions">
              {shift.pending && shift.draftId && <>
                <button className="outline-button" disabled={!isOnline || syncingDrafts} onClick={onRetryDrafts}><RotateCcw size={14} />{language === 'fi' ? 'Yritä synkronointia uudelleen' : 'Retry sync'}</button>
                <button className="outline-button warn-action" disabled={syncingDrafts} onClick={() => onRemoveDraft(shift.draftId!)}>{language === 'fi' ? 'Poista luonnos' : 'Remove draft'}</button>
              </>}
              {shift.status === 'planned' && (manager || shift.workerId === workerId) && <button className="outline-button" onClick={() => void onClock(shift, 'start')}><Clock3 size={15} />{t('clockIn')}</button>}
              {shift.status === 'in-progress' && (manager || shift.workerId === workerId) && <button className="outline-button" onClick={() => void onClock(shift, 'stop')}><CheckCircle2 size={15} />{t('clockOut')}</button>}
              {manager && ['planned', 'unassigned', 'needs-cover'].includes(shift.status) && <button className="outline-button warn-action" onClick={() => void onAbsence(shift)}><Users size={15} />{t('reportAbsence')}</button>}
              {manager && ['planned', 'unassigned', 'needs-cover'].includes(shift.status) && <>
                <button className="outline-button" onClick={() => onEdit(shift)}><Pencil size={14} />{t('editShift')}</button>
                <button className="outline-button warn-action" onClick={() => void onCancelShift(shift)}>{t('cancelShift')}</button>
              </>}
              {shift.workerId && workers.find(item => item.id === shift.workerId)?.skills.length ? <span className="detail-skill">{displaySkill(workers.find(item => item.id === shift.workerId)!.skills[0], language)}</span> : null}
            </div>
          </div>}
        </div>)}
      </div> : <EmptyState title={t('noShifts')} action={manager ? t('createShift') : undefined} onAction={onShift} />}
    </section>
    <aside className="panel schedule-side">
      <p className="eyebrow small">{language === 'fi' ? 'SUUNNITTELUN TUKENA' : 'A LITTLE EXTRA CLARITY'}</p>
      <h3>{language === 'fi' ? 'Vuorojen tarkistukset' : 'Schedule checks'}</h3>
      <p>{language === 'fi' ? 'Shifty tarkistaa osaamisen, saatavuuden ja päällekkäiset vuorot ennen tallennusta.' : 'Shifty checks skills, availability and overlapping shifts before a plan is saved.'}</p>
      <div className="side-rule"><span /><span /><span /></div>
      <div className="mini-legend"><span><i className="legend-dot planned-dot" />{language === 'fi' ? 'Suunniteltu' : 'Planned'}</span><span><i className="legend-dot needs-dot" />{language === 'fi' ? 'Sijainen' : 'Needs cover'}</span></div>
      <div className="schedule-side-foot"><span><ShieldCheck size={15} /></span>{language === 'fi' ? 'Demotiedot ovat kuvitteellisia.' : 'Demo details are fictional.'}</div>
    </aside>
  </div>
}

function Team({ workers, sites, availability, language, t, manager, isDemo, onAdd, onAddSite, onAvailability, onInvite }: {
  workers: Worker[]; sites: Site[]; availability: AvailabilityEntry[]; language: Language
  t: (key: keyof typeof words.en) => string; manager: boolean; isDemo: boolean; onAdd: () => void; onAddSite: () => void
  onAvailability: () => void; onInvite: () => void
}) {
  return <div className="team-layout">
    <div className="team-toolbar"><div><p className="eyebrow small">{t('teamMembers')} · {workers.length}</p><h2>{language === 'fi' ? 'Tiimin osaaminen' : 'Team skills'}</h2></div>
      {manager && <div className="button-row"><button className="outline-button" onClick={onAvailability}><CalendarDays size={15} />{t('availability')}</button>{!isDemo && <button className="outline-button" onClick={onInvite}><Plus size={15} />{t('inviteMember')}</button>}<button className="primary-button" onClick={onAdd}><Plus size={16} />{t('addWorker')}</button></div>}
    </div>
    <div className="workers-grid">
      {workers.map((worker, index) => {
        const away = availability.some(item => item.workerId === worker.id && !item.isAvailable && new Date(item.startsAt).getTime() < Date.now() + 86400000 && new Date(item.endsAt).getTime() > Date.now())
        return <article className="worker-card" key={worker.id}>
          <div className="worker-card-top"><Avatar name={worker.name} index={index} large /><span className={`availability-state ${away ? 'is-away' : ''}`}><i />{away ? t('unavailable') : t('available')}</span></div>
          <h3>{worker.name}</h3><p className="worker-subtitle">{t('worker')}</p>
          <div className="skill-list">{worker.skills.map(skill => <span className="skill-chip" key={skill}>{displaySkill(skill, language)}</span>)}</div>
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
          <div className="site-copy"><h3>{site.name}</h3><p>{site.address}</p><div className="site-meta"><span><ListChecks size={14} />{site.checklist.length} {language === 'fi' ? 'tehtävää' : 'tasks'}</span><span>{site.requiredSkills[0] && displaySkill(site.requiredSkills[0], language)}</span></div></div>
          {site.visitNotes && <div className="site-note"><Info size={14} />{site.visitNotes}</div>}
        </article>)}
      </div>
    </section>
  </div>
}

function Insights({ analytics, summary, language, t }: {
  analytics: Awaited<ReturnType<typeof api.analytics>> | null; summary: Summary | null
  language: Language; t: (key: keyof typeof words.en) => string
}) {
  const maxHours = Math.max(1, ...(analytics?.byWorker.map(item => item.hours) || [1]))
  const completionRate = analytics?.totalShifts ? Math.round((analytics.completed / analytics.totalShifts) * 100) : 0
  return <div className="insights-layout">
    <section className="insights-hero">
      <div><p className="eyebrow small">{language === 'fi' ? 'VIIKON TILANNE' : 'THIS WEEK'}</p><h2>{t('analyticsTitle')}</h2><p>{language === 'fi' ? 'Näe kuormitus ja työn eteneminen yhdellä silmäyksellä.' : 'A gentle overview of the work moving through your week.'}</p></div>
      <div className="progress-ring" style={{ '--progress': `${completionRate}%` } as React.CSSProperties}><span><b>{completionRate}%</b><small>{language === 'fi' ? 'valmis' : 'complete'}</small></span></div>
    </section>
    <div className="insight-stat-grid">
      <InsightStat icon={<Clock3 size={17} />} label={t('planned')} value={`${analytics?.plannedHours ?? summary?.hoursThisWeek ?? 0}h`} detail={language === 'fi' ? 'suunniteltuja tunteja' : 'scheduled hours'} />
      <InsightStat icon={<CheckCircle2 size={17} />} label={t('actual')} value={`${analytics?.completedHours ?? 0}h`} detail={language === 'fi' ? 'kirjattuja tunteja' : 'clocked hours'} />
      <InsightStat icon={<CalendarDays size={17} />} label={t('upcoming')} value={`${analytics?.totalShifts ?? summary?.upcomingShifts ?? 0}`} detail={language === 'fi' ? 'vuoroa tällä viikolla' : 'shifts this week'} />
      <InsightStat icon={<Users size={17} />} label={t('cover')} value={`${analytics?.needsCover ?? 0}`} detail={language === 'fi' ? 'avointa sijaisvuoroa' : 'open cover requests'} />
    </div>
    <section className="panel workload-panel">
      <div className="panel-head"><div><p className="eyebrow small">{t('progress')}</p><h2>{language === 'fi' ? 'Tunnit tiimin kesken' : 'A fair share of the week'}</h2></div><span className="range-label">{language === 'fi' ? 'TÄMÄ VIIKKO' : 'THIS WEEK'}</span></div>
      <div className="workload-list">
        {analytics?.byWorker.map((item, index) => <div className="workload-row" key={item.worker}>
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

function Assistant({ language, t, messages, suggestions, workers, sites, onSend, onApply }: {
  language: Language; t: (key: keyof typeof words.en) => string
  messages: Array<{ role: 'assistant' | 'user'; text: string }>; suggestions: Suggestion[]
  workers: Worker[]; sites: Site[]; onSend: (message: string) => void; onApply: () => void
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
            return <div className="suggestion-row" key={`${suggestion.startsAt}-${index}`}><span className="suggestion-time">{formatDay(suggestion.startsAt, language, { weekday: 'short', day: 'numeric' })}<small>{formatTime(suggestion.startsAt)}</small></span><span><b>{site?.name || (language === 'fi' ? 'Kohde' : 'Site')}</b><small>{worker?.name || (language === 'fi' ? 'Tiimin jäsen' : 'Team member')} · {suggestion.reason}</small></span></div>
          })}
          <button className="primary-button apply-button" onClick={onApply}><Check size={16} />{t('applying')}</button>
        </div>}
      </div>
      <form className="chat-composer" onSubmit={submit}>
        <input aria-label={t('askAi')} value={message} onChange={event => setMessage(event.target.value)} placeholder={t('askAi')} maxLength={500} />
        <button className="send-button" type="submit" aria-label={t('send')} disabled={!message.trim()}><Send size={17} /></button>
      </form>
      <div className="assistant-privacy"><ShieldCheck size={14} />{language === 'fi' ? 'Viesti ja rajatut työvuorotiedot lähetetään AI-palvelulle. Käytä vain kuvitteellisia tietoja. Ehdotukset vaativat hyväksynnän.' : 'Your message and limited scheduling data are sent to the AI provider. Use fictional information only. Suggestions require approval.'}</div>
    </section>
    <aside className="panel assistant-side"><div className="sparkle-orbit"><Sparkles size={22} /><span /><i /></div><p className="eyebrow small">{language === 'fi' ? 'EHDOTA, ÄLÄ PÄÄTÄ' : 'A HELPER, NOT THE BOSS'}</p>
      <h3>{language === 'fi' ? 'Sinä pidät ohjat.' : 'You stay in control.'}</h3>
      <p>{language === 'fi' ? 'Apuri ehdottaa vuorojakoa. Se tarkistaa osaamiset ja päällekkäisyydet, mutta ei muuta työvuoroja ilman hyväksyntääsi.' : 'The assistant checks skills and schedule conflicts. Nothing changes until you choose to approve a suggestion.'}</p>
      <div className="assistant-side-rule" /><div className="assistant-side-note"><LockKeyhole size={15} />{language === 'fi' ? 'API-avain pysyy palvelimella.' : 'The provider key stays on the server.'}</div>
    </aside>
  </div>
}

function ActivityView({ entries, language, t }: { entries: ActivityEntry[]; language: Language; t: (key: keyof typeof words.en) => string }) {
  const iconFor = (action: string) => action.startsWith('shift') ? CalendarDays : action.startsWith('worker') ? Users : Activity
  return <section className="panel activity-panel">
    <div className="panel-head"><div><p className="eyebrow small">{language === 'fi' ? 'TYÖTILAN HISTORIA' : 'WORKSPACE HISTORY'}</p><h2>{t('recentActivity')}</h2></div><span className="small-count">{entries.length}</span></div>
    {entries.length ? <div className="activity-list">{entries.map((entry, index) => {
      const Icon = iconFor(entry.action)
      return <div className="activity-entry" key={entry.id}><span className={`activity-entry-icon activity-${index % 4}`}><Icon size={16} /></span><div><b>{entry.detail}</b><p>{entry.actor} · {formatDay(entry.createdAt, language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p></div></div>
    })}</div> : <EmptyState title={t('emptyActivity')} />}
  </section>
}

function Inbox({ notices, language, t, onRead }: { notices: Notice[]; language: Language; t: (key: keyof typeof words.en) => string; onRead: (id: string) => void }) {
  return <section className="panel inbox-panel">
    <div className="panel-head"><div><p className="eyebrow small">{language === 'fi' ? 'PYSY KARTALLA' : 'STAY IN THE LOOP'}</p><h2>{t('notifications')}</h2></div><span className="small-count">{notices.filter(item => !item.read).length} {language === 'fi' ? 'uutta' : 'new'}</span></div>
    {notices.length ? <div className="notice-list">{notices.map(notice => <article className={`notice-card ${notice.read ? 'is-read' : ''}`} key={notice.id}>
      <span className="notice-icon"><Bell size={17} /></span><div className="notice-copy"><b>{notice.title}</b><p>{notice.detail}</p><small>{formatDay(notice.createdAt, language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div>
      {!notice.read && <button className="text-button" onClick={() => onRead(notice.id)}>{t('markRead')}<Check size={14} /></button>}
    </article>)}</div> : <EmptyState title={t('noNotifications')} />}
  </section>
}

function ShiftForm({ shift, sites, workers, language, t, onSubmit, onCancel }: {
  shift: Shift | null; sites: Site[]; workers: Worker[]; language: Language; t: (key: keyof typeof words.en) => string
  onSubmit: (input: ShiftInput, weeks: number, shiftId?: string) => void; onCancel: () => void
}) {
  const [repeat, setRepeat] = useState(false)
  const [timeError, setTimeError] = useState('')
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const defaultDate = shift ? localDateTimeValue(shift.startsAt).date : `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const date = String(form.get('date'))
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
    <label>{t('site')}<select name="siteId" required defaultValue={shift?.siteId || ''}><option value="" disabled>{t('selectSite')}</option>{sites.map(site => <option value={site.id} key={site.id}>{site.name} · {site.requiredSkills.map(skill => displaySkill(skill, language)).join(', ')}</option>)}</select></label>
    <label>{t('cleaner')}<select name="workerId" defaultValue={shift?.workerId || ''}><option value="">{t('unassigned')}</option>{workers.map(worker => <option value={worker.id} key={worker.id}>{worker.name} · {worker.skills[0] ? displaySkill(worker.skills[0], language) : t('worker')}</option>)}</select></label>
    <div className="form-grid"><label>{t('date')}<input type="date" name="date" defaultValue={defaultDate} required /></label><label>{language === 'fi' ? 'Kesto' : 'Hours'}<div className="time-pair"><input type="time" name="start" defaultValue={shift ? localDateTimeValue(shift.startsAt).time : '08:00'} required aria-label={t('start')} /><span>—</span><input type="time" name="end" defaultValue={shift ? localDateTimeValue(shift.endsAt).time : '10:00'} required aria-label={t('end')} /></div></label></div>
    <label>{t('note')}<input name="note" maxLength={180} defaultValue={shift?.note || ''} placeholder={language === 'fi' ? 'Esim. avain noudetaan toimistolta' : 'e.g. Pick up keys at the office'} /></label>
    {timeError && <p className="form-error" role="alert">{timeError}</p>}
    {!shift && <label className="repeat-toggle"><input type="checkbox" checked={repeat} onChange={event => setRepeat(event.target.checked)} /><span>{t('repeat')}</span><RotateCcw size={15} /></label>}
    {repeat && !shift && <label>{t('weeks')}<input name="weeks" type="number" defaultValue={4} min={2} max={12} /></label>}
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><Check size={16} />{shift ? t('saveChanges') : t('save')}</button></div>
  </form>
}

function WorkerForm({ language, t, onSubmit, onCancel }: {
  language: Language; t: (key: keyof typeof words.en) => string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void
}) {
  const options = ['Office care', 'Home care', 'Floor care', 'Window care', 'Eco products', 'Key holder']
  return <form className="modal-form" onSubmit={onSubmit}>
    <label>{t('addName')}<input name="name" required maxLength={80} data-autofocus placeholder={language === 'fi' ? 'Esimerkkihenkilö' : 'Fictional team member'} /></label>
    <fieldset className="skills-field"><legend>{t('skills')}</legend><div className="skill-options">{options.map((skill, index) => <label key={skill}><input name="skill" type="checkbox" value={skill} defaultChecked={index < 2} /><span>{displaySkill(skill, language)}</span></label>)}</div></fieldset>
    <p className="field-note"><ShieldCheck size={14} />{language === 'fi' ? 'Käytä vain kuvitteellisia nimiä ja tietoja.' : 'Use fictional names and details only.'}</p>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><Plus size={16} />{t('saveWorker')}</button></div>
  </form>
}

function SiteForm({ language, t, onSubmit, onCancel }: {
  language: Language; t: (key: keyof typeof words.en) => string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void
}) {
  const skills = ['Office care', 'Home care', 'Floor care', 'Window care', 'Eco products', 'Key holder']
  return <form className="modal-form" onSubmit={onSubmit}>
    <label>{t('siteName')}<input name="name" required maxLength={100} data-autofocus placeholder={language === 'fi' ? 'Esim. Satamatalo' : 'e.g. Harbour House'} /></label>
    <label>{t('address')}<input name="address" required maxLength={180} placeholder={language === 'fi' ? 'Kuvitteellinen osoite' : 'Fictional address'} /></label>
    <fieldset className="skills-field"><legend>{t('requiredSkills')}</legend><div className="skill-options">{skills.map((skill, index) => <label key={skill}><input name="requiredSkill" type="checkbox" value={skill} defaultChecked={index === 0} /><span>{displaySkill(skill, language)}</span></label>)}</div></fieldset>
    <label>{t('siteChecklist')}<textarea name="checklist" rows={4} maxLength={1200} placeholder={language === 'fi' ? 'Aula ja lasipinnat\nNeuvotteluhuoneet' : 'Reception & glass\nMeeting rooms'} /></label>
    <label>{t('siteNotes')}<textarea name="visitNotes" rows={2} maxLength={500} placeholder={language === 'fi' ? 'Esim. käytä henkilökunnan sisäänkäyntiä' : 'e.g. Use the staff entrance'} /></label>
    <p className="field-note"><ShieldCheck size={14} />{language === 'fi' ? 'Lisää vain kuvitteellisia kohteita.' : 'Add fictional sites only.'}</p>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><Plus size={16} />{t('addSite')}</button></div>
  </form>
}

function AvailabilityForm({ workers, language, t, onSubmit, onCancel }: {
  workers: Worker[]; language: Language; t: (key: keyof typeof words.en) => string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void
}) {
  return <form className="modal-form" onSubmit={onSubmit}>
    <label>{t('cleaner')}<select name="workerId" required>{workers.map(worker => <option value={worker.id} key={worker.id}>{worker.name}</option>)}</select></label>
    <label>{t('date')}<input name="date" type="date" required defaultValue={localDateValue()} /></label>
    <label>{language === 'fi' ? 'Lisätieto' : 'Note'}<input name="label" required maxLength={100} placeholder={language === 'fi' ? 'Esim. vapaapäivä' : 'e.g. Day off'} /></label>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="primary-button"><CalendarDays size={16} />{t('markUnavailable')}</button></div>
  </form>
}

function AboutContent({ language, t, onNerds }: { language: Language; t: (key: keyof typeof words.en) => string; onNerds: () => void }) {
  return <div className="about-content"><div className="about-emblem"><span className="brand-mark"><span>S</span><i /></span></div><p>{t('aboutText')}</p><div className="about-principles"><span><Leaf size={15} />{t('fictional')}</span><span><ShieldCheck size={15} />{t('noEmail')}</span></div><p className="about-credit">{t('portfolioProject')}</p><button className="nerd-button" onClick={onNerds}><Command size={16} /><span>{t('nerds')}<small>{language === 'fi' ? 'Miten kokonaisuus toimii' : 'How the pieces fit together'}</small></span><ArrowRight size={16} /></button></div>
}

function NerdContent({ language }: { language: Language }) {
  const details = language === 'fi' ? [
    ['Käyttöliittymä', 'React 18 · TypeScript · Vite · Tailwind CSS · Lucide'],
    ['API ja toimialalogiikka', 'ASP.NET Core 10 minimal API · C# · REST · JWT'],
    ['Tietokanta', 'PostgreSQL / EF Core · EF InMemory kehitystilassa'],
    ['Vuorosäännöt', 'Palvelin tarkistaa osaamiset, saatavuuden ja päällekkäisyydet ennen tallennusta.'],
    ['AI-avustin', 'Palvelinpuolinen OpenAI-yhteensopiva LLM-kutsu · avain ympäristömuuttujassa · ehdotukset vaativat hyväksynnän.'],
    ['PWA ja offline', 'Vite PWA · Workbox shell-cache · paikalliset, näkyvästi synkronoimattomat vuoroluonnokset. API-vastauksia ei tallenneta välimuistiin.'],
    ['Julkaisu', 'Render frontend ja API · Neon Postgres.'],
    ['Tietoturva', 'PBKDF2-SHA256-salasanatiivisteet · käyttöoikeustarkistukset · työtilakohtainen kyselyrajautus · erilliset tilapäiset demotyötilat.'],
    ['Testaus', 'ESLint · TypeScript strict · Playwright · oikean API:n ja PostgreSQL:n integraatiotestit.'],
  ] : [
    ['Frontend', 'React 18 · TypeScript · Vite · Tailwind CSS · Lucide'],
    ['API & domain logic', 'ASP.NET Core 10 minimal API · C# · REST · JWT'],
    ['Persistence', 'PostgreSQL / EF Core · EF InMemory in development'],
    ['Scheduling rules', 'The API validates skills, availability and overlapping shifts before saving.'],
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

function InviteContent({ code, t }: { code: string; t: (key: keyof typeof words.en) => string }) {
  return <div className="invite-content"><div className="invite-code">{code || '—'}</div><p>{t('inviteCreated')}</p><small>{words.en.noEmail}</small></div>
}

function Footer({ t, language }: { t: (key: keyof typeof words.en) => string; language: Language }) {
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand"><a className="brand" href="#top"><span className="brand-mark"><span>S</span><i /></span><span>shifty<span className="brand-period">.</span></span></a><p>{t('footerText')}</p><div className="footer-socials">{linkSet.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}<ArrowUpRight size={13} /></a>)}</div></div>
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

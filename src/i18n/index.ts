export type Language = 'en' | 'fi'

export const words = {
  en: {
    overview: 'Today', schedule: 'Schedule', team: 'Team', insights: 'Insights', assistant: 'AI planner',
    activity: 'Activity', inbox: 'Inbox', signin: 'Sign in', signup: 'Create account', password: 'Password',
    username: 'Username', workspace: 'Team name', invite: 'Invite code (optional)', demo: 'Try the demo',
    welcome: 'A calmer way to run the day.', welcomeSub: 'Shifts, people and little surprises — all in one thoughtful place.',
    live: 'Juhon Siivousyritys · fictional demo', upNext: 'YOUR DAY, IN GOOD ORDER', createShift: 'Plan a shift',
    hello: 'Good to see you', week: 'This week at a glance', upcoming: 'Upcoming shifts', cover: 'Need cover',
    completed: 'Completed', teamMembers: 'Team members', hours: 'Hours planned', nextUp: 'Coming up',
    seeSchedule: 'See schedule', shiftPlan: 'Your shift plan', allShifts: 'All shifts', noShifts: 'Nothing on the calendar yet.',
    newShift: 'New shift', site: 'Cleaning site', selectSite: 'Choose a site', cleaner: 'Team member',
    unassigned: 'Leave unassigned', date: 'Date', start: 'Starts', end: 'Ends', note: 'Shift note',
    repeat: 'Repeat weekly', weeks: 'Number of weeks', save: 'Save shift', cancel: 'Cancel',
    editShift: 'Edit shift', saveChanges: 'Save changes', shiftUpdated: 'Shift updated.', cancelShift: 'Cancel shift', confirmCancel: 'Cancel this shift?', shiftCancelled: 'Shift cancelled.',
    siteAdded: 'Site added.',
    teamTitle: 'Team and sites', addWorker: 'Add team member', addSite: 'Add site', availability: 'Availability',
    siteName: 'Site name', address: 'Address', siteChecklist: 'Visit checklist', siteNotes: 'Visit notes',
    sites: 'Sites', upcomingCount: 'upcoming shifts', addName: 'Name',
    saveWorker: 'Add person', scheduleTitle: 'A clear view of what’s next', weekOf: 'Week of',
    noCover: 'No cover needed', reportAbsence: 'Find cover', chooseReplacement: 'Choose a replacement',
    markUnavailable: 'Mark unavailable', available: 'Available', unavailable: 'Unavailable',
    clockIn: 'Clock in', clockOut: 'Finish shift', checklist: 'Visit checklist', noCandidates: 'No suitable replacement found. Check workload and availability.',
    analyticsTitle: 'Workload summary', planned: 'Hours planned', actual: 'Hours completed',
    progress: 'Team workload', recentActivity: 'Recent activity', notifications: 'Notifications',
    markRead: 'Mark as read', noNotifications: 'You’re all caught up.', chatTitle: 'Planning assistant',
    chatSub: 'Ask for a schedule suggestion. Shifty checks routes, lunches and conflicts before you apply anything.',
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
    openApps: 'Open applications menu', closeApps: 'Close applications menu', apps: 'Applications', tryApps: 'Try my other apps!',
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
    live: 'Juhon Siivousyritys · kuvitteellinen demo', upNext: 'PÄIVÄ HYVÄSSÄ JÄRJESTYKSESSÄ', createShift: 'Suunnittele vuoro',
    hello: 'Mukava nähdä', week: 'Viikko yhdellä silmäyksellä', upcoming: 'Tulevat vuorot', cover: 'Sijainen tarvitaan',
    completed: 'Valmiit', teamMembers: 'Tiimin jäsenet', hours: 'Suunnitellut tunnit', nextUp: 'Seuraavaksi',
    seeSchedule: 'Avaa työvuorot', shiftPlan: 'Työvuorosuunnitelma', allShifts: 'Kaikki vuorot', noShifts: 'Kalenterissa ei ole vielä vuoroja.',
    newShift: 'Uusi vuoro', site: 'Siivouskohde', selectSite: 'Valitse kohde', cleaner: 'Tiimin jäsen',
    unassigned: 'Älä vielä osoita', date: 'Päivä', start: 'Alkaa', end: 'Päättyy', note: 'Vuoron lisätieto',
    repeat: 'Toista viikoittain', weeks: 'Viikkojen määrä', save: 'Tallenna vuoro', cancel: 'Peruuta',
    editShift: 'Muokkaa vuoroa', saveChanges: 'Tallenna muutokset', shiftUpdated: 'Vuoro päivitetty.', cancelShift: 'Peru vuoro', confirmCancel: 'Perutaanko tämä vuoro?', shiftCancelled: 'Vuoro peruttu.',
    siteAdded: 'Kohde lisätty.',
    teamTitle: 'Tiimi ja kohteet', addWorker: 'Lisää tiimin jäsen', addSite: 'Lisää kohde', availability: 'Saatavuus',
    siteName: 'Kohteen nimi', address: 'Osoite', siteChecklist: 'Kohteen tehtävälista', siteNotes: 'Kohteen lisätiedot',
    sites: 'Kohteet', upcomingCount: 'tulevaa vuoroa', addName: 'Nimi',
    saveWorker: 'Lisää henkilö', scheduleTitle: 'Selkeä näkymä tulevaan', weekOf: 'Viikko alkaen',
    noCover: 'Sijaista ei tarvita', reportAbsence: 'Etsi sijainen', chooseReplacement: 'Valitse sijainen',
    markUnavailable: 'Merkitse poissaolevaksi', available: 'Saatavilla', unavailable: 'Poissa',
    clockIn: 'Aloita vuoro', clockOut: 'Päätä vuoro', checklist: 'Kohteen tarkistuslista', noCandidates: 'Sopivaa sijaista ei löytynyt. Tarkista työkuorma ja saatavuus.',
    analyticsTitle: 'Työkuorman yhteenveto', planned: 'Suunnitellut tunnit', actual: 'Toteutuneet tunnit',
    progress: 'Tiimin työkuorma', recentActivity: 'Viimeisimmät tapahtumat', notifications: 'Ilmoitukset',
    markRead: 'Merkitse luetuksi', noNotifications: 'Kaikki ajan tasalla.', chatTitle: 'Apu suunnitteluun',
    chatSub: 'Pyydä työvuoroihin ehdotus. Shifty tarkistaa reitit, lounastauot ja päällekkäisyydet ennen hyväksyntää.',
    askAi: 'Pyydä Shiftyä ehdottamaan tasapainoista vuorojakoa…', send: 'Lähetä', applying: 'Hyväksy ehdotus',
    aiIntro: 'Kokeile: ”Ehdota sijaista huomisaamulle” tai ”Suunnittele ensi viikolle tasainen jako.”',
    noAi: 'AI-suunnittelijaa ei ole vielä yhdistetty. Pyydä demon ylläpitäjää lisäämään palvelimen LLM-avain.',
    info: 'Tietoa Shiftystä', nerds: 'Info for nerds', aboutText: 'Shifty kokoaa siivoustiimin päivittäisen työn yhteen selkeään ja käytännölliseen työtilaan. Suunnittele vuorot, pidä kohteiden rutiinit mukana ja löydä sijainen yllättävään tilanteeseen.',
    portfolioProject: 'Yksittäisen full-stack-kehittäjän portfolioprojekti.',
    install: 'Asenna Shifty', installHint: 'Pidä työvuorot yhden napautuksen päässä.', installNow: 'Asenna sovellus',
    installManual: 'Avaa selaimen valikko · Lisää aloitusnäyttöön',
    offline: 'Olet offline-tilassa. Uudet vuoroluonnokset säilyvät laitteella yhteyden palautumiseen asti.',
    syncing: 'Synkronoidaan tallennettuja vuoroluonnoksia…', backTop: 'Takaisin ylös', contact: 'Ota yhteyttä kehittäjään',
    footerText: 'Sujuvampiin aamuihin ja varmempiin vuoronvaihtoihin.',
    menu: 'Valikko', close: 'Sulje', signout: 'Kirjaudu ulos', manager: 'Esihenkilö', worker: 'Tiimin jäsen',
    openApps: 'Avaa sovellusvalikko', closeApps: 'Sulje sovellusvalikko', apps: 'Sovellukset', tryApps: 'Kokeile muita sovelluksiani!',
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

export type Translation = (key: keyof typeof words.en) => string

export function initialLanguage(): Language {
  return navigator.language.toLowerCase().startsWith('fi') ? 'fi' : 'en'
}

export function formatTime(value: string, language: Language) {
  const date = new Date(value)
  if (language === 'fi')
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

export function formatTimeRange(startsAt: string, endsAt: string, language: Language) {
  return `${formatTime(startsAt, language)} – ${formatTime(endsAt, language)}`
}

export function formatDay(
  value: string,
  language: Language,
  options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' },
) {
  return new Intl.DateTimeFormat(language === 'fi' ? 'fi-FI' : 'en-GB', options).format(new Date(value))
}

# Shiftyn roadmap

Tavoitteena on selkeä ja luotettava **työnhakudemo**, ei valmis kaupallinen tuote. Demo on valmis, kun molemmat roolit, keskeiset työnkulut ja poikkeustilanteet toimivat julkaistussa ympäristössä, tekoälyapuri vastaa, ohjeet ovat ajan tasalla ja jäljellä olevat rajoitukset ovat näkyvissä.

## Kanban: mitä on tehty ja mitä seuraavaksi?

Arkkitehtuurin kokonaiskuva ja teknologiavärien selite ovat [ARCHITECTURE.md](ARCHITECTURE.md):ssä.

### ✅ Valmis koodissa

- [x] React- ja TypeScript-käyttöliittymä, roolikohtaiset työnkulut ja kaksikielisyys.
- [x] ASP.NET Core API, JWT-roolirajat sekä kehitys- ja tuotantotietokannan kytkennät.
- [x] PWA, selaimen offline-vuoroluonnokset ja Playwright-testit.
- [x] GitHub Actions-, Docker-, GitHub Pages- ja Render-konfiguraatiot.
- [x] Arkkitehtuurikartta ja sen teknologia- sekä tilaselitteet.

### 🚧 Varmistettava ennen valmista demoa

- [ ] Neon-, Render- ja GitHub Pages -asetukset sekä julkaistu demo toimivat päästä päähän.
- [ ] Oikea Groq-avain ja käytettävissä oleva malli toimivat julkaistussa API:ssa.
- [ ] PostgreSQL:n rinnakkaisuustesti ja julkaistun demon hyväksyntätestit on ajettu.
- [ ] Mobiili- ja työpöytänäkymät sekä PWA on tarkistettu oikeilla laitteilla.

### 🔄 Päivityskäytäntö

Kun jokin vaihe tai tekninen osa valmistuu, päivitä tämän Kanbanin tehtävä ja vaiheiden tilataulukko sekä [arkkitehtuurikartta](ARCHITECTURE.md) samalla kertaa. Pidä koodissa toteutettu ja julkaistussa ympäristössä varmennettu tila erillään; älä siirrä tehtävää valmiiksi pelkän konfiguraation perusteella.

## Vaiheet ja nykytila

| Vaihe | Sisältö | Tila |
| --- | --- | --- |
| 1. Perusta | React-käyttöliittymä, ASP.NET Core -API, työtilat ja kuvitteelliset lähtötiedot | Toteutettu koodissa |
| 2. Työnkulut | Vuorosuunnittelu, poissaolo ja sijainen, työntekijän vuoro ja tehtävälista | Toteutettu koodissa |
| 3. Kokeiltavuus | Kaksi erillistä demoroolia, arvottavat tilanteet, roolikohtainen opastus ja uloskirjautuminen | Toteutettu koodissa; tarkista testitulokset |
| 4. Laatu | Kielten ja ulkoasun viimeistely, automaattiset testit ja laitetarkistukset | Lint, build, selaintestit, PWA-testi ja muistitietokannan integraatiot läpäisty; PostgreSQL:n rinnakkaisuustesti ja oikeiden laitteiden tarkistus tekemättä |
| 5. Julkaisu | GitHub Pages, Render, Neon ja Groq | Omistajan asetukset ja julkaistun demon tarkistus tarvitaan; julkaisua ei ole tässä vahvistettu |
| 6. Valmis demo | Molemmat roolit, työnkulut, poikkeus ja AI toimivat julkaistuna; dokumentaatio ja rajoitukset vastaavat todellisuutta | Valmis vasta hyväksyntätarkistusten jälkeen |

## Ennen aloittamista

Tarvitset GitHub-, Render-, Neon- ja Groq-tilit sekä oikeuden muuttaa tämän repositorion asetuksia. Käyttöliittymä ja API voivat olla maksuttomilla tasoilla, mutta palvelujen ehdot, kiintiöt ja mahdolliset maksut muuttuvat: tarkista ne palveluista ennen käyttöönottoa.

**Älä lähetä kenellekään salaisuuksia äläkä lisää niitä koodiin, commitiin, README:hen tai selaimeen.** Jos avain tai tietokantasalasana paljastuu, peruuta tai vaihda se palveluntarjoajalla ja päivitä asetukset. Demotunnukset ovat tarkoituksella julkisia; ne eivät suojaa mitään oikeaa aineistoa.

### Mitä arvoja tarvitaan?

| Arvo | Mistä | Minne | Salainen? |
| --- | --- | --- | --- |
| `DATABASE_URL` | Neonin PostgreSQL-yhteysmerkkijono | Renderin API-palvelun Environment | Kyllä: sisältää tietokannan tunnukset |
| `JWT_SECRET` | Render generoi blueprintfilen perusteella | Renderin API-palvelun Environment | Kyllä |
| `GROQ_API_KEY` | Groq Consolen API Keys | Renderin API-palvelun Environment | Kyllä |
| `GROQ_MODEL` | Groqin käytettävissä olevan mallin tunnus; oletus `openai/gpt-oss-20b` | Tarvittaessa Renderin API-palvelun Environment | Ei, mutta avain on salainen |
| `ALLOWED_ORIGINS` | Julkaistun käyttöliittymän origin, esim. `https://hiltunenjuho.github.io` | Renderin API-palvelun Environment | Ei |
| `VITE_API_URL` | Renderin julkaistun API:n HTTPS-osoite | GitHub Actionsin **variable** | Ei; päätyy selaimen koodiin |

Älä laita salaisuuksia `VITE_`-alkuisiin muuttujiin. `ALLOWED_ORIGINS` on pelkkä origin ilman `/shifty-demo/`-polkua ja ilman loppuviivaa; useita origineja voi erottaa pilkulla. `VITE_API_URL` on API:n todellinen origin ilman loppuviivaa, esim. `https://oma-palvelu.onrender.com`.

## 1. Luo Neon-tietokanta

1. Avaa [Neon Console](https://console.neon.tech/) ja luo tätä demoa varten uusi projekti ja PostgreSQL-tietokanta. Käytä erillistä demoympäristöä ja vain kuvitteellisia tietoja.
2. Valitse projektissa **Connect** ja kopioi PostgreSQL-yhteysmerkkijono. Se on yleensä muotoa `postgresql://käyttäjä:salasana@palvelin/tietokanta?sslmode=require`. Käytä palvelun antamaa oikeaa arvoa, älä tätä esimerkkiä.
3. Säilytä arvo vain palvelun salaisuusasetuksissa. Se syötetään seuraavassa vaiheessa `DATABASE_URL`-arvoksi. API vaatii tuotannossa TLS-yhteyden PostgreSQL:ään.

Ohje: [Neon: Connect from any application](https://neon.com/docs/connect/connect-from-any-app).

## 2. Ota API käyttöön Renderissä

1. Avaa [Render Dashboard](https://dashboard.render.com/), yhdistä GitHub-tili ja anna Renderille pääsy tähän repositorioon.
2. Luo uusi **Blueprint** tästä repositoriosta. Repossa oleva `render.yaml` määrittää Dockerilla rakennettavan `shifty-api`-palvelun ja `/health`-tarkistuksen.
3. Syötä Blueprintin pyytämään `DATABASE_URL`-kenttään Neonin yhteysmerkkijono. Syötä `GROQ_API_KEY` seuraavan vaiheen jälkeen tai heti, jos avain on jo luotu. `sync: false` -arvoja kysytään Blueprintin luonnissa; olemassa olevan palvelun arvoja muutetaan palvelun **Environment**-näkymässä.
4. Varmista Environment-näkymässä: `ASPNETCORE_ENVIRONMENT=Production`, `DATABASE_URL`, vähintään 32-merkkinen Renderin generoima `JWT_SECRET` ja oikea `ALLOWED_ORIGINS`. Blueprintin origin on `https://hiltunenjuho.github.io`; muuta se, jos Pagesin osoite on eri.
5. Tallenna muutokset ja käynnistä uusi deploy Renderin käyttöliittymän ohjeiden mukaan. Odota, että build ja health check onnistuvat.
6. Kopioi palvelun todellinen julkinen HTTPS-osoite. Avaa selaimessa osoite, jonka perässä on `/health`: vastauksessa pitäisi näkyä `{"status":"ok"}`. Tämä osoite tarvitaan GitHub-asetukseen.

Render generoi `JWT_SECRET`-arvon vain palvelimen käyttöön; sitä ei tarvitse kopioida GitHubiin. Älä korvaa sitä esimerkkisalaisuudella. Ilmainen palvelu voi nukahtaa, jolloin ensimmäinen pyyntö kestää tavallista kauemmin.

Ohje: [Render Blueprints](https://render.com/docs/blueprint-spec), [Render environment variables](https://render.com/docs/configure-environment-variables).

## 3. Aktivoi tekoälyapuri Groqissa

Groq-avain tarvitaan, jotta API voi pyytää ulkoiselta kielimallilta vuorosuunnitteluehdotuksia. Ilman avainta AI-näkymä ilmoittaa, ettei palvelua ole määritetty; tavalliset vuorot ja sijaisprosessi eivät tarvitse avainta. Avain on palvelun omistajan tunniste ja sen käyttö voi kuluttaa kiintiötä tai aiheuttaa maksuja.

1. Kirjaudu [Groq Consoleen](https://console.groq.com/), tarkista tilin käyttörajat ja mahdolliset laskutusasetukset.
2. Avaa **API Keys**, luo erillinen avain tälle demolle ja kopioi se turvallisesti.
3. Avaa Renderissä Shifty-API-palvelun **Environment**, lisää tai päivitä `GROQ_API_KEY` ja tallenna/deployaa palvelu uudelleen. Älä lisää avainta GitHub Actionsiin tai frontendin muuttujiin.
4. Oletusmalli on `openai/gpt-oss-20b`. Varmista [Groqin malliluettelosta](https://console.groq.com/docs/models), että se on käytettävissä tililläsi. Jos ei, valitse palvelun kanssa yhteensopiva käytettävissä oleva malli ja aseta sen täsmällinen tunnus Renderin `GROQ_MODEL`-muuttujaan. Testaa, että se palauttaa sovelluksen edellyttämän JSON-muotoisen vastauksen.
5. Kun frontend on julkaistu, kirjaudu esihenkilönä ja avaa **AI-suunnittelija**. Pyydä esimerkiksi kuvitteellista vuoroa myöhemmälle päivälle. Varmista, että saat vastauksen; jos saat ehdotuksen, tarkista se ja hyväksy vasta erikseen. Palveluntarjoajan virhe, aikakatkaisu tai käyttöraja näytetään virheenä.

API lähettää Groqille käyttäjän kirjoittaman pyynnön sekä rajatun pseudonymisoidun tiedon osaamisista, vuoroista ja saatavuuksista. Älä kirjoita pyyntöön oikeita henkilötietoja tai luottamuksellista aineistoa. Lue myös [Groqin API-ohje](https://console.groq.com/docs/quickstart) ja [käyttörajoitukset](https://console.groq.com/docs/rate-limits).

## 4. Julkaise käyttöliittymä GitHub Pagesiin

1. Varmista, että repositorio on GitHubissa ja tarvittavat muutokset ovat `main`-haarassa. Nykyinen Vite-asetus ja PWA käyttävät polkua `/shifty-demo/`; jos repositorion nimi muuttuu, päivitä nämä polut ennen julkaisua.
2. Avaa repositorion **Settings → Pages** ja valitse **Build and deployment → Source → GitHub Actions**.
3. Avaa **Settings → Secrets and variables → Actions → Variables** ja lisää repository variable `VITE_API_URL`, jonka arvona on Renderistä kopioitu API:n HTTPS-origin ilman loppuviivaa. Tämä ei ole salaisuus.
4. Avaa **Actions → Publish Shifty to GitHub Pages** ja valitse **Run workflow**, tai työnnä muutokset `main`-haaraan. Workflow asentaa riippuvuudet, rakentaa frontendin ja API:n, ajaa selaintestit, PWA-testin sekä PostgreSQL-integraatiotestit ja julkaisee vasta onnistumisen jälkeen.
5. Tarkista workflow'n tulokset ja Pagesin todellinen osoite. Avaa julkaistu sovellus, kirjaudu molemmilla demorooleilla ja tarkista verkkoselaimen toiminta. Jos muutit API-osoitteen, käynnistä frontendin build ja deploy uudelleen: `VITE_API_URL` sisällytetään buildiin.

Ohje: [GitHub Pages: custom GitHub Actions workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## 5. Tarkista valmis demo

1. Aja README:n lint-, build- ja testikomennot. Integraatiotestien PostgreSQL-lukitustesti edellyttää erillistä testitietokantaa; GitHub Actions luo sellaisen workflow'ta varten. Simuloitu AI-testipalvelu ei todista oikean Groq-yhteyden toimivuutta.
2. Testaa julkaistussa demossa esihenkilön kirjautuminen, vuoron luonti ja poissaolon ratkaisu myös silloin, kun sijaista ei löydy. Arvo demotilanne ja varmista, ettei arpominen itsessään muuta tietoja.
3. Kirjaudu ulos ja työntekijänä sisään. Tarkista Ainon oman vuoron tehtävät ja työaikakirjaus sekä se, ettei toisen työntekijän vuoroa voi muuttaa. Huomaa, että roolien työtilat ovat erilliset.
4. Tarkista molemmilla rooleilla opastuksen ohitus, uudelleenavaus ja istuntokohtainen muistaminen, molemmat kielet sekä mobiili- ja työpöytänäkymät.
5. Tarkista oikea AI-yhteys vaiheen 3 mukaisesti, Pagesin ja Renderin lokit virhetilanteissa sekä README:n todelliset demo- ja lähdekoodilinkit. Päivitä tämän roadmapin tilat vasta tarkistusten jälkeen.

## Tunnetut rajaukset

- Työtilat ja tiimit ovat kuvitteellisia. Julkisia demotunnuksia ei saa käyttää oikeaan työhön.
- Demokirjautuminen luo joka kerta uuden eristetyn työtilan. Vierastoken vanhenee kahdeksassa tunnissa ja työtilat siivotaan aikaisintaan 24 tunnin jälkeen, tunnin välein tai palvelun käynnistyessä.
- `EnsureCreated` luo puuttuvan tietokantaskeeman mutta ei päivitä olemassa olevaa skeemaa. Jos skeema muuttuu käytössä olevaan tietokantaan, suunnittele migraatio ja varmuuskopiointi ennen deployta; älä poista olemassa olevaa tietokantaa automaattisesti. Myös mahdollinen vanha käyttäjätunnus `demo-worker` voi vaatia omistajan selvitystä ennen käyttöönottoa.
- Offline-luonnokset säilyvät selaimessa, mutta eivät tee API:sta offline-tilassa käytettävää. PWA-asennus ja mobiililaitteiden toiminta on tarkistettava oikeilla laitteilla.
- Groqin mallit, kiintiöt ja saatavuus voivat muuttua. Testaa oikealla palvelulla ennen demon jakamista.

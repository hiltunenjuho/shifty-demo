# Shiftyn roadmap

Tavoitteena on selkeä ja luotettava **työnhakudemo**, ei valmis kaupallinen tuote. Demo on nyt hyväksytty: molemmat roolit, keskeiset työnkulut ja poikkeustilanteet toimivat julkaistussa ympäristössä, tekoälyapuri vastaa, ohjeet vastaavat nykykoodia ja jäljellä olevat rajaukset on kuvattu.

## Kanban: mitä on tehty ja mitä seuraavaksi?

Arkkitehtuurin kokonaiskuva ja teknologiavärien selite ovat [ARCHITECTURE.md](ARCHITECTURE.md):ssä.

### ✅ Valmis koodissa

- [x] React- ja TypeScript-käyttöliittymä, roolikohtaiset työnkulut ja kaksikielisyys.
- [x] ASP.NET Core API, JWT-roolirajat sekä kehitys- ja tuotantotietokannan kytkennät.
- [x] PWA, selaimen offline-vuoroluonnokset ja Playwright-testit.
- [x] Docker- ja Render-konfiguraatiot frontendille ja API:lle.
- [x] Arkkitehtuurikartta ja sen teknologia- sekä tilaselitteet.
- [x] Repositorion rakenne on siivottu: frontend, API, testit, julkaisukonfiguraatio ja dokumentaatio on rajattu selkeisiin kokonaisuuksiin.

### ✅ Hyväksytty julkaisussa

- [x] Neon- ja Render-asetukset sekä julkaistu demo toimivat päästä päähän.
- [x] Oikea Groq-avain ja käytettävissä oleva malli toimivat julkaistussa API:ssa.
- [x] PostgreSQL:n rinnakkaisuustesti ja julkaistun demon hyväksyntätestit on ajettu.
- [x] Mobiili- ja työpöytänäkymät sekä PWA on tarkistettu oikeilla laitteilla.

### 🔄 Päivityskäytäntö

Kun koodi, infrastruktuuri tai hyväksyntä muuttuu, päivitä tämän Kanbanin tehtävä, vaiheiden tilataulukko, [README](README.md) ja [arkkitehtuurikartta](ARCHITECTURE.md) samalla kertaa. Pidä koodissa toteutettu ja julkaistussa ympäristössä varmennettu tila erillään; älä merkitse hyväksyntää valmiiksi pelkän konfiguraation perusteella.

## Vaiheet ja nykytila

| Vaihe | Sisältö | Tila |
| --- | --- | --- |
| 1. Perusta | React-käyttöliittymä, ASP.NET Core -API, työtilat ja kuvitteelliset lähtötiedot | Toteutettu koodissa |
| 2. Työnkulut | Vuorosuunnittelu, poissaolo ja sijainen, työntekijän vuoro ja tehtävälista | Toteutettu koodissa |
| 3. Kokeiltavuus | Kaksi erillistä demoroolia, arvottavat tilanteet, roolikohtainen opastus ja uloskirjautuminen | Toteutettu, testattu ja hyväksytty |
| 4. Laatu | Kielten ja ulkoasun viimeistely, automaattiset testit, PostgreSQL-rinnakkaisuus ja laitetarkistukset | Lint, build, selain-, PWA- ja integraatiotestit sekä oikeat laitetarkistukset hyväksytty |
| 5. Julkaisu | Render, Neon ja Groq | Julkaistu ja tarkistettu päästä päähän |
| 6. Valmis demo | Molemmat roolit, työnkulut, poikkeus ja AI toimivat julkaistuna; dokumentaatio ja rajoitukset vastaavat todellisuutta | Hyväksytty |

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
| `ALLOWED_ORIGINS` | Renderin käyttöliittymän HTTPS-origin | Renderin API-palvelun Environment; Blueprint viittaa frontend-palveluun | Ei |
| `VITE_API_URL` | Renderin julkaistun API:n HTTPS-osoite | Renderin frontend-palvelun Environment; Blueprint viittaa API-palveluun | Ei; päätyy selaimen koodiin |

Älä laita salaisuuksia `VITE_`-alkuisiin muuttujiin. `ALLOWED_ORIGINS` on pelkkä origin ilman polkua ja loppuviivaa; useita origineja voi erottaa pilkulla. `VITE_API_URL` on API:n todellinen origin ilman loppuviivaa, esim. `https://oma-palvelu.onrender.com`.

## 1. Luo Neon-tietokanta

1. Avaa [Neon Console](https://console.neon.tech/) ja luo tätä demoa varten uusi projekti ja PostgreSQL-tietokanta. Käytä erillistä demoympäristöä ja vain kuvitteellisia tietoja.
2. Valitse projektissa **Connect** ja kopioi PostgreSQL-yhteysmerkkijono. Se on yleensä muotoa `postgresql://käyttäjä:salasana@palvelin/tietokanta?sslmode=require`. Käytä palvelun antamaa oikeaa arvoa, älä tätä esimerkkiä.
3. Säilytä arvo vain palvelun salaisuusasetuksissa. Se syötetään seuraavassa vaiheessa `DATABASE_URL`-arvoksi. API vaatii tuotannossa TLS-yhteyden PostgreSQL:ään.

Ohje: [Neon: Connect from any application](https://neon.com/docs/connect/connect-from-any-app).

## 2. Ota palvelut käyttöön Renderissä

1. Avaa [Render Dashboard](https://dashboard.render.com/), yhdistä GitHub-tili ja anna Renderille pääsy tähän repositorioon.
2. Vie muutokset GitHubin `main`-haaraan ja luo uusi **Blueprint** tästä repositoriosta. `render.yaml` määrittää Dockerilla rakennettavan `shifty-api`-palvelun Frankfurtissa, `/health`-tarkistuksen sekä `shifty-demo`-staattisen sivuston.
3. Syötä Blueprintin pyytämään `DATABASE_URL`-kenttään Neonin yhteysmerkkijono. Syötä `GROQ_API_KEY` seuraavan vaiheen jälkeen tai heti, jos avain on jo luotu. `sync: false` -arvoja kysytään Blueprintin luonnissa; olemassa olevan palvelun arvoja muutetaan palvelun **Environment**-näkymässä.
4. Varmista API:n Environment-näkymässä: `ASPNETCORE_ENVIRONMENT=Production`, `DATABASE_URL`, vähintään 32-merkkinen Renderin generoima `JWT_SECRET` ja oikea `ALLOWED_ORIGINS`. Blueprint viittaa frontendin Render-osoitteeseen; frontendin `VITE_API_URL` viittaa API:n Render-osoitteeseen.
5. Odota molempien palvelujen deployta. Avaa API:n julkinen HTTPS-osoite polulla `/health`: vastauksessa pitäisi näkyä `{"status":"ok"}`. Avaa myös frontendin Render-osoite ja tarkista kirjautuminen.
6. Jos käytät omaa verkkotunnusta, lisää sen origin API:n `ALLOWED_ORIGINS`-asetukseen. Jos API-osoite muuttuu, varmista frontendin `VITE_API_URL` ja deployaa frontend uudelleen. Blueprint-viittaukset päivittyvät Blueprint-synkronoinnissa.

Render generoi `JWT_SECRET`-arvon vain palvelimen käyttöön; sitä ei tarvitse kopioida GitHubiin. Älä korvaa sitä esimerkkisalaisuudella. Ilmainen palvelu voi nukahtaa, jolloin ensimmäinen pyyntö kestää tavallista kauemmin.

Ohje: [Render Blueprints](https://render.com/docs/blueprint-spec), [Render environment variables](https://render.com/docs/configure-environment-variables).

## 3. Aktivoi tekoälyapuri Groqissa

Groq-avain tarvitaan, jotta API voi pyytää ulkoiselta kielimallilta vuorosuunnitteluehdotuksia. Ilman avainta AI-näkymä ilmoittaa, ettei palvelua ole määritetty; tavalliset vuorot ja sijaisprosessi eivät tarvitse avainta. Avain on palvelun omistajan tunniste ja sen käyttö voi kuluttaa kiintiötä tai aiheuttaa maksuja.

1. Kirjaudu [Groq Consoleen](https://console.groq.com/), tarkista tilin käyttörajat ja mahdolliset laskutusasetukset.
2. Avaa **API Keys**, luo erillinen avain tälle demolle ja kopioi se turvallisesti.
3. Avaa Renderissä Shifty-API-palvelun **Environment**, lisää tai päivitä `GROQ_API_KEY` ja tallenna/deployaa palvelu uudelleen. Älä lisää avainta frontendin muuttujiin.
4. Oletusmalli on `openai/gpt-oss-20b`. Varmista [Groqin malliluettelosta](https://console.groq.com/docs/models), että se on käytettävissä tililläsi. Jos ei, valitse palvelun kanssa yhteensopiva käytettävissä oleva malli ja aseta sen täsmällinen tunnus Renderin `GROQ_MODEL`-muuttujaan. Testaa, että se palauttaa sovelluksen edellyttämän JSON-muotoisen vastauksen.
5. Kun frontend on julkaistu, kirjaudu esihenkilönä ja avaa **AI-suunnittelija**. Pyydä esimerkiksi kuvitteellista vuoroa myöhemmälle päivälle. Varmista, että saat vastauksen; jos saat ehdotuksen, tarkista se ja hyväksy vasta erikseen. Palveluntarjoajan virhe, aikakatkaisu tai käyttöraja näytetään virheenä.

API lähettää Groqille käyttäjän kirjoittaman pyynnön sekä rajatun pseudonymisoidun tiedon osaamisista, vuoroista ja saatavuuksista. Älä kirjoita pyyntöön oikeita henkilötietoja tai luottamuksellista aineistoa. Lue myös [Groqin API-ohje](https://console.groq.com/docs/quickstart) ja [käyttörajoitukset](https://console.groq.com/docs/rate-limits).

## 4. Tarkista käyttöliittymän julkaisu Renderissä

1. Avaa Blueprintin luoman `shifty-demo`-palvelun deploy-loki ja varmista, että build onnistui. Render julkaisee uuden version, kun valittuun haaraan työnnetään muutoksia.
2. Avaa Renderin ilmoittama frontend-osoite ja tarkista molempien demoroolien kirjautuminen. Pidä varmistettu osoite [README](README.md):ssä ajan tasalla.
3. Frontendin build ei automaattisesti aja lint- tai testikomentoja; ne ajetaan erikseen ennen demon hyväksymistä. Jos `VITE_API_URL` muuttuu, deployaa frontend uudelleen, sillä osoite sisällytetään buildiin.

Ohje: [Render Static Sites](https://render.com/docs/static-sites).

## 5. Tarkista valmis demo

1. Aja README:n lint-, build- ja testikomennot. Integraatiotestien PostgreSQL-lukitustesti edellyttää erillistä testitietokantaa. Simuloitu AI-testipalvelu ei todista oikean Groq-yhteyden toimivuutta.
2. Testaa julkaistussa demossa esihenkilön kirjautuminen, vuoron luonti ja poissaolon ratkaisu myös silloin, kun sijaista ei löydy. Arvo demotilanne ja varmista, ettei arpominen itsessään muuta tietoja.
3. Kirjaudu ulos ja työntekijänä sisään. Tarkista Ainon oman vuoron tehtävät ja työaikakirjaus sekä se, ettei toisen työntekijän vuoroa voi muuttaa. Huomaa, että roolien työtilat ovat erilliset.
4. Tarkista molemmilla rooleilla opastuksen ohitus, uudelleenavaus ja istuntokohtainen muistaminen, molemmat kielet sekä mobiili- ja työpöytänäkymät.
5. Tarkista oikea AI-yhteys vaiheen 3 mukaisesti, Renderin lokit virhetilanteissa sekä README:n todelliset demo- ja lähdekoodilinkit. Päivitä tämän roadmapin tilat vasta tarkistusten jälkeen.

## Tunnetut rajaukset

- Työtilat ja tiimit ovat kuvitteellisia. Julkisia demotunnuksia ei saa käyttää oikeaan työhön.
- Demokirjautuminen luo joka kerta uuden eristetyn työtilan. Vierastoken vanhenee kahdeksassa tunnissa ja työtilat siivotaan aikaisintaan 24 tunnin jälkeen, tunnin välein tai palvelun käynnistyessä.
- `EnsureCreated` luo puuttuvan tietokantaskeeman mutta ei päivitä olemassa olevaa skeemaa. Jos skeema muuttuu käytössä olevaan tietokantaan, suunnittele migraatio ja varmuuskopiointi ennen deployta; älä poista olemassa olevaa tietokantaa automaattisesti. Myös mahdollinen vanha käyttäjätunnus `demo-worker` voi vaatia omistajan selvitystä ennen käyttöönottoa.
- Offline-luonnokset säilyvät selaimessa, mutta eivät tee API:sta offline-tilassa käytettävää. PWA-ominaisuuksien lopullinen käytettävyys riippuu selaimesta, HTTPS-yhteydestä ja Service Workerin käyttöönotosta.
- Groqin mallit, kiintiöt ja saatavuus voivat muuttua. Julkaisu on hyväksytty nykyisellä asetuksella, mutta palveluntarjoajan muutos voi edellyttää uuden mallin tai käyttörajojen tarkistusta.

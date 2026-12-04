<p align="center"><img src="public/shifty-mark.svg" alt="Shifty" width="72" height="72" /></p>

# Shifty

**Juhon Siivousyrityksen vuorosuunnittelu, poissaolojen paikkailu, Game Mode ja työntekijän oma vuoronäkymä yhdessä demossa.**

Shifty on erästä työhakemusta varten rakennettu selainpohjainen minidemo kuvitteellisen siivoustiimin päivittäiseen työvuorojen hallintaan. Esihenkilön oletusnäkymä on Dashboard, jonka jälkeen päävälilehdillä avautuvat Kalenterit, Tiimi, Insights ja AI. Työntekijä näkee vain oman vuoronsa, tehtävälistansa, työaikansa ja pyynnöt.

**AI on osa vuorosuunnittelua:** chatti käyttää Groq-palvelua, jos palvelimella on `GROQ_API_KEY`; ilman avainta tai palveluntarjoajavirheessä sama rajapinta käyttää determinististä reittioptimointimoottoria. AI tasapainottaa työkuormaa, lyhentää kohteiden välisiä kilometrejä ja minuutteja sekä säilyttää lounasikkunat. Jokainen ehdotus näyttää vanhan ja uuden kohteen, vaikutuksen työaikaan ja erillisen kalenteriesikatselun; muutoksia ei tallenneta ilman **Hyväksy muutokset** -toimintoa.

> Kaikki tiimit, henkilöt ja tilanteet ovat kuvitteellisia. Älä syötä oikeita henkilötietoja tai luottamuksellisia tietoja. Demoa ei yhdistetä oikeisiin yritysjärjestelmiin.

## Kokeile

- **Demolinkki:** [shifty-demo.onrender.com](https://shifty-demo.onrender.com/) — julkaistu demo on hyväksytty työpöydällä ja mobiililaitteilla.
- **Lähdekoodi:** [github.com/hiltunenjuho/shifty-demo](https://github.com/hiltunenjuho/shifty-demo).

| Rooli | Käyttäjätunnus | Salasana |
| --- | --- | --- |
| Esihenkilö | `demo` | `ShiftyDemo2026!` |
| Työntekijä (Aino Laine) | `demo-worker` | `ShiftyDemo2026!` |

Tunnukset ovat julkisia ja tarkoitettu **vain demoon**. Kirjautumissivulla voi käyttää myös roolikohtaisia pikapainikkeita. Jokainen demokirjautuminen luo erillisen tilapäisen työtilan: esihenkilön tekemät muutokset eivät siirry työntekijän näkymään eikä toisen kokeilijan tietoihin. Istunto vanhenee kahdeksassa tunnissa; työtila poistetaan aikaisintaan 24 tunnin jälkeen siivouksen yhteydessä. Valikon **Kirjaudu ulos** mahdollistaa roolin vaihtamisen.

Ensimmäisellä kirjautumisella näytetään roolikohtainen opastus. Sen voi ohittaa tai avata valikosta uudelleen. Valinta muistetaan roolikohtaisesti saman selaimen välilehti-istunnon ajan.

### Esimerkkityönkulut

1. Kirjaudu esihenkilönä. **Dashboard** näyttää päivän kokonaisuuden, tulevat vuorot, työkuorman ja poissaolon.
2. Avaa **Kalenterit** ja vaihda Viikko/Kuukausi-näkymää tai suodata kohteen tai työntekijän mukaan. Vahvistettu, paikattu, ristiriitainen, lounas, siirtymä ja esikatseltu ehdotus erottuvat tekstillä ja värein.
3. Avaa **Game Mode**, valitse skenaario ja siirry Inboxiin. Ratkaise tehtävä yhden klikkauksen AI-ratkaisulla tai suoraan kalenterissa.
4. Avaa **AI**, tee vapaamuotoinen pyyntö tai valitse **Optimoi viikko** / **Luo seuraavan kuukauden vuorot**. Tarkista muutoslista ja valitse **Esikatsele kalenterissa** ennen hyväksyntää.
5. Kirjaudu ulos tai vaihda roolia: työntekijänä Aino näkee vain omat vuorot, tehtävät, kellotuksen sekä vapaa-/vuoronvaihtopyynnön.

Esihenkilö voi myös lisätä työntekijöitä ja kohteita, kirjata saatavuutta, luoda toistuvia vuoroja, katsoa viikkoanalytiikkaa ja tapahtumahistoriaa sekä käyttää tekoälysuunnittelijaa. Tekoälyn ehdotukset validoidaan eikä niitä tallenneta ilman erillistä hyväksyntää. Rekisteröityneet esihenkilötilit voivat luoda kertakäyttöisiä kutsuja, joilla työntekijä liittyy samaan työtilaan; kutsuja ei voi luoda väliaikaisessa demotyötilassa.

## Kuvitteellinen tiimi ja kaupungin kohteet

Viisi tiimiläistä huolehtii 12 kuvitteellisesta kohteesta eri Helsingin alueilla. Kohteilla on alue- ja koordinaattitieto, joista API laskee realistiset kuvitteelliset kilometri- ja siirtymäajat. Työntekijöille on tallennettu usean käynnin työpäiviä, 30 minuutin lounasikkunoita ja yksi jo paikkailtu Ainon poissaolo. Tiimin jäseniltä ei vaadita erillisiä osaamislistoja: vuoronjakoon vaikuttavat saatavuus, kuormitus, päällekkäisyydet, lounas ja reitti.

## Mitä projekti sisältää

- **Tilat ja tunnistus:** kirjautuminen, uuden esihenkilötyötilan rekisteröinti, kertakäyttöiset työntekijäkutsut sekä väliaikaiset erilliset demotyötilat.
- **Työnjohto:** vuorojen luonti, muokkaus, peruuttaminen ja viikkotoisto; työntekijöiden, 12 alueellisen kohteen, koordinaattien ja saatavuuden hallinta.
- **Kalenteri:** viikko- ja kuukausinäkymä, kohde- ja työntekijäsuodatus, työkuorma sekä selkeä vuorotilojen värikoodaus.
- **Game Mode ja Inbox:** skenaariovalinta, ilmoitusbadge, avattava tehtäväkortti ja AI- tai käsinratkaisu.
- **Poikkeustilanteet:** saatavuuden, työkuorman ja päällekkäisyyksien tarkistus, sijaisten etsintä ja vuoron siirto.
- **Työntekijätyönkulku:** omien vuorojen näkyminen, työaikakirjaus, tehtävälista sekä vuoronvaihto-, vapaa- ja poissaolopyyntö.
- **Tilannekuva:** ilmoitukset, tapahtumahistoria, viikkotason työkuormatilasto ja Insightsin AI-yhteenveto.
- **AI, reitit ja PWA:** Groq + deterministinen etäisyysoptimointi, kuukausisuunnitelma, näkyvä muutoslista, kalenteriesikatselu ja hyväksyntä ennen tallennusta sekä asennettava sovelluskuori ja käyttäjäkohtainen offline-vuoroluonnosjono.
- **Ulkoasu:** pistettömään SVG-logoon yhdistetty brändi, syvä karmiininpunainen paletti sekä tumman ja vaalean teeman kontrastikorjaukset. FI näyttää 24 tunnin kellon (`08:00`) ja EN 12 tunnin kellon (`8:00 AM`).
- **Rajaus:** tavoitteena on toimiva kuvitteellinen työnhakudemo, ei tuotantotason siivousyrityksen järjestelmä.

## Käynnistä paikallisesti

Tarvitset Node.js:n (Render-build käyttää versiota 22), npm:n ja .NET 10 SDK:n. Komennot suoritetaan projektin juuresta PowerShellissä.

1. Asenna riippuvuudet: `npm ci`.
2. Käynnistä API ensimmäisessä terminaalissa:

   ```powershell
   $env:ASPNETCORE_ENVIRONMENT = 'Development'
   dotnet run --project api\Shifty.Api\Shifty.Api.csproj --urls http://localhost:5080
   ```

3. Käynnistä käyttöliittymä toisessa terminaalissa: `npm run dev`.
4. Avaa Viten ilmoittama osoite, normaalisti [localhost:5173](http://localhost:5173/).

Paikallinen Development-API käyttää oletuksena muistissa olevaa tietokantaa; tiedot katoavat API:n uudelleenkäynnistyksessä. Se ei tarvitse tietokantaa eikä salaisuuksia ydintoimintoihin. `GROQ_API_KEY` aktivoi kielimallin; ilman sitä AI-chat, optimointi ja kuukausisuunnitelma toimivat deterministisellä sääntömoottorilla. Käytä vain kuvitteellisia tietoja. Tuotantoon tarvitaan PostgreSQL ja erillinen JWT-salaisuus; katso [ROADMAP](ROADMAP.md).

Jos kehität PostgreSQL-yhteydellä, kopioi ympäristömuuttujien nimet [api/.env.example](api/.env.example)-tiedostosta ja aseta arvot API-prosessin ympäristöön. ASP.NET Core ei lataa projektin `.env`-tiedostoa automaattisesti. Käytä paikalliseen kehitykseen ja testaukseen erillistä tietokantaa tai Neon-haaraa, älä tuotantotietokantaa. [neon.ts](neon.ts) määrittää valinnaisen `@neon/config`-haarapolitiikan, mutta ei siirrä yhteysmerkkijonoa API-prosessiin. Renderissä salaisuudet asetetaan palvelun Environment-näkymässä; yhteysmerkkijonoa ei pidä lisätä repositorioon.

## Testaus

```powershell
npm run lint
npm run build
npm run test:e2e -- --workers=1
npm run test:integration
npm run test:pwa
```

Testit käyttävät Playwrightia ja paikallisesti asennettua Chromea. PWA-testi tarvitsee ensin onnistuneen buildin. Integraatiotesti käyttää oletuksena muistitietokantaa ja simuloitua AI-palveluntarjoajaa; PostgreSQL:n rinnakkaisuustesti tarvitsee erillisen testitietokannan `SHIFTY_TEST_DATABASE_URL`-muuttujassa. Älä käytä tuotantotietokantaa testaukseen.

Lint, frontend- ja Release API-build, sekä tosisovelluksen työpöytäläpikäynti (1280×800) ja mobiililäpikäynti (390×844) tarkistetaan jokaisen laajemman UI- ja AI-muutoksen yhteydessä. Skenaario-, AI-chat-, kuukausi-, esikatselu-, hyväksyntä-, sekä kalenteri-, rooli-, teema- ja info-dialogityönkulut kuuluvat hyväksyntään.

## Toteutus

- **Käyttöliittymä:** React, TypeScript ja Vite; suomi ja englanti sekä asennettava PWA.
- **Palvelin:** ASP.NET Core 10 -minimal API, JWT-tunnistautuminen, roolirajat, pyyntörajat ja työtilakohtainen tietojen rajaus.
- **Tietokanta:** PostgreSQL tuotannossa; EF Core InMemory paikallisessa kehityksessä ilman tietokantayhteyttä.
- **AI:** palvelimen kautta käytettävä Groq sekä deterministinen sääntömoottorifallback. Palvelulle lähetetään käyttäjän pyyntö ja rajattu pseudonymisoitu vuorosuunnittelukonteksti; avain ei kuulu selaimeen. Koko kuukauden ehdotukset tarkistetaan ennen hyväksyntää.
- **Offline:** asennettu sovelluskuori ja paikallisesti jonotetut uudet vuoroluonnokset. API-vastauksia ei tallenneta offline-välimuistiin.
- **Erillisyys:** jokainen demokirjautuminen saa oman väliaikaisen työtilan; rekisteröity työtila voi jakaa tietonsa kutsuttujen työntekijätilien kanssa.

## Repositorion rakenne

| Polku | Vastuu |
| --- | --- |
| `src/` | React-käyttöliittymä, API-asiakas ja tyypit; käynnistys tapahtuu `main.tsx`-tiedostosta |
| `api/Shifty.Api/` | ASP.NET Core -minimal API; `Program.cs` kytkee tietokannan, JWT:n, CORS:n, rajoitukset ja endpoint-moduulit |
| `api/Dockerfile` | API:n monivaiheinen .NET 10 -julkaisukuva |
| `e2e/` | Mockatut selain- ja käyttöliittymätestit |
| `integration/` | API-, selain-, rinnakkaisuus- ja simuloidun AI-palvelun integraatiotestit |
| `pwa/` | Tuotantobuildin offline- ja asennusresurssien testi |
| `public/` | PWA-ikonit ja muut suoraan julkaistavat resurssit |
| `vite.config.ts` | Frontend, build ja PWA:n Workbox-konfiguraatio |
| `render.yaml` | Renderin frontend- ja API-palvelut sekä niiden ympäristömuuttujien viittaukset |
| `neon.ts` | Valinnainen Neon-haarojen elinkaari- ja `@neon/config`-asetus |

Arkkitehtuuri ja pääpolut on kuvattu yksityiskohtaisemmin [ARCHITECTURE.md](ARCHITECTURE.md):ssä.

## Rajaukset ja jatkotoimet

Julkaisun, tarvittavien salaisten arvojen ja hyväksymisen operatiiviset ohjeet sekä tunnetut rajaukset kuvataan [roadmapissa](ROADMAP.md). Tuotantotietokannan skeema luodaan edelleen `EnsureCreated`-toiminnolla, ei migraatioilla: olemassa olevaa skeemaa ei päivitetä automaattisesti. Ilmaispalvelujen käyttörajoitukset, saatavuus ja mahdolliset maksut on tarkistettava palveluntarjoajilta.

Lisenssi: [MIT](LICENSE).

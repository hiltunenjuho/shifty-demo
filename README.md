# Shifty

**Työnjohdon vuorosuunnittelu, poissaolojen ja sijaisten hallinta sekä työntekijän vuoronäkymä yhdessä demossa.**

Shifty on erästä työhakemusta varten rakennettu selainpohjainen minidemo kuvitteellisen siivoustiimin päivittäiseen työvuorojen hallintaan. Esihenkilö voi suunnitella vuoroja sekä ratkaista poissaoloja ja sijaisongelmia, ja työntekijä näkee oman vuoronsa. Kyseessä ei ole tuotantokäyttöön tarkoitettu toiminnanohjausjärjestelmä.

**AI on osa vuorosuunnittelua:** tekoälysuunnittelija käyttää Groq-palvelua, antaa validoitavia vuoroehdotuksia ja käyttää rajattua, pseudonymisoitua suunnittelukontekstia. Ehdotuksia ei tallenneta ilman erillistä hyväksyntää.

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

1. Kirjaudu esihenkilönä, avaa **Työvuorot** ja suunnittele uusi vuoro.
2. Kokeile poikkeustilannetta valitsemalla vuorolle **Etsi sijainen**. Valitse soveltuva työntekijä tai tarkista ilmoitus, jos ketään sopivaa ei löydy. Saatavuutta, osaamista ja päällekkäisyyksiä tarkistetaan.
3. Etusivun **Arvo demotilanne** tarjoaa esimerkkitilanteen, jonka voi ratkaista olemassa olevilla toiminnoilla. Arpominen ei itsessään muuta tietoja.
4. Kirjaudu ulos ja kokeile työntekijän roolia erillisessä työtilassa: avaa Ainon vuoro, merkitse tehtäviä ja aloita tai päätä vuoro.

Esihenkilö voi myös lisätä työntekijöitä ja kohteita, kirjata saatavuutta, luoda toistuvia vuoroja, katsoa viikkoanalytiikkaa ja tapahtumahistoriaa sekä käyttää tekoälysuunnittelijaa. Tekoälyn ehdotukset validoidaan eikä niitä tallenneta ilman erillistä hyväksyntää. Rekisteröityneet esihenkilötilit voivat luoda kertakäyttöisiä kutsuja, joilla työntekijä liittyy samaan työtilaan; kutsuja ei voi luoda väliaikaisessa demotyötilassa.

## Kuvitteellinen tiimi

| Henkilö | Rooli | Esimerkkejä osaamisesta |
| --- | --- | --- |
| Aino Laine | Tiimin jäsen; työntekijädemon käyttäjä | Toimistosiivous, lattianhoito, ekologiset tuotteet |
| Elias Korhonen | Tiimin jäsen | Toimistosiivous, ikkunanpesu, lattianhoito |
| Mila Virtanen | Tiimin jäsen | Kotisiivous, ekologiset tuotteet, avainvastuu |
| Noah Niemi | Tiimin jäsen | Toimistosiivous, avainvastuu, lattianhoito |
| Lumi Salonen | Tiimin jäsen | Kotisiivous, ikkunanpesu, ekologiset tuotteet |

## Mitä projekti sisältää

- **Tilat ja tunnistus:** kirjautuminen, uuden esihenkilötyötilan rekisteröinti, kertakäyttöiset työntekijäkutsut sekä väliaikaiset erilliset demotyötilat.
- **Työnjohto:** vuorojen luonti, muokkaus, peruuttaminen ja viikkotoisto; työntekijöiden, kohteiden, osaamisen ja saatavuuden hallinta.
- **Poikkeustilanteet:** päällekkäisyyksien ja osaamisvaatimusten tarkistus, sijaisten etsintä ja vuoron siirto.
- **Työntekijätyönkulku:** omien vuorojen näkyminen, työaikakirjaus ja tehtävälistan suoritus.
- **Tilannekuva:** ilmoitukset, tapahtumahistoria ja viikkotason työkuormatilasto.
- **AI ja PWA:** validoitavat Groq-ehdotukset sekä asennettava sovelluskuori ja käyttäjäkohtainen offline-vuoroluonnosjono.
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

Paikallinen Development-API käyttää oletuksena muistissa olevaa tietokantaa; tiedot katoavat API:n uudelleenkäynnistyksessä. Se ei tarvitse tietokantaa eikä salaisuuksia ydintoimintoihin. AI vaatii kuitenkin `GROQ_API_KEY`-ympäristömuuttujan API-prosessille ja toimivan palveluntarjoajayhteyden. Käytä vain kuvitteellisia tietoja. Tuotantoon tarvitaan PostgreSQL ja erillinen JWT-salaisuus; katso [ROADMAP](ROADMAP.md).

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

Lint, build, selain-, PWA- ja integraatiotestit sekä PostgreSQL:n rinnakkaisuustesti on ajettu onnistuneesti. Julkaisun Render/Neon-polku, oikea Groq-yhteys ja mobiili- sekä työpöytänäkymät on hyväksytty erikseen. Palveluntarjoajan asetusten, mallin tai käytettävissä olevien selainten muuttuessa hyväksyntä pitää uusia.

## Toteutus

- **Käyttöliittymä:** React, TypeScript ja Vite; suomi ja englanti sekä asennettava PWA.
- **Palvelin:** ASP.NET Core 10 -minimal API, JWT-tunnistautuminen, roolirajat, pyyntörajat ja työtilakohtainen tietojen rajaus.
- **Tietokanta:** PostgreSQL tuotannossa; EF Core InMemory paikallisessa kehityksessä ilman tietokantayhteyttä.
- **AI:** palvelimen kautta käytettävä Groq. Palvelulle lähetetään käyttäjän pyyntö ja rajattu pseudonymisoitu vuorosuunnittelukonteksti; avain ei kuulu selaimeen. Käytä vain kuvitteellisia tietoja.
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

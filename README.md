# Shifty

**Kuvitteellisen siivoustiimin työvuorot ja päivän muutokset yhdessä demossa.**

Shifty on erästä työhakemusta varten rakennettu selainpohjainen minidemo. Sen tavoitteena on näyttää, miten työnjohto voi suunnitella vuoroja ja ratkaista poissaolon, ja miten työntekijä voi seurata omaa vuoroaan. Kyseessä ei ole tuotantokäyttöön tarkoitettu toiminnanohjausjärjestelmä.

> Kaikki tiimit, henkilöt ja tilanteet ovat kuvitteellisia. Älä syötä oikeita henkilötietoja tai luottamuksellisia tietoja. Demoa ei yhdistetä oikeisiin yritysjärjestelmiin.

## Kokeile

- **Demolinkki:** [hiltunenjuho.github.io/shifty-demo](https://hiltunenjuho.github.io/shifty-demo/) — julkaisu ja toimivuus on vielä varmistettava käyttöönoton jälkeen.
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

Esihenkilö voi myös tarkastella tiimiä ja kohteita, kirjata saatavuutta ja käyttää tekoälysuunnittelijaa, kun palvelun omistaja on määrittänyt Groq-avaimen. Tekoälyn ehdotukset tarkistetaan eikä niitä tallenneta ilman erillistä hyväksyntää.

## Kuvitteellinen tiimi

| Henkilö | Rooli | Esimerkkejä osaamisesta |
| --- | --- | --- |
| Aino Laine | Tiimin jäsen; työntekijädemon käyttäjä | Toimistosiivous, lattianhoito, ekologiset tuotteet |
| Elias Korhonen | Tiimin jäsen | Toimistosiivous, ikkunanpesu, lattianhoito |
| Mila Virtanen | Tiimin jäsen | Kotisiivous, ekologiset tuotteet, avainvastuu |
| Noah Niemi | Tiimin jäsen | Toimistosiivous, avainvastuu, lattianhoito |
| Lumi Salonen | Tiimin jäsen | Kotisiivous, ikkunanpesu, ekologiset tuotteet |

## Käynnistä paikallisesti

Tarvitset Node.js:n (CI käyttää versiota 22), npm:n ja .NET 10 SDK:n. Komennot suoritetaan projektin juuresta PowerShellissä.

1. Asenna riippuvuudet: `npm ci`.
2. Käynnistä API ensimmäisessä terminaalissa:

   ```powershell
   $env:ASPNETCORE_ENVIRONMENT = 'Development'
   dotnet run --project api\Shifty.Api\Shifty.Api.csproj --urls http://localhost:5080
   ```

3. Käynnistä käyttöliittymä toisessa terminaalissa: `npm run dev`.
4. Avaa Viten ilmoittama osoite, normaalisti [localhost:5173/shifty-demo/](http://localhost:5173/shifty-demo/).

Paikallinen Development-API käyttää oletuksena muistissa olevaa tietokantaa; tiedot katoavat API:n uudelleenkäynnistyksessä. Se ei tarvitse tietokantaa eikä salaisuuksia ydintoimintoihin. AI vaatii kuitenkin `GROQ_API_KEY`-ympäristömuuttujan API-prosessille ja toimivan palveluntarjoajayhteyden. Käytä vain kuvitteellisia tietoja. Tuotantoon tarvitaan PostgreSQL ja erillinen JWT-salaisuus; katso [ROADMAP](ROADMAP.md).

Neon CLI:n `neon deploy` voi tallentaa yhteysasetukset Gitin ulkopuolelle `.env.local`-tiedostoon. ASP.NET Core -API ei lue tätä tiedostoa automaattisesti: aseta `DATABASE_URL` API-prosessin ympäristömuuttujaksi ennen käynnistystä. Käytä paikalliseen kehitykseen ja testaukseen erillistä tietokantaa tai Neon-haaraa, älä tuotantotietokantaa. Renderissä `DATABASE_URL` asetetaan palvelun Environment-näkymässä; paikallinen `.env.local` ei siirry sinne automaattisesti. Yhteysmerkkijono on salaisuus.

## Toteutus

- **Käyttöliittymä:** React, TypeScript ja Vite; suomi ja englanti sekä asennettava PWA.
- **Palvelin:** ASP.NET Core -rajapinta, JWT-tunnistautuminen ja työtilakohtainen tietojen rajaus.
- **Tietokanta:** PostgreSQL tuotannossa; EF Core InMemory paikallisessa kehityksessä ilman tietokantayhteyttä.
- **AI:** palvelimen kautta käytettävä Groq. Palvelulle lähetetään käyttäjän pyyntö ja rajattu pseudonymisoitu vuorosuunnittelukonteksti; avain ei kuulu selaimeen. Käytä vain kuvitteellisia tietoja.
- **Offline:** asennettu sovelluskuori ja paikallisesti jonotetut uudet vuoroluonnokset. API-vastauksia ei tallenneta offline-välimuistiin.

## Testaus

```powershell
npm run lint
npm run build
npm run test:e2e -- --workers=1
npm run test:integration
npm run test:pwa
```

Testit käyttävät Playwrightia ja paikallisesti asennettua Chromea. PWA-testi tarvitsee ensin onnistuneen buildin. Integraatiotesti käyttää oletuksena muistitietokantaa ja simuloitua AI-palveluntarjoajaa; PostgreSQL:n rinnakkaisuustesti tarvitsee erillisen testitietokannan `SHIFTY_TEST_DATABASE_URL`-muuttujassa. Älä käytä tuotantotietokantaa testaukseen. Todellisen Groq-yhteyden ja julkaistun ympäristön toimivuus pitää tarkistaa erikseen.

Paikallisesti lint, build, selaintestit, PWA-testi ja muistitietokannan integraatiot on ajettu onnistuneesti. PostgreSQL:n rinnakkaisuustesti jäi ajamatta, koska paikallista testitietokantaa ei ollut käytettävissä.

## Rajaukset ja jatkotoimet

Julkaisu, tarvittavat salaisuudet, todellisen AI-yhteyden ja laitetestauksen tarkistus sekä valmistumisen kriteerit kuvataan [roadmapissa](ROADMAP.md). Tuotantotietokannan skeema luodaan tällä hetkellä `EnsureCreated`-toiminnolla, ei migraatioilla: olemassa olevaa skeemaa ei päivitetä automaattisesti. Ilmaispalvelujen käyttörajoitukset, saatavuus ja mahdolliset maksut on tarkistettava palveluntarjoajilta.

Lisenssi: [MIT](LICENSE).

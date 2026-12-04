# Shifty — arkkitehtuurikartta

> **Pikaversio:** Selain → API → työtilaan rajattu tietokanta. Juhon Siivousyrityksen demo tarjoaa esihenkilölle Dashboard-, kalenteri-, tiimi-, Insights- ja AI-näkymät sekä erillisen työntekijäroolin. AI käyttää Groqia, mutta sama reittimoottori toimii deterministisenä ilman palvelinavainta tai palveluntarjoajavirheen jälkeen.
>
> Kummassakin kaaviossa on kaksi palstaa. Lue palstan sisällä ylhäältä alas; nuoli palstojen välillä näyttää yhteyden. Värit tunnistavat teknologioita, eivät valmiusastetta.

## 1 · Sovellus käytössä

```mermaid
flowchart LR
    subgraph client["ASIAKAS · selain"]
        direction TB
        person["Esihenkilö tai työntekijä"]
        ui["Käyttöliittymä<br/>React · TypeScript"]
        account["Kirjautuminen ja rekisteröinti<br/>JWT välilehden sessionStoragessa"]
        request["API-asiakas<br/>HTTPS · JSON"]
        pwa["Asennettava PWA<br/>Vite"]
        drafts["Offline-luonnokset<br/>localStorage"]
        person --> account --> ui --> request
        ui -. asennus .-> pwa
        ui -. luonnokset .-> drafts
    end

    subgraph server["PALVELIN · API ja tiedot"]
        direction TB
        api["Shifty API<br/>C# · ASP.NET Core · .NET 10"]
        auth["JWT + Manager/Worker-roolit<br/>rajapinnan käyttöoikeudet"]
        ef["Tietojen käsittely<br/>Entity Framework Core"]
        database[("PostgreSQL<br/>Neon · työtilakohtaisesti")]
        memory[("InMemory<br/>paikallisessa kehityksessä")]
        groq["Groq API<br/>valinnainen AI"]
        api --> auth --> ef --> database
        ef -. paikallinen .-> memory
        api -->|"pseudonymisoitu konteksti"| groq
        groq -->|"ehdotus"| api
    end

    request -->|"API-pyyntö"| api

    classDef react fill:#61DAFB,color:#10212B,stroke:#149ECA,stroke-width:2px,font-size:18px
    classDef typescript fill:#3178C6,color:#FFFFFF,stroke:#235A91,stroke-width:2px,font-size:18px
    classDef vite fill:#646CFF,color:#FFFFFF,stroke:#4249C8,stroke-width:2px,font-size:18px
    classDef dotnet fill:#512BD4,color:#FFFFFF,stroke:#3A1FA1,stroke-width:2px,font-size:18px
    classDef postgres fill:#4169E1,color:#FFFFFF,stroke:#2946A0,stroke-width:2px,font-size:18px
    classDef groq fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px
    classDef neutral fill:#6B7280,color:#FFFFFF,stroke:#4B5563,stroke-width:2px,font-size:18px

    class person neutral
    class ui react
    class account neutral
    class request typescript
    class pwa vite
    class drafts neutral
    class api dotnet
    class auth neutral
    class ef dotnet
    class database postgres
    class memory dotnet
    class groq groq
```

**Pääpolku:** selain → API → tietokanta. Selain ei yhdistä suoraan tietokantaan. Kirjautuminen ja rekisteröinti luovat JWT:n, jonka työtila- ja roolivaatimukset rajataan JWT-avaimen lisäksi jokaisessa tietokantakyselyssä. Väliaikainen demokirjautuminen luo aina oman työtilan; rekisteröidyn esihenkilön kertakäyttöinen kutsu liittää työntekijän olemassa olevaan työtilaan.

Offline-luonnokset säilyvät käyttäjän tunnukselle yksilöidyssä selaintallennuksessa, mutta eivät tee API:sta offline-käytettävää. AI-ehdotus validoidaan suunnittelussa ja hyväksynnässä eikä tallennu ilman käyttäjän päätöstä; Groq-avain pysyy palvelimella. Game Mode ja AI-chat palauttavat ehdotuksen, jonka UI näyttää muutoslistana ja `status-proposed`-merkinnöillä kalenterissa ennen erillistä hyväksyntää. Seuraavan kuukauden luonti rajaa generoinnin hyväksyttävän erän kokoon.

## 2 · Muutoksesta julkaistuksi sovellukseksi

```mermaid
flowchart LR
    subgraph frontend["FRONTEND · Render Static Site"]
        direction TB
        webCode["Koodimuutos"]
        staticBuild["Render<br/>frontend-build"]
        site["Render Static Site<br/>käyttöliittymä"]
        webCode --> staticBuild --> site
    end

    subgraph backend["API · Render"]
        direction TB
        apiCode["GitHub-repositorio"]
        render["Render Blueprint<br/>lukee render.yaml:n"]
        docker["Docker build<br/>paketoi API:n"]
        api["ASP.NET Core API"]
        database[("Neon PostgreSQL<br/>DATABASE_URL")]
        groq["Groq API<br/>GROQ_API_KEY"]
        apiCode --> render --> docker --> api
        database --> api
        api --> groq
    end

    classDef github fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px
    classDef hosting fill:#6B7280,color:#FFFFFF,stroke:#4B5563,stroke-width:2px,font-size:18px
    classDef docker fill:#2496ED,color:#FFFFFF,stroke:#1674BC,stroke-width:2px,font-size:18px
    classDef dotnet fill:#512BD4,color:#FFFFFF,stroke:#3A1FA1,stroke-width:2px,font-size:18px
    classDef postgres fill:#4169E1,color:#FFFFFF,stroke:#2946A0,stroke-width:2px,font-size:18px
    classDef groq fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px

    class webCode github
    class staticBuild hosting
    class site hosting
    class apiCode github
    class render hosting
    class docker docker
    class api dotnet
    class database postgres
    class groq groq
```

`render.yaml` kytkee frontendin `VITE_API_URL`-arvon API:n julkiseen osoitteeseen ja API:n `ALLOWED_ORIGINS`-arvon frontendin osoitteeseen. `DATABASE_URL`, `GROQ_API_KEY` ja generoitu `JWT_SECRET` pysyvät palvelimen ympäristössä. `neon.ts` sisältää valinnaisen haarapolitiikan, mutta ei sisällä yhteysmerkkijonoa eikä korvaa Renderin ympäristöasetuksia.

## 3 · Repositorion moduulit

| Polku | Sisältö ja riippuvuussuunta |
| --- | --- |
| `src/main.tsx` | React-sovelluksen käynnistys; lataa `App.tsx`-käyttöliittymän ja tyylit. |
| `src/App.tsx` | Dashboard-first-navigaatio, Game Mode/Inbox-virta, AI-chat ja hyväksyntä, roolikohtaiset näkymät, tarkka spotlight-opastus, lomakkeet ja offline-jonon UI. Kutsuu `src/api.ts`:ää. |
| `src/features/planning/PlanningCalendars.tsx` | Viikko- ja kuukausikalenterit, kohde-/työntekijäsuodatus, kuormakatsaus, siirtymä- ja lounastiedot sekä AI:n ehdotusten korostettu esikatselu. |
| `src/api.ts` | Yksi selaimen HTTP-rajapinta, API-osoitteen valinta, virheiden käsittely ja offline-jonon avain. |
| `src/types.ts` | Frontendin API-vastauksia ja lomakemuotoja kuvaavat TypeScript-tyypit. |
| `api/Shifty.Api/Program.cs` | Composition root: ympäristö, PostgreSQL/InMemory, JWT, CORS, rate limiting, seed-ajo ja endpoint-ryhmien rekisteröinti. |
| `api/Shifty.Api/AuthEndpoints.cs` | Rekisteröinti, demo- ja tavallinen kirjautuminen, oma profiili sekä tiimikutsut. |
| `api/Shifty.Api/OperationsEndpoints.cs` | Vuorot, kohteet, työntekijät, saatavuus, poikkeukset, työaika, tehtävälistat, ilmoitukset, historia ja analytiikka. |
| `api/Shifty.Api/AssistantEndpoints.cs` | Groq-pyyntö, vapaa chatti, työkuorma-/etäisyysoptimointi, kuukausigenerointi, deterministinen fallback, sivuvaikutukseton skenaarioehdotus ja erillinen hyväksyntäkirjaus. |
| `api/Shifty.Api/Models.cs` | EF Core -entiteetit, relaatiotason avaimet ja API:n tietueet. |
| `api/Shifty.Api/SeedData.cs` | 12 alue- ja koordinaattitietoisia kohdetta, täydet usean käynnin työpäivät, 30 minuutin lounaat, matkaminuutit, yksi paikkailtu poissaolo ja demokäyttäjät. |
| `api/Shifty.Api/ApiHelpers.cs` | Tokenit, salasana-aineisto, työtila-avaimet, lukitukset ja tapahtumaloki. |
| `api/Shifty.Api/GuestCleanupService.cs` | Väliaikaisten demotyötilojen ajastettu siivous. |
| `e2e/`, `integration/`, `pwa/` | Testikerrokset mockatusta UI:sta API-integraatioon ja tuotantobuildin PWA-käyttökokemukseen. |

### Teknologioiden väriselite

Värikoodit ovat teknologioiden tunnistettavia brändivärejä (likimääräisiä), eivät tilamerkkejä.

| Väri | Teknologia | Missä ja miksi |
| --- | --- | --- |
| <span style="color:#61DAFB">■</span> `#61DAFB` | React | Selainkäyttöliittymän näkymät ja käyttöliittymätila. |
| <span style="color:#3178C6">■</span> `#3178C6` | TypeScript | Käyttöliittymän tyypit ja API-pyynnöt. |
| <span style="color:#E34F26">■</span> `#E34F26` | HTML | Selainkäyttöliittymän dokumenttirunko. |
| <span style="color:#1572B6">■</span> `#1572B6` | CSS | Sovelluksen tyylit ja responsiivinen ulkoasu. |
| <span style="color:#646CFF">■</span> `#646CFF` | Vite + PWA-plugin | Frontendin kehitys- ja build-työkalut sekä asennettava PWA. |
| <span style="color:#512BD4">■</span> `#512BD4` | C# + .NET 10 / ASP.NET Core | API, kirjautuminen ja sovelluksen liiketoimintasäännöt. |
| <span style="color:#512BD4">■</span> `#512BD4` | Entity Framework Core | API:n tietokantatoiminnot. |
| <span style="color:#6B7280">■</span> `#6B7280` | JWT bearer | Tunnistaa kirjautuneen käyttäjän suojatuilla API-reiteillä. |
| <span style="color:#4169E1">■</span> `#4169E1` | PostgreSQL + Npgsql | Julkaisun pysyvä tietokanta ja .NET-yhteys siihen. |
| <span style="color:#6B7280">■</span> `#6B7280` | Web Storage (`localStorage`) | Offline-tilassa odottavat vuoroluonnokset selaimessa. |
| <span style="color:#2496ED">■</span> `#2496ED` | Docker | API:n paketointi Render-julkaisua varten. |
| <span style="color:#24292F">■</span> `#24292F` | GitHub | Lähdekoodin säilytys ja Renderin julkaisulähde. |
| <span style="color:#24292F">■</span> `#24292F` | Render | Frontendin staattinen julkaisu ja Docker-pohjaisen API:n ajo. |
| <span style="color:#24292F">■</span> `#24292F` | Groq API | Valinnainen AI-suunnittelija; avain pysyy palvelimella. |
| <span style="color:#2EAD33">■</span> `#2EAD33` | Playwright | Selain-, PWA- ja API-integraatiotestit. |
| <span style="color:#339933">■</span> `#339933` | Node.js + npm | Frontendin riippuvuuksien asennus, kehitys ja testikomennot. |

## Toteutunut ja hyväksytty

| Osa | Tila | Mitä tila tarkoittaa |
| --- | --- | --- |
| Frontend, kaksikielisyys ja työnkulut | ✅ Toteutettu ja hyväksytty | React-käyttöliittymä, roolikohtaiset näkymät ja työvuorotoiminnot on tarkistettu julkaistussa demossa. |
| Tilit, kutsut, roolirajat ja tietomalli | ✅ Toteutettu ja hyväksytty | Rekisteröinti, kertakäyttökutsut, JWT, Manager/Worker-roolit ja työtilaan rajatut kyselyt toimivat. |
| PWA ja offline-luonnosjono | ✅ Toteutettu ja hyväksytty | Asennettava sovelluskuori ja käyttäjäkohtaiset luonnokset on tarkistettu; API-vastauksia ei välimuistintallenneta. |
| Docker, Render, Neon ja PostgreSQL | ✅ Toteutettu ja hyväksytty | Julkaisuketju, ympäristömuuttujat ja PostgreSQL-toiminta on testattu päästä päähän. |
| Groq-integraatio | ✅ Toteutettu ja hyväksytty | Oikea julkaisuavain, malli, validointi ja käyttäjän erillinen hyväksyntä on tarkistettu. |
| Testit | ✅ Hyväksytty | Lint, build, selain-, PWA- ja integraatiotestit sekä PostgreSQL-rinnakkaisuustesti on läpäisty. |
| Julkaistu demo | ✅ Hyväksytty | Molemmat roolit, poikkeustilanteet, AI, mobiili ja työpöytä on hyväksytty. |

Tila on repositorioon kirjattu hyväksyntä, ei automaattinen mittaus. Tarjoajan, mallin, tietokantaskeeman tai keskeisen koodin muuttuessa varmista vaikutus ja päivitä tämä taulukko. Katso käyttöönotto-ohjeet [ROADMAP.md](ROADMAP.md):stä.

## Pidä kartta ajan tasalla

Kun vaihe tai tekninen kokonaisuus valmistuu, päivitä samalla kertaa:

1. tämän tiedoston kaaviot, moduulikartta, teknologiat ja **Toteutunut ja hyväksytty** -taulukko;
2. [ROADMAP.md](ROADMAP.md):n Kanban-tehtävät ja vaiheiden tila.

Merkitse toteutetuksi vasta, kun muutos on koodissa ja sen edellyttämät tarkistukset on tehty. Erota aina **toteutettu koodissa** ja **vahvistettu julkaistussa ympäristössä**. Älä merkitse julkaisu-, salaisuus- tai laitetarkistusta valmiiksi pelkän konfiguraation perusteella.

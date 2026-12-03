# Shifty — arkkitehtuurikartta

> **Pikaversio:** Selain → API → tietokanta. AI on valinnainen palvelinpuolen lisäosa.
>
> Kummassakin kaaviossa on kaksi palstaa. Lue palstan sisällä ylhäältä alas; nuoli palstojen välillä näyttää yhteyden. Värit tunnistavat teknologioita, eivät valmiusastetta.

## 1 · Sovellus käytössä

```mermaid
flowchart LR
    subgraph client["ASIAKAS · selain"]
        direction TB
        person["Esihenkilö tai työntekijä"]
        ui["Käyttöliittymä<br/>React · TypeScript"]
        request["API-asiakas<br/>HTTPS · JSON"]
        pwa["Asennettava PWA<br/>Vite"]
        drafts["Offline-luonnokset<br/>localStorage"]
        person --> ui --> request
        ui -. asennus .-> pwa
        ui -. luonnokset .-> drafts
    end

    subgraph server["PALVELIN · API ja tiedot"]
        direction TB
        api["Shifty API<br/>C# · ASP.NET Core · .NET 10"]
        auth["JWT + roolirajat<br/>suojatuilla reiteillä"]
        ef["Tietojen käsittely<br/>Entity Framework Core"]
        database[("PostgreSQL<br/>julkaisussa")]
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

**Pääpolku:** selain → API → tietokanta. Selain ei yhdistä suoraan tietokantaan. Kirjautuminen on oma reittinsä; JWT ja roolirajat suojaavat muita API-toimintoja. Offline-luonnokset säilyvät selaimessa, mutta eivät tee API:sta offline-käytettävää. AI-ehdotus ei tallennu ennen käyttäjän hyväksyntää; Groq-avain pysyy palvelimella.

## 2 · Muutoksesta julkaistuksi sovellukseksi

```mermaid
flowchart LR
    subgraph frontend["FRONTEND · GitHub Pages"]
        direction TB
        webCode["Koodimuutos"]
        actions["GitHub Actions<br/>lint · build · testit"]
        pages["GitHub Pages<br/>käyttöliittymä"]
        webCode --> actions -->|"tarkistukset läpäisty"| pages
    end

    subgraph backend["API · Render"]
        direction TB
        apiCode["GitHub-repositorio"]
        render["Render<br/>lukee repo-konfiguraation"]
        docker["Docker build<br/>paketoi API:n"]
        api["ASP.NET Core API"]
        apiCode --> render --> docker --> api
    end

    classDef github fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px
    classDef hosting fill:#6B7280,color:#FFFFFF,stroke:#4B5563,stroke-width:2px,font-size:18px
    classDef docker fill:#2496ED,color:#FFFFFF,stroke:#1674BC,stroke-width:2px,font-size:18px
    classDef dotnet fill:#512BD4,color:#FFFFFF,stroke:#3A1FA1,stroke-width:2px,font-size:18px

    class webCode github
    class actions github
    class pages github
    class apiCode github
    class render hosting
    class docker docker
    class api dotnet
```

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
| <span style="color:#24292F">■</span> `#24292F` | GitHub Actions + GitHub Pages | CI-tarkistukset sekä frontendin julkaisu. |
| <span style="color:#24292F">■</span> `#24292F` | Render | Docker-pohjaisen API-palvelimen ajo. |
| <span style="color:#24292F">■</span> `#24292F` | Groq API | Valinnainen AI-suunnittelija; avain pysyy palvelimella. |
| <span style="color:#2EAD33">■</span> `#2EAD33` | Playwright | Selain-, PWA- ja API-integraatiotestit. |
| <span style="color:#339933">■</span> `#339933` | Node.js + npm | Frontendin riippuvuuksien asennus, kehitys ja testikomennot. |

## Toteutunut vs. vielä varmistettava

| Osa | Tila | Mitä tila tarkoittaa |
| --- | --- | --- |
| Frontend, kaksikielisyys ja työnkulut | ✅ Toteutettu koodissa | React-käyttöliittymä, roolikohtaiset näkymät ja työvuorotoiminnot löytyvät repositoriosta. |
| API, roolirajat ja tietomalli | ✅ Toteutettu koodissa | ASP.NET Core -reitit, JWT ja työtilaan rajatut tietokantakyselyt on toteutettu. |
| PWA ja offline-luonnosjono | ✅ Toteutettu koodissa | Asennettava sovelluskuori ja luonnosten selaintallennus ovat mukana; oikeat laitteet vaativat vielä tarkistuksen. |
| Docker-, Pages-, Render- ja PostgreSQL-yhteysasetukset | 🟡 Määritelty repossa | Konfiguraatiot ovat olemassa; julkaistun ympäristön toimivuutta ei ole vahvistettu. |
| Groq-integraatio | 🟡 Toteutettu koodissa | API-kutsu on toteutettu; oikea avain, mallin saatavuus ja julkaistun palvelun vastaus pitää tarkistaa. |
| Testit | 🟡 Osin varmennettu | Roadmapin mukaan lint, build, selaintestit, PWA ja muistitietokantaintegraatiot ovat läpäisseet; PostgreSQL-rinnakkaisuustesti puuttuu. |
| Julkaistun demon hyväksyntä | ⬜ Avoin | Molemmat roolit, AI, Pages/Render ja laitteet tarkistetaan julkaistussa ympäristössä. |

Tila on **repoon kirjattu tilanne**, ei automaattinen mittaus. Katso hyväksyntäaskeleet ja käyttöönotto-ohjeet [ROADMAP.md](ROADMAP.md):stä.

## Pidä kartta ajan tasalla

Kun vaihe tai tekninen kokonaisuus valmistuu, päivitä samalla kertaa:

1. tämän tiedoston kaavio, teknologiat ja **Toteutunut vs. vielä varmistettava** -taulukko;
2. [ROADMAP.md](ROADMAP.md):n Kanban-tehtävät ja vaiheiden tila.

Merkitse toteutetuksi vasta, kun muutos on koodissa ja sen edellyttämät tarkistukset on tehty. Erota aina **toteutettu koodissa** ja **vahvistettu julkaistussa ympäristössä**. Älä merkitse julkaisu-, salaisuus- tai laitetarkistusta valmiiksi pelkän konfiguraation perusteella.

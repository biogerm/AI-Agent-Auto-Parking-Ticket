# AI Agent Auto Parking Ticket — CarPlay triggar, AI-agenten köper parkeringbiljetten

Repo-namn: `AI-Agent-Auto-Parking-Ticket`

Copyright (c) 2026 biogerm. All rights reserved.

[🇸🇪 Svenska](README.sv.md) · [🇬🇧 English](README.en.md) · [🇨🇳 中文](README.zh.md) · [Trespråkigt index](README.md)

Du behöver inte ta upp mobilen när du kliver i eller ur bilen: när CarPlay
ansluter/kopplas från triggas en iPhone-genväg som samplar din position och
höjd och skickar dem till **din egen** Cloudflare Worker. Din AI-agent
(eller ditt eget skript) pollar efter händelser, avgör vilken biljett som
ska köpas, hur länge och om den ska förlängas, och stoppar biljetten
automatiskt när du åker iväg.

```
CarPlay ansluter / kopplas från
  → iPhone-automation (skapas manuellt, se nedan)
  → Genvägen AI-Agent-Auto-Parking-Ticket
      vänta 5 s → läs Wi-Fi-namnet för att avgöra riktning → sampling med Best-precision (ankomst 6 punkter / avfärd 1 punkt)
      varje punkt: lat/lng + GPS-höjd + barometerhöjd/lufttryck + gata + SSID + seq
      → GET {Worker}/ping?k=TOKEN&type=arrive|depart&src=location-v3&seq=0..5&...
  → Cloudflare Worker (worker.js) + KV
      6 arrive-punkter aggregeras → gångriktningen räknas bakåt 20 m för att uppskatta bilens position → markhöjden slås upp → 1 händelse
  → din AI-agent / ditt skript pollar GET /events (Bearer TOKEN)
      kontrollerar regler, hittar kandidater → en enda kandidat: köp direkt / flera kandidater: fråga bilägaren → 30-minutersbiljett förlängs automatiskt
      depart → stoppa biljetten; när klart, POST /ack {id}
```

## Filer i repot

| Fil | Funktion |
|---|---|
| `README.md` | Trespråkig indexsida (introduktioner och länkar på svenska / engelska / kinesiska) |
| `README.sv.md` | Fullständig svensk dokumentation (den här filen) |
| `README.en.md` | Fullständig engelsk dokumentation |
| `README.zh.md` | Fullständig kinesisk dokumentation |
| `worker.js` | Hela Cloudflare Worker-backend (aggregering, bakåträkning, höjdbedömning, händelsekö) |
| `backtrack.js` | Fristående referensimplementation av bakåträkningsalgoritmen (samma logik finns i worker.js) |
| `AI-Agent-Auto-Parking-Ticket-v4.2.shortcut` | Genvägen (osignerad; måste signeras före import, se nedan; binärfilen pushas inte med repots text, se RoutineHub-sidan) |
| `build_shortcut.py` | Byggskript som genererar den aktuella versionen från föregående (namnbyte + copyright-header) |
| `Parkster-Connect.shortcut` / `Parkster-Disconnect-Test.shortcut` | Tidig enpunktsversion / triggertestversion (behållna som referens) |
| `skill/parking-zone-point-check/` | Agent-skill: kandidatkontroll på punktnivå (gatuparkering/parkeringsplats separat, regler för gatusträckor, Parkster → Aimo som reserv när ingen operatör hittas, köp direkt vid en enda kandidat, molnwebbläsare) |
| `hook/parkster-carplay-events.sh` + `hook/PROMPT.md` | Händelse-hook: pollar Workern var 30:e sekund, deduplicerar på id+signatur, ackar; PROMPT.md är den fullständiga instruktionen för att väcka workern (platshållarversion) |
| `PLATFORM-LOGIN.md` | Inloggningsguide för varje parkeringsplattform (molnwebbläsare, identitetsfällor, checklista för första inställningen) |
| `PREAPPROVAL.md` | Flöde för betalningsförhandsgodkännande (godkänn i förväg, ingen väntan på godkännandekort vid köp) |
| `places.example.json` | Mall för konfiguration av kända platser (kopiera till places.json och fyll i dina egna; endast registreringsnummer och hem är obligatoriska, resten är valfritt; committa inte din ifyllda kopia) |

**iCloud-länk till genvägen (v4.2, signerad, tryck för att importera direkt):
https://www.icloud.com/shortcuts/a35255ec4de74cfb94dd25e15cc96b78**
Vid importen fyller du i din egen Worker-adress / EVENT_TOKEN / bilens Wi-Fi-namn
(alla tre i länken är platshållare och innehåller ingens riktiga värden).

RoutineHub-sidor: [Parkster CarPlay Auto Parking](https://routinehub.co/shortcut/27352/),
[CarPlay Disconnect Trigger Test](https://routinehub.co/shortcut/27353/).

## Det här behöver du

- iPhone (iOS 16+) + CarPlay (fabriksmonterad eller trådlös adapter)
- Den kostnadsfria [Actions-appen](https://apps.apple.com/app/actions/id1586435171) (Sindre Sorhus):
  inbyggda genvägar kan inte läsa barometern, så höjden kommer från dess
  Get Elevation / Get Barometric Pressure. Installera den, öppna den en gång
  och tillåt Motion & Fitness.
- Ett kostnadsfritt Cloudflare-konto (gratisnivån för Worker + KV räcker)
- Ett konto i en parkeringsapp (t.ex. Parkster, eller din lokala motsvarighet)
- En AI-agent som kan polla efter händelser och styra webbsidor, eller ditt eget skript

## Steg 1: Distribuera Workern

1. Cloudflare-konsolen → Workers & Pages → skapa ett KV-namnområde (t.ex. `parkster-events`).
2. Skapa en Worker, klistra in innehållet i `worker.js` och distribuera.
3. Worker → Settings → Variables: bind KV-namnområdet med variabelnamnet `EVENTS`;
   lägg till en Secret `EVENT_TOKEN` som du genererar själv: `openssl rand -hex 16`.
4. Notera adressen `https://parkster-events.ditt-subdomän.workers.dev`;
   att öppna `/health` ska returnera `{"ok":true}`.

Alla händelser lagras under en enda KV-nyckel `events` (en pollning = 1 KV-läsning,
vilket sparar gratiskvoten); arrive-samplingar lagras tillfälligt under
`pending_arrive` och raderas efter aggregering.

## Steg 2: Importera genvägen

Enklast: öppna iCloud-länken ovan på din iPhone och importera direkt (redan signerad).
Alternativt signerar du den osignerade filen själv: en osignerad `.shortcut` kan inte
importeras, så signera den på en Mac (anpassa filnamnet efter den faktiska sökvägen):

```bash
shortcuts sign --mode anyone --input AI-Agent-Auto-Parking-Ticket-v4.2.shortcut --output AI-Agent-Auto-Parking-Ticket-v4.2-signed.shortcut
```

Överför den signerade filen till din iPhone och öppna den för att importera. Importen
frågar efter tre värden i tur och ordning; **du behöver inte redigera platshållare efter importen**:

1. **Worker-adress**: på formen `https://parkster-events.ditt-subdomän.workers.dev`,
   utan avslutande snedstreck och **utan `/event`** (med det blir det 401 unauthorized).
2. **EVENT_TOKEN**: samma sträng som Worker-Secreten. Om de två sidorna skiljer sig åt avvisas händelserna.
3. **Bilens Wi-Fi-namn**: efter att du anslutit till bilen, det för närvarande anslutna namnet under iPhone Inställningar → Wi-Fi.

Alla tre är textfält med flera rader, så det går bra att klistra in med radbrytningar:
genvägen tar bort blanktecken/avslutande snedstreck. Genvägen börjar med två
kommentarblock (copyright/GitHub/RoutineHub och installationsanvisningar; de körs inte),
följda av tre Text-åtgärder med värdena ovan (variabelnamnen Worker URL / EVENT_TOKEN / CarPlay Wi-Fi Name).

**Kör den manuellt en gång först** för att ge behörigheter: Wi-Fi, plats, Get Elevation,
Get Barometric Pressure och nätverksförfrågningar frågar vardera en gång med Always Allow;
välj Tillåt. Samplingen delar en uppsättning åtgärder i en Repeat-loop, så varje kategori
frågar bara en gång; den andra körningen ska visa noll popupfönster. Godkännandekontroll:
Workern tar emot en arrive-händelse med `samples=6` och icke-tomma
`phoneElev`/`pressure` (att köra den manuellt hemma och bedömas som arrive är normalt).

## Steg 3: Konfigurera triggern (automationer kan inte importeras; skapa en gång manuellt)

Genvägar-appen → Automation → `+` → CarPlay:

1. Välj **Is Connected or Disconnected** (triggas både vid anslutning och frånkoppling).
   På systemversioner utan det alternativet: skapa två automationer, en för Connects
   och en för Disconnects, båda pekande på samma genväg.
2. Välj **Run Immediately (kör omedelbart)** och stäng av Notify When Run (meddela vid körning).
3. Välj som åtgärd **Run Shortcut → AI-Agent-Auto-Parking-Ticket-v4.2** (namnet du importerade den under).

Obs:

- **Triggernamnet anger inte riktningen.** På en trådlös CarPlay-adapter kan Disconnects
  utebli helt, och Connects kan triggas både vid anslutning och frånkoppling.
  Riktningen avgörs av att genvägen läser Wi-Fi-namnet: exakt lika med bilens Wi-Fi-namn
  = avfärd (sampla 1 punkt); tomt SSID eller ett annat Wi-Fi = ankomst
  (sampla 6 punkter). Ett tomt SSID får aldrig bedömas som avfärd — när du anländer
  utan att vara ansluten till något Wi-Fi är SSID naturligt tomt.
- Om du tidigare skapat automationer för de gamla enpunkts-/testversionerna,
  stäng av dem för att undvika dubbla händelser; själva genvägarna kan ligga kvar.
- Platsbehörighet: Inställningar → Integritet och säkerhet → Platstjänster → Genvägar,
  ställ in på "Medan appen används" eller "Alltid". Automationer triggas och skickar
  händelser även när mobilen är låst.

## Händelseprotokoll (för agenter / skript)

| Endpoint | Auth | Beskrivning |
|---|---|---|
| `GET /ping?k=TOKEN&type=arrive\|depart&src=location-v3&seq=&lat=&lng=&alt=&elev=&pressure=&ssid=&street=` | query `k` | Skickas punkt för punkt av genvägen; arrive seq 0–5 |
| `POST /event` `{type,lat,lng,address,ts}` | Bearer | Generell händelseingång (används av gamla versioner/skript) |
| `GET /events` | Bearer | Array med väntande händelser; flushar även samplingar som fått timeout före aggregering |
| `POST /ack` `{id}` | Bearer | Bekräfta att det är klart; händelsen lämnar kön |
| `GET /health` | ingen | `{"ok":true}` |

Aggregeringsregler: arrive-punkter med `src=location-v3` lagras först, och först när
seq 5 har anlänt (eller efter 30 sekunders timeout) skickas **en** arrive-händelse.
De 6 punkterna används för en minstakvadrat-gångriktning, som räknas bakåt 20 m i
motsatt riktning för att uppskatta bilens position (när CarPlay kopplas från har du
redan gått cirka 10–20 m, plus genvägens inledande 5 sekunders Wi-Fi-stabilisering).
Ingen bakåträkning vid stillastående (hastighet <0,5 m/s). `seq<0` / `src=warmup`
ignoreras helt. Numeriska parametrar parsas tolerant (text med enheter som
`33,5 m` eller `1 009,5 hPa` kan läsas).

Fält i den aggregerade händelsen: `id, type, lat, lng, alt, street, ssid, src, seq,
samples, samplePoints[{seq,lat,lng,alt,elev,pressure,address,ssid,received}],
method(single|stationary|backtrack), backMeters, walkDirDeg,
phoneElev, pressure, groundElev, groundMin/Median/Max, groundSpread,
heightDiff, heightVerdict, heightConfidence, received`.
`samplePoints` behåller alla råa samplingspunkter (det tillfälliga lagret raderas efter
aggregering, och utan dem går det inte att felsöka banan/bakåträkningen);
händelser behålls i KV i 7 dagar (max 100 poster).

Höjdbedömning: `phoneElev` är barometerhöjdens median; `groundElev` är markhöjden från
Open-Meteo vid bilens bakåträknade position (centrum + 8 riktningar på 50/100/200 m
radie, i ett enda anrop). `|heightDiff| > 8 m` → `indoor_likely`
(inomhus/under jord/parkeringsanläggning insprängd i en sluttning); `≤ 5 m` →
`roadside_likely`; däremellan `uncertain`. `groundSpread > 15 m` tyder på brant
terräng (t.ex. en parkeringsanläggning vid en klippkant), `heightConfidence=low`.

⚠️ Höjden är **mobilens (personens)** höjd, inte nödvändigtvis bilens: om bilen står
vid trottoarkanten och du går upp i huset innan Wi-Fi kopplas från, blir höjdskillnaden
stor. Höjden används bara för att **utesluta** kandidater när det finns flera;
den avgör aldrig ensam, och en "inomhus"-höjdbedömning får aldrig i sig trigga att
bilägaren tillfrågas.

## Steg 4: Agentens biljettköpsregler (rekommenderade; implementera därefter)

1. **En enda kandidat köps direkt, utan att fråga.** Gör först en kontroll på punktnivå:
   bakåtkoda GPS:en till exakt gatusträcka/husnummer, kontrollera kommunens
   gatuparkeringssystem och den sträckans regler (parkeringsförbudsdagar/städdagar —
   servicedag, tidsbegränsningar, boendezoner), och slå ihop kandidater från tre
   sökningar på parkeringsplattformar (gatunamn, angränsande gator, kommunens zonkod).
   Ett enda adress-sökresultat räknas inte som en enda kandidat — gatuparkering kan
   inte hittas via adressökning.
2. **Fråga bilägaren bara när det finns flera kandidater eller sträckan är osäker**,
   och lista varje kandidats exakta plats och regelskillnader; använd
   höjd/tabellen över kända platser för att utesluta kandidater, och om bara en återstår,
   köp den direkt.
3. Köp inte hemma; om koordinaterna är utomlands, rapportera bara, köp inte
   (hyrbilens registreringsnummer/zon stämmer inte).
4. Strategi: köp 30 minuter åt gången, och **vakna 15 minuter före utgång för att
   förlänga** (förläng samma biljett; köp inte en ny — vissa plattformar tar en
   serviceavgift per ny biljett men inte för förlängningar), kedja förlängningar fram
   till depart; vid depart, stoppa biljetten. Om förlängning är omöjlig / det finns en
   maxlängd / en förbudstid, varna i förväg om senaste tid du kan parkera till.
5. Rapportera efter varje köp/förlängning/stopp: plats, zonkod, belopp och till när
   biljetten gäller. Om ägaren säger att en plats inte behöver biljett / bara en fast
   längd, anteckna det i platstabellen och följ det nästa gång.
6. Utgångna händelser (>15 minuter), tomma fält eller två arrive-händelser i rad:
   rapportera bara, köp inte.
7. ANPR-parkeringar vid köpcentrum (gratisperiod + betala efteråt): förköp inte;
   påminn bara om tidsfristen för efterbetalning.

För att kontrollera parkeringsförbud/tillåten parkering i Stockholm finns ett öppet
API (ingen nyckel behövs):
`https://openparking.stockholm.se/LTF-Tolken/v1/servicedagar/within?radius=100&lat=..&lng=..&outputFormat=json`
(`ptillaten` anger gatusträckor där parkering är tillåten.)

## Kända fallgropar (alla påträffade på riktiga enheter)

- En Worker-adress som innehåller `/event`, eller olika token på de två sidorna →
  varje punkt visar popupen `error unauthorized`.
- Measurement-utdata innehåller enheter och blanktecken (`33,5 m`); att sätta ihop den
  till en URL som den är gör att förfrågan inte kan skickas. Genvägen rensar den, och
  Workern parsar också tolerant. Gatunamn/SSID med blanktecken måste URL-kodas.
- För Repeat-indexet, använd variabeln `Repeat Index`; att referera till End Repeat-
  utdata ger listan med returvärden per iteration, vilket visar Choose an item och
  räknar indexet fel.
- Actions-åtgärdsidentifierarna är `com.sindresorhus.Actions.GetElevation` /
  `GetBarometricPressure` (**inget Intent-suffix**), och AppIntentDescriptor måste vara
  en fullständig dictionary; en tom sträng kraschar Mac-signeringen. Gissa inte
  tredjepartsidentifierare; läs dem från åtgärder exporterade från en riktig enhet.
- Importfrågor kan bara fästas vid Text-åtgärder på toppnivå; fästa vid en villkorlig
  åtgärds parameter visar iOS dem inte.
- Behörigheter lagras per genväg; en separat uppvärmningsgenväg kan inte förhandsgodkänna
  den riktiga. Lägg upprepad sampling i en Repeat-loop som delar en uppsättning åtgärder,
  så att första körningen bara frågar en gång per kategori.
- Parkster har inget publikt API; köp bygger på webb-/appstyrning. Villkoren anger att
  böter för fel zon/registreringsnummer bärs av bilägaren, och skyltar på platsen går
  före appinformation. Med den här uppsättningen distribuerar var och en sin egen
  Worker + sin egen agent; ingen håller någon annans konto för att köpa biljetter åt dem.

## Ansvarsfriskrivning

En gör-det-själv-lösning för personligt bruk; böter för fel biljett eller uteblivet köp
är ditt eget ansvar. Verifiera manuellt några gånger innan du kör helt automatiskt.

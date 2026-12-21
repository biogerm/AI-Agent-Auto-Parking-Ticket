> **Language / Språk / 语言：** [English](PLATFORM-LOGIN.md) · [Svenska](PLATFORM-LOGIN.sv.md) · [中文](PLATFORM-LOGIN.zh.md)

# Guide för inloggning på parkeringsplattformar för AI-agenter

Så loggar du in på svenska parkeringsplattformar i en webbläsare så att en
agent kan köpa / förlänga / avsluta biljetter obevakat. Skriven utifrån
verkliga sessioner (Stockholmsområdet, dec 2026). Ersätt platshållarna med
användarens egna uppgifter; lägg aldrig lösenord, koder eller fullständiga
kortnummer i den här filen, i chatten eller i ett repo.

## Gyllene regler

1. **Använd alltid molnwebbläsaren, aldrig telefonens/enhetens webbläsare.**
   Operatörssessioner finns kvar i molnwebbläsaren. Sessionen i telefonens
   webbläsare finns inte kvar och fastnar på inloggningssidan — om parkeringen
   visar sig tillhöra den operatören kan biljetten inte köpas i tid. Detta
   gäller köp, förlängning, avslut och reservkontroller av plattformar
   (Parkster → Aimo), så att en hittad anläggning kan köpas i samma session
   utan ny inloggning.
2. **Åtgärda molnsessionen; fall inte tillbaka till telefonens webbläsare**
   när molninloggningen är långsam.
3. **BankID-flöden körs också i molnwebbläsaren**, så att användaren öppnar
   den på sin dator och skannar QR-koden med telefonen. Kör aldrig ett
   BankID-flöde i användarens telefonwebbläsare.
4. **Inloggningsuppgifter går via Secure Vaults insamlingssida**, aldrig via
   chatten. Om agenten registrerar ett konto sätter den själv lösenordet vid
   registreringen, sparar det och verifierar att den kan logga in igen innan
   den rapporterar klart. Skjut aldrig tillbaka lösenords-/återställningssteg
   till användaren.
5. **Om brevlådan är ansluten, be aldrig användaren vidarebefordra en
   verifieringskod.** Läs den via det skyddade kodflödet; säg rakt ut om den
   vägen misslyckas.
6. **Ordna betalningsgodkännande i förväg, aldrig vid köptillfället.** Ett
   första köp som väntar på ett godkännandekort lämnar bilen oskyddad
   (observerat: ~10 minuters lucka). Förlängningar brukar inte fråga; första
   köp gör det. Ha ett förhandsgodkännande per plattform med en rimlig gräns
   och förnya det efter användning / före utgång.
7. **Verifiera kontot innan köp**: korrekt inloggningsidentitet (se fällorna
   per plattform nedan), registreringsskylt finns och är vald,
   betalningsmetod kopplad, ingen avstängningsbanner. Ett felaktigt men tomt
   konto ser inloggat ut och köper ingenting.

## Per plattform

### Parkster — primär
- Webbplats: `web.parkster.com`. Endast inloggning med användarnamn +
  lösenord på webben (ingen BankID / SMS / Express på webben).
- Konto: användarens Parkster-e-post (platshållare:
  `YOUR_PARKSTER_EMAIL`); lösenord i Secure Vault. Registreringsskylten
  måste redan vara tillagd på kontot.
- Kontrollera om "Parkster Komplett" är aktiverat: det lägger till en
  serviceavgift per transaktion. Föredra avstängt om inte användaren vill
  ha det.
- Flöde: välj stad → sök zoner efter zonkod eller namn-/adresstext
  (delsträngsfilter; resultaten visar ingen karta/avstånd/taxor) → zonsidan
  visar taxa, dygnsmaximum, tidsgräns → ställ in sluttid (30-minuterssteg;
  standard är +12 h, ändra det alltid) → välj fordon →
  "Starta parkering". Inget betalnings-/verifieringssteg visas före den
  sista knappen, så det sista klicket ÄR köpet.
- Sidan för pågående parkering: "Change automatic stop time" +/-
  förlänger i 30-minuterssteg; röd "Stop parking" avslutar sessionen.
  Förläng genom att ändra stopptiden, aldrig genom att köpa en andra
  biljett.
- Zonsökning fungerar också som första reservkontroll när neutrala källor
  inte kan identifiera en parkerings operatör: sök gatan/adressen och matcha
  anläggningens namn + plats mot GPS-punkten (samma gata ensam räcker inte).

### Aimo Park — andra reserv / garageoperatör
- Webbapp: `aimoapp.aimopark.io`.
- **Inloggningsfälla:** det verkliga kontot kan vara Sign in with Apple
  medan en Google-inloggning skapar/öppnar ett tomt konto utan fordon eller
  kort. Bekräfta med användaren vilken identitet som har deras
  fordon/betalning, anteckna den här som en platshållare
  (`YOUR_AIMO_IDENTITY`) och använd aldrig den tomma.
- Sessionen finns kvar i molnwebbläsaren när man väl är inloggad.
- Sökning efter zonkod och startflöde fungerar på webben. Serviceavgift per
  ny biljett (observerat 4.95 kr), ingen vid förlängning — ännu ett skäl att
  förlänga i stället för att köpa nytt. Tidigt avslut debiterar bara använd
  tid.
- Tvåa i reservordningen: om Parkster inte har någon matchande anläggning,
  sök i Aimo på samma sätt innan du ber användaren läsa skylten.

### ePARK — verifierad reserv
- Inloggning med e-post + lösenord; spara i Secure Vault.
- Verifiera att skylten är standard och att ett betalkort är kopplat innan
  du litar på det. Zonsökning efter namn/stad fungerar; sökning efter rå
  zonkod kan misslyckas — sök efter anläggningens namn i stället.
- Förläng/avsluta på webben: verifiera en gång på en verklig session innan
  du litar på det obevakat.

### EasyPark — begränsat på webben
- Webbinloggning är endast mobilnummer + SMS-kod (ingen Google-/e-post-
  inloggning på webben, även om en e-post är kopplad till kontot). Sessionen
  finns kvar i molnwebbläsaren — be inte om en kod vid varje inloggning;
  endast när sessionen faktiskt har gått ut.
- Webbappen (`web.easypark.net`) startar parkering endast för Stockholms
  stads gatuparkering (taxakoder); anläggningar utanför gatan hittas inte.
  Överlappar mestadels Parkster, så behandla som sista utväg för gatorzoner.
- Apple Pay stöds inte på webben; ett kort måste vara kopplat till kontot
  för webbköp. Kontrollera kontonivån: procentuella serviceavgifter
  (t.ex. "Small" 15%, min 4.95 kr) gäller på vissa nivåer.

### APCOA — känt blockerad, försök inte blint igen
- Appkontot kan vara Sign in with Apple, men webbportalerna erbjuder det
  inte: `service.apcoa.se` har endast BankID / användarnamn-lösenord och är
  en avtalsportal — BankID där misslyckas med avtalsmatchningen. Försök inte
  BankID igen.
- FLOW-webben (`app.apcoaflow.com`) är rätt ingång men kan visa en
  människokontroll som inte klaras i molnwebbläsaren. Om den blockeras,
  rapportera det och be användaren ta över en gång för att klara kontrollen;
  loopa inte försök.

### Mobill — registrering krävs
- Webköp finns (Stockholms webköp avgiftsfria), men det finns inget
  gästflöde: användaren måste ha ett konto först. Registrera endast med
  användarens godkännande, sätt och spara lösenordet själv (regel 4) och
  verifiera inloggning + skylt + betalning före första användning.

### Stockholm Parkering
- Ingen egen webbutcheckning. Betala via Parkster / EasyPark / ePARK /
  Mobill.

### ANPR- / efterbetalningsgarage (köpcentrum m.m.)
- Köp inte i förväg. Fri period + efterbetalning/Autopay hanterar det; att
  köpa en biljett i förväg kan dubbeldebitera.

## Checklista för första uppsättning (per plattform)

- [ ] Logga in i **moln**webbläsaren med korrekt identitet.
- [ ] Bekräfta att registreringsskylten finns; lägg till den om den saknas.
- [ ] Bekräfta att betalningsmetod är kopplad; anteckna endast de sista 4
      siffrorna.
- [ ] Anteckna serviceavgiftens beteende (per biljett vs per förlängning,
      nivåer, abonnemang som Parkster Komplett).
- [ ] Gå igenom köpflödet till sista knappen **utan att trycka på den**;
      anteckna var zonsökning, varaktighet och fordonsval finns.
- [ ] Gå igenom förlängnings- och avslutskontroller på en verklig (eller
      den första verkliga) sessionen.
- [ ] Sätt upp förhandsgodkännande för betalning med en gräns; anteckna
      utgång och förnya efter användning.
- [ ] Anteckna: plattform, inloggningsidentitetens typ (inte lösenordet),
      skylt, kortets sista 4, avgiftsanteckningar, verifieringsdatum.
      Förvara hemligheter i valvet.

## När inloggningen misslyckas

- Fel identitet (tomt konto) → byt till den antecknade identiteten;
  registrera inte ett nytt konto och lägg inte till skylt/kort på det tomma.
- Sessionen har gått ut → logga in igen i molnwebbläsaren; SMS-/e-postkod
  via den anslutna brevlådans skyddade flöde, inte genom att be användaren
  vidarebefordra.
- Människokontroll / BankID-mismatch → stanna, rapportera exakt vad sidan
  visade, erbjud användarövertagande i molnwebbläsaren. Flytta aldrig
  flödet till telefonens webbläsare.
- Rapportera endast vad sidan faktiskt gjorde; påstå aldrig att en kod
  avvisades innan den fylldes i, eller att en inloggning lyckades innan
  kontosidan visar rätt fordon.

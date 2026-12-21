> **Language / Språk / 语言：** [English](PREAPPROVAL.md) · [Svenska](PREAPPROVAL.sv.md) · [中文](PREAPPROVAL.zh.md)

# Guide för förhandsgodkännande av parkeringsbetalning för AI-agenter

Så ordnar du betalningsgodkännande **före** ett obevakat parkeringsköp, så
att agenten aldrig väntar på ett godkännandekort medan bilen står oskyddad.
Skriven utifrån verkliga sessioner (Stockholmsområdet, dec 2026). Detta är
komplementet till `PLATFORM-LOGIN.md`.

**Förhandsgodkännande är inte överförbart.** Varje användare/agent-par
skapar sina egna godkännanden på sitt eget konto. Dela aldrig ett
`purchase_id`, godkännandereferens, kort eller konto mellan användare; den
här filen beskriver endast proceduren. Ersätt platshållarna med användarens
egna uppgifter; lägg aldrig lösenord, koder eller fullständiga kortnummer i
den här filen, i chatten eller i ett repo.

## Varför förhandsgodkänna

- Ett första parkeringsköp brukar fråga efter betalningsgodkännande;
  förlängningar brukar inte göra det. Lita inte på "brukar" — ordna
  godkännande i förväg för varje plattform du kan köpa på.
- Att vänta på godkännande vid köptillfället lämnar bilen oskyddad.
  Observerat: ett första köp väntade ~10 minuter på godkännande, vilket
  lämnade en 14-minuters oskyddad lucka. Den luckan är en bötesrisk, inte
  en olägenhet.
- Det finns **inget generellt godkännande**. Varje godkännande täcker ett
  köp, en handlare/plattform, upp till en angiven maxsumma, fram till ett
  utgångsdatum. Budgetera för förnyelser; lova inte användaren "godkänn en
  gång, parkera för alltid".

## Vad som ska sättas upp

Ett stående förhandsgodkännande per plattform som agenten kan köpa på,
t.ex.:

| Plattform | Gräns (exempel) | Täcker |
| --- | --- | --- |
| Parkster | 60 SEK | En 30-minutersbiljett + serviceavgift |
| Aimo | 60 SEK | En 30-minutersbiljett + 4.95 kr serviceavgift |

- Dimensionera gränsen till en kort biljett plus avgifter i användarens
  stad, inte till en dags parkering. Gränsen är ett tak; debiteringen är
  utcheckningens faktiska summa.
- Ha ett separat godkännande per plattform. Ett godkännande för Parkster
  täcker inte Aimo, ePARK eller någon annan handlare.
- Anteckna för varje godkännande: plattform, gräns + valuta, utgångsdatum,
  skandedatum och var referensen finns. Förnya **efter användning** och
  **före utgång** — vilket som kommer först. Ett utgånget eller förbrukat
  godkännande som upptäcks vid köptillfället är det fel den här filen finns
  för att förhindra.

## Procedur (Muse)

Följ `~/docs/chat/browser-purchase-preapproval.md` för det exakta
kontraktet; den parkeringsspecifika formen är:

1. **Sammanfatta specifikationen i chatten och få användarens bekräftelse**
   innan du begär godkännande. Sammanfattningen listar, var och en med en
   kort fet etikett: artikeln (t.ex. "one 30-minute parking ticket on
   Parkster for plate `YOUR_PLATE`, zone chosen by the point check"),
   betalning (handlarsparad kort / plånbokskort, endast sista 4) och
   maxsumman som ett tak som användaren kan ändra. Användarens ursprungliga
   begäran ensam är inte en bekräftelse av den specifikation du utformade.
2. **Begär godkännande** med `permissions.preapprove`: en åtgärd,
   `connector: "browser"`, bindning med `intent` som börjar med "Buy …",
   `items`, `requirements` (t.ex. "30 minutes only", "extend, never
   re-buy"), `shipping: "no delivery — parking ticket"`,
   `merchant_policy` som namnger den enda plattformen,
   `delegated_choices` (t.ex. zonval genom punktkontroll) och
   `max_total: {decimal: "60.00", currency: "SEK"}`.
   - Omedelbart köp: utelämna `schedule_id`; godkännandet varar 12 timmar
     om inte `expires_at` är tidigare.
   - Schemalagt/stående köp: skapa cron först (uppsättningskropp som
     förbjuder köp), skicka dess ID som `schedule_id`, sätt `expires_at`
     till slutet av köpfönstret (standard 30 dagar) och uppdatera sedan
     cron-kroppen med de godkända villkoren efter godkännande.
   - Sätt `binding.wallet` endast för en uttrycklig användarpreferens för
     plånbok; utelämna det annars och låt utcheckningen välja betalning.
     En preferens för handlarsparad kort går i webbläsaruppdraget.
3. **Rapportera den verkliga utgången** från den returnerade
   specifikationen, som kan vara tidigare än begärt. Sätt en
   förnyelsepåminnelse före den.
4. **Vid köptillfället**, skicka godkännandet till webbläsaruppgiften:
   `browser.browse` med `purchase_id` satt till det godkända köpet,
   molnwebbläsare, uppdrag som anger plattform, zonkod, skylt, 30 minuter
   och "extend by changing stop time, never re-buy". Granska den levande
   kundvagnen mot de godkända villkoren (valuta, maxsumma) innan du
   bekräftar; godkännandet täcker inte val utanför specifikationen.
5. **Efter köpet**, rapportera plattform, zonkod, belopp och sluttid;
   schemalägg förlängningsuppvaknandet 15 minuter före utgång; och köa
   förnyelse av det förbrukade godkännandet medan användaren är närvarande.

## Förnyelse, ändringar, avbokning

- **Förnya** när godkännandet är förbrukat, nära utgång eller villkoren
  ändras (gräns, plattform, skylt): återgå till chattbekräftelse, sedan
  `permissions.preapprove` med samma `purchase_id` och hela den föreslagna
  specifikationen. Ett förnyat köp får en ny godkännandeperiod.
- **Ändrade villkor kräver ny bekräftelse.** Sträck inte ett godkännande
  till en högre gräns, en annan plattform eller en längre biljett för att
  situationen är brådskande; köp den täckta biljetten och rapportera.
- **Avboka** genom att ta bort den ägande cron (`cron.remove`) och/eller
  stänga webbläsaruppgiften som håller godkännandet. Att stoppa arbetet
  avbokar inte en redan köpt biljett — avsluta parkeringssessionen på
  plattformen separat.
- Ett köp som avbokats av användaren i Wallet kan inte förnyas; starta ett
  nytt köp i stället.

## Felhantering

- **Inget giltigt godkännande vid köptillfället:** vänta inte tyst. Tala
  omedelbart om för användaren att bilen är oskyddad, begär godkännande nu
  och köp så snart det landar. Anteckna det oskyddade intervallet.
- **Utcheckningssumma över gränsen / fel valuta:** skicka inte in. Förnya
  med korrigerade villkor efter användarbekräftelse.
- **Osäkert utfall** (inskickat, ingen bekräftelse): köp inte igen.
  Kontrollera plattformens sida för pågående parkering först; en
  dubblettbiljett är värre än en sen rapport.
- **Förlängning frågar oväntat:** behandla det som ett första köp —
  godkännande måste redan finnas; om det inte gör det, eskalera till
  användaren genast i stället för att låta sessionen gå ut.

## Checklista

- [ ] Ett förhandsgodkännande per plattform (Parkster, Aimo, …), gräns
      dimensionerad till en kort biljett + avgifter.
- [ ] Specifikation sammanfattad och bekräftad av användaren innan begäran.
- [ ] Verklig utgång antecknad; förnyelsepåminnelse satt före utgång.
- [ ] Förnyelse köad efter varje användning.
- [ ] Webbläsaruppgiften vid köp bär `purchase_id`, molnwebbläsare,
      30 minuter, förläng-aldrig-köp-nytt.
- [ ] Varje köp/förlängning rapporterat med zon, belopp, sluttid.
- [ ] Ingen godkännandereferens, kort eller konto delat mellan användare.

[English](SKILL.md) · **Svenska** · [中文](SKILL.zh.md)

<!-- Sanerad delningskopia: ersätt platshållare med dina egna uppgifter; committa aldrig registreringsnummer, adresser, Wi-Fi-namn, tokens eller kortuppgifter. -->

# Punktkontroll av parkeringszon

## Bygg kandidatlistan från den exakta punkten

- Utgå från den exakta GPS-punkten, gatusträckan och sidan av gatan när det finns, och reversera geokoda punkten innan du söker i någon parkeringsapp på adress.

- Sök på minst tre sätt och slå ihop resultaten till en kandidatlista. Sök gatunamnet, de intilliggande gatorna vid närmaste korsning och det kommunala systemet för gatuzoner i den staden.

- Behandla en adressökning som returnerar en off-street-parkering som en enda kandidat, aldrig som bevis för att det är den enda zonen vid punkten. Gatuzoner dyker ofta inte upp i en adressökning alls.

- Håll kommunala gatuzoner, off-street-parkeringar och privata zoner som separata kandidater med deras operatör, zonkod, taxa och exakta läge, även när de delar gatunamn.

## Kontrollera regeln för den sträckan i dag

- Kontrollera föreskriften för den exakta gatusträckan vid punkten, inte bara det större området eller taxazonen. Intiliggande sträckor av samma gata kan ha olika servicedagar, tidsgränser och förbudsfönster.

- Ange om parkering är tillåten vid den punkten i dag vid aktuell tid, och till vilken tid, innan du köper. Ta med servicedag, städfönster, maximal parkeringstid och boende- eller områdesregel som ändrar svaret.

- Kontrollera vad som ändras vid förlängning eller övernattning, till exempel ett förbudsfönster på morgonen eller en kort maximal parkeringstid som börjar senare, och namnge den gränsen före första köpet.

- Be användaren läsa skylten vid bilen när sträckans regel inte kan låsas till punkten från publicerade källor, i stället för att gissa från områdesregeln.

## När publicerade källor inte kan identifiera operatören

- Identifiera operatören och zonkoden från neutrala publicerade källor först (kommunala sidor, anläggningens/operatörens anläggningssidor, sträckföreskrifter). Använd inte sökning på parkeringsplattformar för att upptäcka eller sampla parkeringar; det snedvrider identifieringen.

- Om neutrala källor fortfarande inte kan bekräfta vilket företag som säljer biljetter till just den parkeringen eller vad dess zonkod är, använd plattformarna själva som reservkontroll, i denna ordning: öppna först Parkster och sök gata/adress/zon för att se om just den parkeringen finns där med en zonkod; om Parkster inte har någon träff, öppna sedan Aimo och kontrollera på samma sätt.

- En plattformsträff räknas bara när den listade anläggningens namn och läge motsvarar den exakta parkeringen vid GPS-punkten, inte bara samma gata. Anteckna plattform, zonkod och taxa som hittats, samt datumet för kontrollen.

- Om varken Parkster eller Aimo listar den, gissa inte en operatör utifrån POI-data, ett telefonnummer eller en närliggande anläggning. Be användaren läsa operatörsnamnet och zonkoden på skylten vid bilen.

## Köp bara när en kandidat överlever

- Köp utan att fråga bara när en kandidat återstår efter punktkontrollen och den matchar GPS-punkten, det kommunala gatuzonsystemet där ett sådant gäller, och sträckans regel för i dag.

- Lista varje överlevande kandidat med dess läge, operatör, taxa och regelskillnad och fråga användaren vilken de parkerade i när mer än en kandidat överlever eller källorna står i konflikt. Välj inte själv den närmaste eller billigaste kandidaten.

- Tillämpa samma kandidatkontroll vid automatiserade eller schemalagda köp utan någon som tittar på. En automationstrigger, ett gatunamn eller ett enda sökresultat ersätter aldrig punktkontrollen.

- Rapportera varje köp och förlängning med zonkod, taxa, start- och sluttid och sträckgränsen som kan avsluta den, så att en fel zon syns direkt.

## Verktyg

- Använd en places-/kartsökning för att identifiera gatan, korsningen och närliggande parkeringar vid en punkt.
- Använd webbsökning för kommunala taxasidor och sträckföreskrifter (LTF eller lokal motsvarighet).

## Webbplatser

- Använd en browser på parkeringsoperatörens webbplats som användaren använder och på stadens parkeringssidor för den kommunala gatutaxan och sträckföreskrifterna. Ta med den exakta punkten, gatusträckan, datumet och lokal tid i uppgiften, och be om varje kandidatzon vid den punkten med dess kod, taxa och regel, inte bara första adressträffen.

## Val av browser för att köpa parkering

- Köp/förläng/stoppa alltid parkeringsbiljetter i **cloud-browsern** (`browser: "cloud"`), aldrig telefon-/enhetsbrowsern. Operatörssessioner (Parkster, Aimo Sign in with Apple) består i cloud-browsern; telefonbrowserns session består inte och fastnar på inloggningssidan (observerat: en Aimo-inloggning fastnade på en enhetsbrowser — om den parkeringen hade varit Aimos hade biljetten inte kunnat köpas).
- Detta gäller även plattformarnas reservkontroll (sökningen Parkster → Aimo): kör den i cloud-browsern så att en hittad anläggning kan köpas i samma session utan ny inloggning.
- Fall inte tillbaka till telefonbrowsern när cloud-inloggningen är långsam; åtgärda cloud-sessionen i stället. BankID-flöden använder likaså cloud-browsern så att användaren kan skanna med sin telefon.

## Alternativ för bättre resultat

- Anteckna en verifierad zon och sträckregel för en plats där användaren ofta parkerar, med datumet då den kontrollerades, och kontrollera den igen när veckodagen eller tiden ändrar regeln.

- Föredra ett kort första köp med förlängningar framför ett långt köp när en sträckgräns senare på dagen är osäker, så att biljetten kan stoppa före ett förbudsfönster.

## Lärdomar från en verklig misslyckad identifiering

- En enda köpbar kandidat i närheten = köp direkt, fråga inte. Höjden är personens, inte bilens (bilen kan stå vid gatan medan personen är uppe inom Wi-Fi-räckvidd); höjd utesluter bara kandidater, skapar aldrig ensam en konflikt/fråga.
- Samma taxa (t.ex. Taxa A) ≠ samma zonkod. Koder för gata och off-street (tomtmark) kan skilja sig åt; kommuner varnar uttryckligen för detta. Påstå aldrig att biljetter är utbytbara utan bevis.
- POI-data är en ledtråd, inte bevis: den kan berätta att en parkering finns i närheten, men dess detaljer om operatör/telefon/"endast boende" kan vara föråldrade eller felaktiga. Använd POI:n för att hitta parkeringen, verifiera sedan vem som säljer biljetter där på en plattform eller skylten. Presentera inte en overifierad operatörsgissning som en kandidat för användaren.
- Plattformarnas reservkontroll fungerar: i det observerade fallet misslyckades neutrala källor, och en Parkster-sökning hittade den exakta anläggningen och dess zonkod. Ordning Parkster → Aimo.
- Dubbel event-flush (KV eventual consistency) kan spawna parallella workers med motstridiga slutsatser. Deduplicera efter type|ts|address-signatur, ack:a dubbletter.
- Hastighet: ack:a först, känd plats direkt, okänd kontroll ~2 min och rapportera sedan aktuell slutsats; djupkontrollera inte före första rapporten. Detektion ≠ användaren vet; användaren väntar 5 min = misslyckande.
- Behåll råa samplePoints (seq/lat/lng/elev/pressure) i den aggregerade händelsen för felsökning; att radera väntande punkter förlorar banan.
- Karta: märk ut samplingspunkter och närliggande adressmarkörer tydligt åtskilda; schematiska punkter måste markeras som inte uppmätta.
- Köp parkering bara i cloud-browsern, aldrig telefon-/enhetsbrowsern: operatörssessioner består i cloud-browsern och kanske inte består på en enhetsbrowser.

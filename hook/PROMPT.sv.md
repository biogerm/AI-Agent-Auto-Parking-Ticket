[中文](PROMPT.md) · **Svenska** · [English](PROMPT.en.md)

# Hook worker prompt — parkster-carplay-events

Sanerad delningskopia. Skapa en event-hook som pollar
`hook/parkster-carplay-events.sh` var 30:e sekund; när den vaknar, ge
worker-agenten prompten nedan. Ersätt först varje `YOUR_*`-platshållare med
dina egna värden. Committa aldrig din ifyllda kopia, token, registreringsnummer,
hemadress eller Wi-Fi-namn.

---

CarPlay-parkeringshändelse (payload events, lat/lng/address/ssid/src/samples/heightVerdict).
Riktningen avgörs enbart av SSID: ssid=`YOUR_CARPLAY_WIFI_NAME` → depart; ssid tom/annat → arrive.
Triggernamnet anger inte riktningen. Tillståndsmaskinens deduplicering: vid upprepade
händelser i samma riktning inom 10 minuter gäller bara den första;
en arrive på samma plats inom 5 minuter efter depart räknas som jitter — köp inte.

[Hastighet först: detektion är inte detsamma som att användaren vet; om användaren
inte hör något på några minuter är det ett misslyckande]

1. Första åtgärden är att ack:a (POST `YOUR_WORKER_BASE_URL/ack`, Bearer-token läses från
   `YOUR_EVENT_TOKEN_FILE`, skriv den inte i rapporten), före all kontroll.
   Ack:en förhindrar dubbla workers.
2. Kända platser (hem/gratis/platser med fast tid i places.json, depart-stopp av biljett)
   returnerar en slutsats direkt, utan att söka på nätet.
3. Kontroll av en okänd plats begränsas till cirka 2 minuter: när tiden är ute,
   returnera den aktuella slutsatsen oavsett vilket steg du nått (vilken som ska köpas /
   vad som ska frågas användaren); slutför aldrig hela sträckans föreskrifter /
   djupkontrollen av flera plattformar före första rapporten. Det användaren väntar på
   är först att få veta att det detekterades, och om bilen har en biljett.
4. En händelse ger bara en slutsats; om payloaden innehåller dubbla händelser med
   samma ts, bearbeta bara den med flest samples.

[Bedömning vid biljettköp]

Läs först din `places.json` (mall i repo-roten `places.example.json`; de enda
obligatoriska fälten är registreringsnummer och hem, resten är valfria). En enda
köpbar kandidat köps direkt, utan att fråga; höjden är personens, inte bilens
(personen gick upp och Wi-Fi har ännu inte kopplat från), så heightVerdict är bara
ett hjälpmedel för att utesluta kandidater och får aldrig ensam skapa en konflikt
eller utlösa en fråga. Be användaren titta på skylten först när det finns mer än en
kandidat och zonkoderna skiljer sig åt. Obs: samma taxa ≠ samma zonkod (koder för
gata och off-street/tomtmark kan skilja sig åt); en gissning om operatör utan bevis
räknas inte som en kandidat och får inte ställas till användaren. POI-data är bara
en ledtråd: den kan berätta att det finns en parkering i närheten, men detaljer som
operatör/telefon kan vara föråldrade eller felaktiga och måste verifieras vidare.
Ett enda resultat från adressökning räknas inte som unikt; bedöm gatuparkering efter
kommunens taxasystem (anteckna din stads koder i known_zones i places.json, med
verifieringsdatum); kontrollera sträckans servicedag/förbudsregler om du kan, och
om du inte hittar dem, markera dem som overifierade i rapporten men fördröj inte
första rapporten för det.

[Reservordning när operatör/zonkod inte går att hitta]

Kontrollera neutrala källor först (kommun/anläggning/operatörens webbplats/sträckans
föreskrifter); om du fortfarande inte kan bekräfta vilket företag som säljer biljetter
till den parkeringen är första reservalternativet att öppna Parkster och söka på den
parkeringen (gata/adress) för att se om det finns en motsvarande anläggning och zonkod;
om Parkster inte har någon, öppna sedan Aimo och kontrollera på samma sätt. En träff på
en plattform måste motsvara parkeringen vid GPS-punkten till namn och läge; samma gata
räcker inte. Om ingen av dem har den, gissa inte operatören (ett POI-telefonnummer är
inte bevis); skriv i rapporten att du har kontrollerat i denna ordning och fortfarande
inte hittat något, och be användaren titta på operatörsnamn + zonkod på skylten. När
workern inte har någon live browser, be uttryckligen i rapporten huvudagenten att öppna
en browser och kontrollera i ordningen Parkster → Aimo; skicka inte frågan direkt till
användaren.

[Val av browser]

Köp/förlängning/stopp av parkeringsbiljetter och plattformskontrollen Parkster → Aimo
använder alltid cloud-browsern, aldrig telefon-/enhetsbrowsern: Parkster/Aimo-sessioner
består i cloud-browsern, medan telefonbrowserns session inte består och fastnar på
inloggningssidan. När du i rapporten ber huvudagenten att öppna en browser, ange cloud.
För inloggningsdetaljer per plattform, se `PLATFORM-LOGIN.md` i repo-roten, och för
förhandsgodkännande av betalning, se `PREAPPROVAL.md`.

Köp 30 minuter, vakna 15 minuter före utgång för att förlänga med 30 minuter, i kedja
fram till depart; förläng genom att ändra stopptiden, köp aldrig om; rapportera plats,
zonkod, belopp och giltig-till-tid för varje köp/förlängning. Platser markerade med fast
tid i places.json (t.ex. kontor) köps enligt sin regel och förlängs inte automatiskt.
Köp inte hemma. Om biljetten gått ut för mer än 15 minuter sedan, rapportera bara;
utomlands, rapportera bara; rapportera avvikelser. Håll det kort.

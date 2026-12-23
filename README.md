# Yamie Pastabar

Een website voor een pastarestaurant op de Dam in Amsterdam. Klanten bestellen, de keuken maakt het klaar en een bezorger brengt het op de fiets weg.

Deze repository heeft een branch per stap:
- `stap-1`: het menu en inloggen per rol
- `stap-2`: bestellen en bezorgen (bouwt voort op stap 1)
- `stap-3`: openingstijden (bouwt voort op stap 2)

## Hoe start je de website
Installeer Node.js, voer `npm install` uit en start met `node server.js`.
Open daarna http://localhost:3000 in de browser. Voor het zoeken van adressen, het uitrekenen van de afstand en het ophalen van feestdagen is internet nodig.

## Testaccounts
Eigenaar: eigenaar1 / eigenaar123. Keuken: keuken1 / keuken123. Bezorger: bezorger1 / bezorger123. Een klant maakt zelf een account op de beginpagina.

## Wat kan de klant?
- Het menu bekijken, ook zonder in te loggen. Gerechten staan in groepen (Pasta, Drinken), met naam, prijs en plaatje.
- Zelf een account maken, inloggen en uitloggen.
- Gerechten in de winkelmand zetten, het aantal aanpassen en het totaal zien.
- Een postcode en huisnummer invullen. De website zoekt zelf de straat en de plaats erbij, zodat er geen typfouten in het adres komen.
- De bezorgkosten zien. Die hangen af van de afstand op de fiets vanaf het restaurant. Tot 3 km kost bezorgen € 2,50, tot 6 km € 3,50. Verder weg bezorgen we niet en dat staat dan netjes in beeld.
- Bestellen en daarna bij "Mijn bestellingen" de status volgen: ontvangen, in de keuken, klaar, onderweg of bezorgd. De status ververst vanzelf.
- **Nieuw in stap 3:** bovenaan de pagina staat altijd of het restaurant open is. Is het open, dan staat er bijvoorbeeld "Nu open tot 22:00". Is het dicht, dan staat er bijvoorbeeld "Gesloten, morgen open om 16:00". Is er een bijzondere reden, zoals een feestdag, dan staat die er ook bij.
- **Nieuw in stap 3:** als het restaurant dicht is, kan de klant niet bestellen. De knop "Bestellen" blijft dan grijs. De melding ververst vanzelf, dus een klant die lang op de pagina blijft staan, ziet het ook als het restaurant dichtgaat.

## Wat kan de eigenaar?
- Inloggen en een eigen scherm zien dat alleen voor de eigenaar is.
- Gerechten toevoegen, de naam, prijs, plaatje en groep aanpassen, en een gerecht uitzetten. Een gerecht dat uit staat, ziet de klant niet meer.
- Accounts maken voor medewerkers in de keuken en bezorgers.
- **Nieuw in stap 3:** voor elke dag van de week instellen van hoe laat tot hoe laat het restaurant open is, of een hele dag dicht zetten.
- **Nieuw in stap 3:** één datum anders zetten, met een verplichte reden. Bijvoorbeeld 31 december van 16:00 tot 20:00 met de reden "Oudejaarsavond", of een hele dag dicht. Dat geldt alleen voor die dag. De dag erna gelden de gewone tijden weer. De eigenaar kan zo'n aangepaste dag ook weer weghalen.
- **Nieuw in stap 3:** de komende feestdagen zien. Die komen vanzelf binnen, de eigenaar hoeft ze niet in te typen. Per feestdag kiest de eigenaar "open" of "dicht". Een feestdag waarvoor "open" is gekozen, volgt de gewone tijden van die weekdag.

## Wat doet de keuken?
- Ziet nieuwe bestellingen met de gerechten en aantallen.
- Zet een bestelling eerst op "in de keuken" en daarna op "klaar". Daarna verdwijnt hij uit het scherm van de keuken.

## Wat doet de bezorger?
- Ziet de bestellingen die klaar zijn, met adres, afstand en gerechten.
- Zet een bestelling op "onderweg" en daarna op "bezorgd".

## Hoe gaat een bestelling?
1. De klant kiest gerechten en vult een adres in. Dit kan alleen als het restaurant open is.
2. De bestelling krijgt de status "ontvangen" en verschijnt bij de keuken.
3. De keuken maakt hem klaar en zet hem op "klaar". Dan ziet de bezorger hem.
4. De bezorger brengt hem weg en zet hem op "bezorgd". De klant ziet elke stap.

## Hoe werken de openingstijden? (nieuw in stap 3)
Voor elke dag bekijkt de website in deze volgorde welke tijden gelden:
1. Is er voor die datum een aangepaste dag of een feestdag-keuze gemaakt? Dan gelden die.
2. Zo niet, dan gelden de gewone tijden van die dag van de week.

De website rekent altijd met de tijd in Nederland (Amsterdam), ook als de computer waarop de website draait een andere tijd heeft. Zo gaat de winter- en zomertijd goed.

**Bestellen buiten de tijden kan niet.** Dit wordt niet alleen in de browser gecontroleerd, maar ook door de server zelf bij elke bestelling. Een klant met een oude pagina die nog openstaat, of iemand die probeert de knop te omzeilen, krijgt de melding dat het restaurant gesloten is. De bestelling wordt dan niet geplaatst.

**Wat als de zaak na middernacht dichtgaat?** Dan vult de eigenaar bijvoorbeeld 18:00 tot 01:00 in. De website ziet dat de sluittijd vroeger is dan de openingstijd en snapt dat het restaurant tot de volgende ochtend open blijft. Om 00:30 staat er dus nog "Nu open tot 01:00", ook al is het al een nieuwe dag.

**Wat als de eigenaar vergeet een feestdag in te vullen?** Dan gelden de gewone tijden van die dag. We hebben hiervoor gekozen omdat een restaurant dat op een gewone dag open is, anders onnodig bestellingen mist. Om te voorkomen dat het onbedoeld gebeurt, laat het eigenaarsscherm een gele waarschuwing zien voor elke feestdag in de komende 14 dagen waarvoor nog geen keuze is gemaakt.

## Koppelingen met andere diensten
- **PDOK Locatieserver** (gratis, van de overheid) zoekt het adres bij een postcode en huisnummer.
- **OSRM** (gratis, op basis van OpenStreetMap) rekent de afstand op de fiets uit tussen het restaurant en de klant.
- **Nager.Date** (gratis, nieuw in stap 3) geeft de feestdagen in Nederland. We laten alleen de echte feestdagen zien, dus bijvoorbeeld wel Eerste Kerstdag en Koningsdag, maar niet Goede Vrijdag. De website haalt dit jaar en het volgende jaar op, zodat de eigenaar ook in december nog vooruit kan kijken. De lijst wordt een paar uur onthouden, zodat we de dienst niet onnodig vaak vragen.

Voor deze diensten is geen account nodig.

## Wat als er iets misgaat?
- **Postcode bestaat niet of is verkeerd getypt:** de klant ziet een duidelijke melding en kan niet bestellen tot het adres klopt. Er is geen foutpagina of wit scherm.
- **Een koppeling werkt even niet:** de klant krijgt een vriendelijke melding om het zo nog eens te proberen. De website blijft werken.
- **Een gerecht gaat uit het menu terwijl het in een winkelmand zit:** bij het bestellen haalt de website het gerecht uit de winkelmand en laat dat weten.
- **Te ver weg:** de klant ziet "Wij bezorgen hier niet" met het aantal kilometers.
- **De feestdagen kunnen niet worden opgehaald (nieuw in stap 3):** de eigenaar ziet een melding om het later nog eens te proberen. De openingstijden en het bestellen blijven gewoon werken, want die hangen niet van die dienst af. Een feestdag-keuze wordt alleen opgeslagen als de website kan controleren dat het echt een feestdag is.
- **Foute invoer bij de openingstijden (nieuw in stap 3):** een tijd die geen tijd is, een datum die al voorbij is, een aangepaste dag zonder reden, of een openingstijd die gelijk is aan de sluittijd, wordt geweigerd met een duidelijke melding.

## Veiligheid
- Wachtwoorden worden nooit als gewone tekst bewaard, maar versleuteld (gehasht).
- De server controleert bij elke pagina en actie wie je bent en welke rol je hebt. Een klant die het adres van het eigenaarsscherm intypt, krijgt de melding "Hier mag je niet komen." Hetzelfde geldt voor de schermen van keuken en bezorger.
- Alleen de eigenaar kan openingstijden, aangepaste dagen en feestdag-keuzes aanpassen. Dat wordt ook op de server gecontroleerd.
- Prijzen, totaal en bezorgkosten worden altijd op de server uitgerekend, nooit alleen in de browser.
- Na het verversen van de pagina blijft iemand ingelogd, omdat de server dit onthoudt in een sessie.
- Bij een mislukte login zie je een duidelijke foutmelding, zonder te verraden of de gebruikersnaam of het wachtwoord fout was.

## Datamodel
We bewaren de gegevens in een SQLite-database:
- **Gebruikers:** naam, gebruikersnaam, versleuteld wachtwoord en rol (klant, eigenaar, keuken of bezorger).
- **Groepen:** de naam, bijvoorbeeld Pasta of Drinken.
- **Gerechten:** naam, prijs, plaatje, of het gerecht aan staat, en bij welke groep het hoort.
- **Bestellingen:** van welke klant, het adres, de afstand, de bezorgkosten, het totaal, de status en het moment van bestellen.
- **Bestelregels:** welke gerechten in een bestelling zitten en hoeveel. De naam en prijs worden op het moment van bestellen bewaard, zodat een oude bestelling niet verandert als de eigenaar later een prijs aanpast.
- **Openingstijden (stap 3):** voor elke dag van de week (maandag tot zondag) hoe laat het restaurant opengaat en dichtgaat, en of het die dag dicht is.
- **Afwijkende dagen (stap 3):** een datum met daarbij of het restaurant dicht is of andere tijden heeft, en de reden. Een afwijkende dag is of door de eigenaar zelf aangepast, of een keuze voor een feestdag.

Eén groep heeft meerdere gerechten. Eén klant kan meerdere bestellingen hebben. Eén bestelling heeft meerdere bestelregels. Openingstijden en afwijkende dagen staan los van de rest: ze worden bij elke bestelling gecontroleerd, maar horen niet bij een bepaalde bestelling. Het schema staat in het bestand `datamodel.md`.

## Gebruikte techniek
Node.js met Express, SQLite als database, gewone HTML, CSS en JavaScript.
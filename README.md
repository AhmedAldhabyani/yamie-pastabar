# Yamie Pastabar

Een website voor een pastarestaurant op de Dam in Amsterdam. Klanten bestellen, de keuken maakt het klaar en een bezorger brengt het op de fiets weg.

Deze repository heeft een branch per stap:
- `stap-1`: het menu en inloggen per rol
- `stap-2`: bestellen en bezorgen (bouwt voort op stap 1)
- `stap-3`: openingstijden (bouwt voort op stap 2)
- `stap-4`: menubeheer en voorraad (bouwt voort op stap 3)

## Hoe start je de website
Installeer Node.js, voer `npm install` uit en start met `node server.js`.
Open daarna http://localhost:3000 in de browser. Voor het zoeken van adressen, het uitrekenen van de afstand, het ophalen van feestdagen en het opzoeken van streepjescodes is internet nodig.

## Testaccounts
Eigenaar: eigenaar1 / eigenaar123. Keuken: keuken1 / keuken123. Bezorger: bezorger1 / bezorger123. Een klant maakt zelf een account op de beginpagina.

## Wat kan de klant?
- Het menu bekijken, ook zonder in te loggen. Gerechten staan in groepen (Pasta, Drinken), met naam, prijs en plaatje.
- Zelf een account maken, inloggen en uitloggen.
- Gerechten in de winkelmand zetten, het aantal aanpassen en het totaal zien.
- Een postcode en huisnummer invullen. De website zoekt zelf de straat en de plaats erbij, zodat er geen typfouten in het adres komen.
- De bezorgkosten zien. Die hangen af van de afstand op de fiets vanaf het restaurant. Tot 3 km kost bezorgen € 2,50, tot 6 km € 3,50. Verder weg bezorgen we niet en dat staat dan netjes in beeld.
- Bestellen en daarna bij "Mijn bestellingen" de status volgen: ontvangen, in de keuken, klaar, onderweg of bezorgd. De status ververst vanzelf.
- Bovenaan zien of het restaurant open is, bijvoorbeeld "Nu open tot 22:00" of "Gesloten, morgen open om 16:00". Als het dicht is, kan er niet besteld worden.
- **Nieuw in stap 4:** zien als iets op is. Is een gerecht helemaal uitverkocht, dan staat er "Uitverkocht" en kan de klant het niet toevoegen. Is alleen één ingrediënt op en heeft de eigenaar gekozen dat het gerecht dan nog wel kan, dan staat er bijvoorbeeld "Parmezaan uitverkocht" onder het gerecht en kan de klant het nog steeds bestellen. Dit ververst vanzelf, ook als de klant al op de pagina staat. Staat een gerecht dat uitverkocht raakt al in de winkelmand, dan haalt de website het eruit en laat dat weten.

## Wat kan de eigenaar?
- Inloggen en een eigen scherm zien dat alleen voor de eigenaar is. In het scherm zijn nu twee pagina's: **Menubeheer** en **Voorraad**.
- Gerechten toevoegen, de naam, prijs, plaatje en groep aanpassen, en een gerecht uitzetten. Een gerecht dat uit staat, ziet de klant niet meer.
- Accounts maken voor medewerkers in de keuken en bezorgers.
- Per dag van de week de openingstijden zetten, één datum anders zetten met een reden, en per feestdag kiezen of het restaurant open of dicht is.
- **Nieuw in stap 4, bij Menubeheer:** bij elk gerecht kiezen welke ingrediënten erin zitten en hoeveel van elk. Bijvoorbeeld een cheeseburger: 1 broodje, 1 burger, 1 plak kaas en 2 plakjes tomaat. Bij elk ingrediënt kiest de eigenaar wat er gebeurt als het op is: óf het hele gerecht is uitverkocht, óf alleen dat ingrediënt is weg en kan het gerecht nog wel besteld worden. Heeft de eigenaar niets gekozen, dan is het hele gerecht uitverkocht.
- **Nieuw in stap 4, bij Voorraad:** een lijst van alle ingrediënten met hoeveel er van is. Komt er een levering, dan telt de eigenaar die erbij op. Een ingrediënt dat in geen enkel gerecht meer zit, kan verwijderd worden.
- **Nieuw in stap 4:** een nieuw ingrediënt toevoegen met de streepjescode. De eigenaar typt het nummer onder de streepjes, de website zoekt de naam erbij en vult die zelf in. Daarna vult de eigenaar alleen nog in hoeveel er is. Een scan met de camera is niet gebouwd: het nummer wordt ingetypt.

## Wat doet de keuken?
- Ziet nieuwe bestellingen met de gerechten en aantallen.
- Zet een bestelling eerst op "in de keuken" en daarna op "klaar". Daarna verdwijnt hij uit het scherm van de keuken.

## Wat doet de bezorger?
- Ziet de bestellingen die klaar zijn, met adres, afstand en gerechten.
- Zet een bestelling op "onderweg" en daarna op "bezorgd".
- **Nieuw in stap 4:** zodra de bezorger een bestelling op "bezorgd" zet, gaat de voorraad vanzelf omlaag. Dat is de enige plek waar dat gebeurt.

## Hoe gaat een bestelling?
1. De klant kiest gerechten en vult een adres in. Dit kan alleen als het restaurant open is en de gerechten niet uitverkocht zijn.
2. De bestelling krijgt de status "ontvangen" en verschijnt bij de keuken.
3. De keuken maakt hem klaar en zet hem op "klaar". Dan ziet de bezorger hem.
4. De bezorger brengt hem weg en zet hem op "bezorgd". De klant ziet elke stap, en de ingrediënten gaan van de voorraad af.

## Hoe werkt de voorraad? (nieuw in stap 4)
- Bij elk gerecht staat per ingrediënt hoeveel er voor één portie nodig is. Bestelt een klant 2 cheeseburgers, dan gaan er na het bezorgen 2 broodjes, 2 burgers, 2 plakken kaas en 4 plakjes tomaat van de voorraad af.
- Een ingrediënt telt als "op" zodra er minder is dan voor één portie nodig is.
- Een gerecht zonder ingrediënten is nooit uitverkocht, zoals een flesje water waar niets aan gekoppeld is.
- Bij het bestellen kijkt de website naar de hele bestelling. Bestelt een klant 5 gerechten waar samen meer van een ingrediënt in zit dan er is, dan wordt dat tegengehouden, ook als er voor één portie nog genoeg was. Dit gebeurt op de server, dus een klant met een oude pagina kan dit niet omzeilen.
- De voorraad kan nooit onder nul komen.
- De voorraad gaat pas omlaag bij "bezorgd", zoals de opdracht vraagt. Bestellingen die nog onderweg zijn, tellen dus nog niet mee. Hierdoor kan het in drukte gebeuren dat er iets meer besteld wordt dan er is, en blijft de voorraad dan op nul staan.

**Wat als een bestelling wordt geannuleerd?** Op dit moment kan een bestelling niet geannuleerd worden: de status gaat alleen vooruit. Omdat de voorraad pas bij "bezorgd" omlaag gaat, heeft een bestelling die niet wordt bezorgd nooit invloed gehad op de voorraad. Er hoeft dus niets terug te worden gezet.

**Wat als de streepjescode niet bekend is, of de eigenaar een verkeerd nummer typt?**
- Een nummer dat geen echte streepjescode kan zijn (verkeerd aantal cijfers, of een cijfer verkeerd getypt, wat de website aan het controlecijfer ziet) wordt direct geweigerd met een duidelijke melding.
- Is de streepjescode al in de lijst, dan zegt de website dat en wijst naar het bijtellen van een levering, zodat niets dubbel komt.
- Kent Open Food Facts de streepjescode niet, dan ziet de eigenaar dat en typt de naam zelf in.
- Werkt Open Food Facts even niet, dan krijgt de eigenaar een vriendelijke melding en typt de naam zelf in. De rest van de website blijft werken.

## Hoe werken de openingstijden?
Voor elke dag bekijkt de website in deze volgorde welke tijden gelden:
1. Is er voor die datum een aangepaste dag of een feestdag-keuze gemaakt? Dan gelden die.
2. Zo niet, dan gelden de gewone tijden van die dag van de week.

De website rekent altijd met de tijd in Nederland (Amsterdam). Bestellen buiten de tijden kan niet, en dat wordt ook door de server zelf gecontroleerd.

**Wat als de zaak na middernacht dichtgaat?** Dan vult de eigenaar bijvoorbeeld 18:00 tot 01:00 in. De website ziet dat de sluittijd vroeger is dan de openingstijd en snapt dat het restaurant tot de volgende ochtend open blijft.

**Wat als de eigenaar vergeet een feestdag in te vullen?** Dan gelden de gewone tijden van die dag. Het eigenaarsscherm laat een gele waarschuwing zien voor elke feestdag in de komende 14 dagen waarvoor nog geen keuze is gemaakt.

## Koppelingen met andere diensten
- **PDOK Locatieserver** (gratis, van de overheid) zoekt het adres bij een postcode en huisnummer.
- **OSRM** (gratis, op basis van OpenStreetMap) rekent de afstand op de fiets uit tussen het restaurant en de klant.
- **Nager.Date** (gratis) geeft de feestdagen in Nederland. We laten alleen de echte feestdagen zien.
- **Open Food Facts** (gratis, nieuw in stap 4) geeft de naam van een product bij een streepjescode. De website vraagt dit alleen aan als de eigenaar een nieuw ingrediënt toevoegt.

Voor deze diensten is geen account nodig.

## Wat als er iets misgaat?
- **Postcode bestaat niet of is verkeerd getypt:** de klant ziet een duidelijke melding en kan niet bestellen tot het adres klopt.
- **Een koppeling werkt even niet:** de gebruiker krijgt een vriendelijke melding om het zo nog eens te proberen. De website blijft werken.
- **Een gerecht gaat uit het menu of raakt uitverkocht terwijl het in een winkelmand zit:** bij het bestellen haalt de website het gerecht uit de winkelmand en laat dat weten. De bestelling wordt dan niet geplaatst met een gerecht dat er niet meer is.
- **Te ver weg:** de klant ziet "Wij bezorgen hier niet" met het aantal kilometers.
- **Foute invoer bij openingstijden of voorraad:** een tijd die geen tijd is, een aantal dat geen heel getal is, een ingrediënt dat dubbel in een gerecht staat, of een ingrediënt zonder hoeveelheid wordt geweigerd met een duidelijke melding.
- **Een ingrediënt verwijderen dat nog in een gerecht zit:** dat mag niet. De website zegt in welke gerechten het nog zit.

## Veiligheid
- Wachtwoorden worden nooit als gewone tekst bewaard, maar versleuteld (gehasht).
- De server controleert bij elke pagina en actie wie je bent en welke rol je hebt. Een klant die het adres van het eigenaarsscherm of de voorraadpagina intypt, krijgt de melding "Hier mag je niet komen."
- Alleen de eigenaar kan openingstijden, ingrediënten en voorraad aanpassen. Dat wordt ook op de server gecontroleerd.
- Prijzen, totaal, bezorgkosten en de voorraadcontrole worden altijd op de server gedaan, nooit alleen in de browser.
- Na het verversen van de pagina blijft iemand ingelogd, omdat de server dit onthoudt in een sessie.
- Bij een mislukte login zie je een duidelijke foutmelding, zonder te verraden of de gebruikersnaam of het wachtwoord fout was.

## Datamodel
We bewaren de gegevens in een SQLite-database:
- **Gebruikers:** naam, gebruikersnaam, versleuteld wachtwoord en rol (klant, eigenaar, keuken of bezorger).
- **Groepen:** de naam, bijvoorbeeld Pasta of Drinken.
- **Gerechten:** naam, prijs, plaatje, of het gerecht aan staat, en bij welke groep het hoort.
- **Bestellingen:** van welke klant, het adres, de afstand, de bezorgkosten, het totaal, de status en het moment van bestellen.
- **Bestelregels:** welke gerechten in een bestelling zitten en hoeveel. De naam en prijs worden op het moment van bestellen bewaard.
- **Openingstijden:** voor elke dag van de week hoe laat het restaurant open en dicht gaat.
- **Afwijkende dagen:** een datum met daarbij of het restaurant dicht is of andere tijden heeft, en de reden.
- **Ingrediënten (stap 4):** de naam, de streepjescode (als die er is) en hoeveel er in voorraad is.
- **Ingrediënten per gerecht (stap 4):** welk ingrediënt in welk gerecht zit, hoeveel er per portie nodig is en wat er gebeurt als het op is (hele gerecht uitverkocht, of alleen dit ingrediënt weg).

Eén gerecht heeft meerdere ingrediënten, en één ingrediënt kan in meerdere gerechten zitten. Het schema staat in het bestand `datamodel.md`.

## Gebruikte techniek
Node.js met Express, SQLite als database, gewone HTML, CSS en JavaScript.
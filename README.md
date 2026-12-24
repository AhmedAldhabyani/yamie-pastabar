# Yamie Pastabar

Een website voor een pastarestaurant op de Dam in Amsterdam. Klanten bestellen, de keuken maakt het klaar en een bezorger brengt het op de fiets weg.

Deze repository heeft een branch per stap:
- `stap-1`: het menu en inloggen per rol
- `stap-2`: bestellen en bezorgen (bouwt voort op stap 1)
- `stap-3`: openingstijden (bouwt voort op stap 2)
- `stap-4`: menubeheer en voorraad (bouwt voort op stap 3)
- `stap-5`: het rooster (bouwt voort op stap 4)

De bonusopdrachten van stap 1 tot en met 4 zitten allemaal in de branch `stap-4`, omdat ik ze pas na het afronden van de verplichte onderdelen heb gemaakt. Ze staan hieronder bij elkaar in het kopje "Bonusopdrachten".
De bonus van stap 5 (diensten ruilen) heb ik niet gemaakt.

## Hoe start je de website
Installeer Node.js, voer `npm install` uit en start met `node server.js`.
Open daarna http://localhost:3000 in de browser. Voor het zoeken van adressen, het uitrekenen van de afstand, het ophalen van feestdagen, het weer en het opzoeken van streepjescodes is internet nodig.

## Testaccounts
Eigenaar: eigenaar1 / eigenaar123. Keuken: keuken1 / keuken123. Bezorger: bezorger1 / bezorger123. Een klant maakt zelf een account op de beginpagina.
Voor het rooster (stap 5) zijn er extra testaccounts, zie het kopje "Stap 5: het rooster".

## Wat kan de klant?
- Het menu bekijken, ook zonder in te loggen. Gerechten staan in groepen (Pasta, Drinken), met naam, prijs en plaatje.
- Zelf een account maken, inloggen en uitloggen.
- Gerechten in de winkelmand zetten, het aantal aanpassen en het totaal zien.
- Een postcode en huisnummer invullen. De website zoekt zelf de straat en de plaats erbij, zodat er geen typfouten in het adres komen.
- De bezorgkosten zien. Die hangen af van de afstand op de fiets vanaf het restaurant. Tot 3 km kost bezorgen € 2,50, tot 6 km € 3,50. Verder weg bezorgen we niet en dat staat dan netjes in beeld.
- Bestellen en daarna bij "Mijn bestellingen" de status volgen: ontvangen, in de keuken, klaar, onderweg of bezorgd. De status ververst vanzelf.
- Bovenaan zien of het restaurant open is, bijvoorbeeld "Nu open tot 22:00" of "Gesloten, morgen open om 16:00". Als het dicht is, kan er niet besteld worden.
- Zien als iets op is. Is een gerecht helemaal uitverkocht, dan staat er "Uitverkocht" en kan de klant het niet toevoegen. Is alleen één ingrediënt op en heeft de eigenaar gekozen dat het gerecht dan nog wel kan, dan staat er bijvoorbeeld "Parmezaan uitverkocht" onder het gerecht en kan de klant het nog steeds bestellen. Dit ververst vanzelf, ook als de klant al op de pagina staat. Staat een gerecht dat uitverkocht raakt al in de winkelmand, dan haalt de website het eruit en laat dat weten.
- **Bonus:** een nieuw wachtwoord maken als je het vergeten bent.
- **Bonus:** een oude bestelling met één klik opnieuw bestellen.
- **Bonus:** een gele melding zien als het regent, dat bezorgen dan langer kan duren.

## Wat kan de eigenaar?
- Inloggen en een eigen scherm zien dat alleen voor de eigenaar is. In het scherm zijn twee pagina's: **Menubeheer** en **Voorraad**.
- Gerechten toevoegen, de naam, prijs, plaatje en groep aanpassen, en een gerecht uitzetten. Een gerecht dat uit staat, ziet de klant niet meer.
- Accounts maken voor medewerkers in de keuken en bezorgers.
- Per dag van de week de openingstijden zetten, één datum anders zetten met een reden, en per feestdag kiezen of het restaurant open of dicht is.
- **Bij Menubeheer:** bij elk gerecht kiezen welke ingrediënten erin zitten en hoeveel van elk. Bijvoorbeeld een cheeseburger: 1 broodje, 1 burger, 1 plak kaas en 2 plakjes tomaat. Bij elk ingrediënt kiest de eigenaar wat er gebeurt als het op is: óf het hele gerecht is uitverkocht, óf alleen dat ingrediënt is weg en kan het gerecht nog wel besteld worden. Heeft de eigenaar niets gekozen, dan is het hele gerecht uitverkocht.
- **Bij Voorraad:** een lijst van alle ingrediënten met hoeveel er van is. Komt er een levering, dan telt de eigenaar die erbij op. Een ingrediënt dat in geen enkel gerecht meer zit, kan verwijderd worden.
- Een nieuw ingrediënt toevoegen met de streepjescode. De eigenaar typt het nummer onder de streepjes, of scant ze met de camera (bonus). De website zoekt de naam erbij en vult die zelf in. Daarna vult de eigenaar alleen nog in hoeveel er is.
- **Bonus:** bovenaan de Voorraad-pagina staat een waarschuwing met wat op is en wat bijna op is.

## Wat doet de keuken?
- Ziet nieuwe bestellingen met de gerechten en aantallen.
- Zet een bestelling eerst op "in de keuken" en daarna op "klaar". Daarna verdwijnt hij uit het scherm van de keuken.

## Wat doet de bezorger?
- Ziet de bestellingen die klaar zijn, met adres, afstand en gerechten.
- Zet een bestelling op "onderweg" en daarna op "bezorgd".
- Zodra de bezorger een bestelling op "bezorgd" zet, gaat de voorraad vanzelf omlaag. Dat is de enige plek waar dat gebeurt.

## Hoe gaat een bestelling?
1. De klant kiest gerechten en vult een adres in. Dit kan alleen als het restaurant open is en de gerechten niet uitverkocht zijn.
2. De bestelling krijgt de status "ontvangen" en verschijnt bij de keuken.
3. De keuken maakt hem klaar en zet hem op "klaar". Dan ziet de bezorger hem.
4. De bezorger brengt hem weg en zet hem op "bezorgd". De klant ziet elke stap, en de ingrediënten gaan van de voorraad af.

## Bonusopdrachten

### Wachtwoord vergeten (stap 1)
- Op de beginpagina staat onder het inloggen de link "Wachtwoord vergeten?". De klant vult zijn gebruikersnaam in en krijgt een code van 6 cijfers.
- Een echte website zou die code mailen. Dit project heeft geen e-mail, dus de server schrijft de "mail" in zijn eigen venster (de terminal). Zo kan ik laten zien hoe het werkt. In een echte versie zou alleen dat ene stukje vervangen worden door een e-mail.
- De klant vult de code en een nieuw wachtwoord in. Daarna kan hij meteen inloggen.
- De code is 15 minuten geldig en werkt maar één keer. Na 5 foute pogingen werkt hij niet meer. Een nieuwe code aanvragen vervangt de oude.
- In de database staat de code niet leesbaar, maar versleuteld, net als een wachtwoord.
- De melding is altijd hetzelfde, ook als de gebruikersnaam niet bestaat. Zo kan niemand uitzoeken welke accounts er zijn.
- Dit is alleen voor klanten. Medewerkers krijgen hun account van de eigenaar.

### Opnieuw bestellen (stap 2)
- Bij elke oude bestelling onder "Mijn bestellingen" staat de knop "Opnieuw bestellen".
- De website zet dezelfde gerechten en aantallen in de winkelmand en vult het adres weer in en controleert het.
- De klant moet daarna zelf nog op "Bestellen" klikken. Er wordt dus nooit zomaar iets besteld.
- Staat een gerecht niet meer op het menu of is het uitverkocht, dan wordt het overgeslagen en staat er welk gerecht dat was. De prijs is altijd de prijs van nu, niet van toen.

### Het weer (stap 3)
- Als het regent, sneeuwt of onweert in Amsterdam, ziet de klant een gele melding: "Het regent: bezorgen kan langer duren." Is het droog, dan staat er niets.
- Het weer komt van Open-Meteo. De website onthoudt het antwoord 10 minuten, zodat niet bij elke klant opnieuw gevraagd wordt.
- Werkt het weer even niet, dan staat er gewoon niets en werkt de rest van de website normaal.
- Om dit te kunnen testen kan je `?proef=regen` achter het adres van de klantpagina zetten. Dan doet de website alsof het regent.

### Bijna op en de camera (stap 4)
- Bij Voorraad staat bovenaan een waarschuwing. Een ingrediënt met 10 of minder krijgt het label "Bijna op", en een ingrediënt met 0 het label "Op".
- Bij een nieuw ingrediënt staat een knop om de streepjescode met de camera te scannen. De website vraagt dan eerst toestemming voor de camera. Herkent de browser streepjescodes zelf, dan gebruikt hij dat. Zo niet, dan wordt er een klein hulpprogramma (ZXing) geladen.
- Lukt de camera niet (geen toestemming, geen camera, een ander programma gebruikt hem), dan staat er een duidelijke melding en kan het nummer gewoon ingetypt worden.

## Hoe werkt de voorraad?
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
- **Open Food Facts** (gratis) geeft de naam van een product bij een streepjescode. De website vraagt dit alleen aan als de eigenaar een nieuw ingrediënt toevoegt.
- **Open-Meteo** (gratis, bonus) geeft het weer in Amsterdam.

Voor deze diensten is geen account nodig.

## Wat als er iets misgaat?
- **Postcode bestaat niet of is verkeerd getypt:** de klant ziet een duidelijke melding en kan niet bestellen tot het adres klopt.
- **Een koppeling werkt even niet:** de gebruiker krijgt een vriendelijke melding om het zo nog eens te proberen. De website blijft werken.
- **Een gerecht gaat uit het menu of raakt uitverkocht terwijl het in een winkelmand zit:** bij het bestellen haalt de website het gerecht uit de winkelmand en laat dat weten. De bestelling wordt dan niet geplaatst met een gerecht dat er niet meer is.
- **Te ver weg:** de klant ziet "Wij bezorgen hier niet" met het aantal kilometers.
- **Foute invoer bij openingstijden of voorraad:** een tijd die geen tijd is, een aantal dat geen heel getal is, een ingrediënt dat dubbel in een gerecht staat, of een ingrediënt zonder hoeveelheid wordt geweigerd met een duidelijke melding.
- **Een ingrediënt verwijderen dat nog in een gerecht zit:** dat mag niet. De website zegt in welke gerechten het nog zit.
- **Een foute of verlopen code bij wachtwoord vergeten:** de klant ziet "De code klopt niet of is verlopen." en kan een nieuwe code aanvragen.

## Veiligheid
- Wachtwoorden worden nooit als gewone tekst bewaard, maar versleuteld (gehasht). De codes van "wachtwoord vergeten" ook.
- De server controleert bij elke pagina en actie wie je bent en welke rol je hebt. Een klant die het adres van het eigenaarsscherm of de voorraadpagina intypt, krijgt de melding "Hier mag je niet komen."
- Alleen de eigenaar kan openingstijden, ingrediënten en voorraad aanpassen. Dat wordt ook op de server gecontroleerd.
- Prijzen, totaal, bezorgkosten en de voorraadcontrole worden altijd op de server gedaan, nooit alleen in de browser. Bij "opnieuw bestellen" geldt dat ook: de server rekent alles opnieuw uit.
- Na het verversen van de pagina blijft iemand ingelogd, omdat de server dit onthoudt in een sessie.
- Bij een mislukte login zie je een duidelijke foutmelding, zonder te verraden of de gebruikersnaam of het wachtwoord fout was.

## Stap 5: het rooster

Deze stap staat op de branch `stap-5` en bouwt voort op `stap-4`.

### Testaccounts voor het rooster
Alle accounts hieronder hebben wachtwoord `test1234`. Dit zijn alleen testgegevens, geen echte wachtwoorden.
- Koeriers: sami, noor, yusuf, lina
- Keuken: mo, eva
- De bestaande accounts keuken1 en bezorger1 hebben ook opgegeven wanneer ze kunnen. Zij zijn "nieuw", want ze hebben nog geen bezorgde bestellingen.

Om het rooster te kunnen testen, vult het bestand `seed-rooster.js` de database met nepgegevens: 488 bestellingen van de laatste 4 weken (plaats "TESTDATA"), snelheden van de medewerkers, wat ze volgende week kunnen en een paar vaste vrije dagen. Starten met `node seed-rooster.js`, en weghalen met `node seed-rooster.js weg`.

### Wat kan de medewerker? (keuken en bezorger)
- Op een eigen pagina ("Mijn beschikbaarheid en diensten", via een link op het scherm van de keuken of de bezorger) per dag van volgende week invullen van hoe laat tot hoe laat hij of zij kan. Een dag leeg laten betekent: kan niet.
- Een dag wissen of aanpassen kan zolang het over volgende week gaat.
- Vaste vrije dagen doorgeven, bijvoorbeeld elke dinsdag school of elke zondag sport. Een reden invullen is verplicht. Zo'n dag kan dan niet meer ingevuld worden, en eerder ingevulde tijden op die weekdag verdwijnen.
- Onderaan zien welke diensten hij of zij heeft gekregen in het rooster.

"Volgende week" is altijd van maandag tot en met zondag van de eerstvolgende week.

### Wat kan de eigenaar?
- Op de pagina **Rooster** (nieuw in het menu naast Menubeheer en Voorraad) per week één overzicht zien. Per dag staat er: de openingstijden, hoeveel bestellingen er ongeveer verwacht worden, hoeveel koeriers en hoeveel mensen in de keuken nodig zijn, en wie er ingeroosterd is.
- Per dag en per rol uitklappen wie er kan en wie niet, met de reden (bijvoorbeeld "vaste vrije dag: school" of "heeft niets doorgegeven").
- Met één knop het rooster laten maken voor de gekozen week.
- Daarna zelf aanpassen: iemand weghalen of iemand erbij zetten. Zet de eigenaar iemand erbij die eigenlijk niet kan, dan komt er een waarschuwing, maar de eigenaar beslist.
- Zien hoe snel elke medewerker is (de cijfers waarop gekozen wordt).
- Een gele melding zien als er te weinig mensen zijn die kunnen, met de dag en hoeveel er missen.

### Hoe rekent de website uit hoeveel mensen er nodig zijn?
Dit is een eigen regel:
1. De website kijkt naar de bestellingen van de laatste 4 weken (vandaag niet meegeteld) en telt hoeveel er op elke dag van de week waren. Dat getal gedeeld door 4 is het verwachte aantal bestellingen op die weekdag.
2. We nemen aan dat één koerier 3 bestellingen per uur aankan en één persoon in de keuken 6 bestellingen per uur.
3. Een medewerker werkt de hele openingstijd van die dag. Het aantal bestellingen dat hij of zij dan aankan is dus 3 (of 6) keer het aantal openingsuren.
4. Het aantal mensen is het verwachte aantal bestellingen gedeeld door wat één persoon aankan, naar boven afgerond. Er is altijd minimaal 1 persoon van elke rol als het restaurant open is. Is het die dag dicht, dan is niemand nodig.

Voorbeeld: op een zaterdag open van 16:00 tot 22:00 (6 uur) worden 40 bestellingen verwacht. Eén koerier kan 3 × 6 = 18 bestellingen aan, dus er zijn 3 koeriers nodig (40 gedeeld door 18 is 2,2, afgerond 3). Eén keukenmedewerker kan 36 aan, dus er zijn 2 mensen nodig in de keuken.

Waarom deze regel? Hij is simpel uit te leggen, hij gebruikt de echte drukte van het restaurant, en hij rondt naar boven af, zodat het liever te druk dan te leeg is. De getallen 3 en 6 staan bovenaan in het bestand `rooster.js` en zijn j of zij gemiddeld per kilometer nodig heeft. De website kijkt per daar makkelijk aan te passen.

### Hoe kiest het rooster de beste mensen?
**Snelheid van een koerier:** hoeveel minuten hibezorgde bestelling hoe lang het duurde tussen "onderweg" en "bezorgd", en deelt dat door de afstand van die bestelling. Zo telt een lange rit niet als "langzaam". Lager is sneller.

**Snelheid van de keuken:** hoeveel minuten gemiddeld per gerecht, van "in de keuken" tot "klaar". Een bestelling met 4 gerechten mag langer duren dan één met 1 gerecht. Lager is sneller.

Hiervoor bewaart de website vanaf deze stap bij elke bestelling wie hem in de keuken maakte, wie hem bezorgde, en op welk moment elke status begon.

**Hoe kiest het rooster?** Per dag en per rol:
1. Wie kan er? Iemand moet minstens de helft van de openingstijd kunnen en mag die dag geen vaste vrije dag hebben.
2. Van de mensen die kunnen, gaan de snelste voor.
3. Zijn twee mensen even snel, dan krijgt degene met de minste diensten die week voorrang.
4. Iemand krijgt nooit meer dan 4 diensten per week.

### Vragen uit de opdracht
- **Wat als er een nieuwe medewerker is zonder cijfers?** Iemand heeft minstens 3 afgeronde bestellingen nodig voor een eigen cijfer. Tot die tijd krijgt hij of zij het gemiddelde van de anderen. Zo heeft een nieuwkomer geen voor- of nadeel, en kan hij of zij gewoon ingeroosterd worden. Zodra er genoeg bestellingen zijn, telt het echte cijfer.
- **Krijgt de beste alle diensten?** Nee. Door het maximum van 4 diensten per week en de voorrang voor wie de minste diensten heeft, worden de diensten verdeeld. Ook de snelle koerier moet vrije dagen hebben.
- **Wie beslist: het rooster of de eigenaar?** Het rooster maakt een voorstel, de eigenaar beslist. De eigenaar kan iedereen weghalen en iemand erbij zetten. Let op: "Rooster maken" nog eens indrukken voor dezelfde week maakt het rooster opnieuw en zet handmatige aanpassingen weer terug. De website vraagt daarvoor eerst om bevestiging.
- **Wat als er te weinig mensen kunnen?** Dan roostert de website zoveel mogelijk in en toont een gele melding met de dag, de rol en hoeveel er missen. De eigenaar kan dan zelf iemand erbij zetten.
- **Wat als iemand zijn beschikbaarheid niet doorgeeft?** Dan telt dat als "kan niet". Dit staat in het overzicht van de eigenaar als "heeft niets doorgegeven".

### Beperkingen
- Een bestelling kan nog niet geannuleerd worden.
- Diensten ruilen tussen collega's (de bonus) is niet gebouwd.
- Een dienst loopt nooit over middernacht heen: tijden gaan tot uiterlijk 23:59.
- Het cijfer van een medewerker gaat uit van bestellingen van de laatste weken. Bij heel weinig bestellingen is het cijfer minder betrouwbaar.

## Datamodel
We bewaren de gegevens in een SQLite-database:
- **Gebruikers:** naam, gebruikersnaam, versleuteld wachtwoord en rol (klant, eigenaar, keuken of bezorger).
- **Groepen:** de naam, bijvoorbeeld Pasta of Drinken.
- **Gerechten:** naam, prijs, plaatje, of het gerecht aan staat, en bij welke groep het hoort.
- **Bestellingen:** van welke klant, het adres, de afstand, de bezorgkosten, het totaal, de status en het moment van bestellen.
- **Bestelregels:** welke gerechten in een bestelling zitten en hoeveel. De naam en prijs worden op het moment van bestellen bewaard.
- **Openingstijden:** voor elke dag van de week hoe laat het restaurant open en dicht gaat.
- **Afwijkende dagen:** een datum met daarbij of het restaurant dicht is of andere tijden heeft, en de reden.
- **Ingrediënten:** de naam, de streepjescode (als die er is) en hoeveel er in voorraad is.
- **Ingrediënten per gerecht:** welk ingrediënt in welk gerecht zit, hoeveel er per portie nodig is en wat er gebeurt als het op is (hele gerecht uitverkocht, of alleen dit ingrediënt weg).
- **Wachtwoordcodes (bonus):** de versleutelde code van een klant die zijn wachtwoord vergeten is, tot wanneer die geldig is, hoeveel pogingen er zijn geweest en of hij al gebruikt is.
- **Beschikbaarheid (stap 5):** per medewerker per datum van hoe laat tot hoe laat hij of zij kan werken.
- **Vaste vrije dagen (stap 5):** een weekdag waarop een medewerker nooit kan, met een verplichte reden.
- **Diensten (stap 5):** het rooster: wie op welke datum in welke rol en van hoe laat tot hoe laat werkt.
- **Bestellingen krijgen in stap 5 extra gegevens:** wie de bestelling in de keuken maakte, wie hem bezorgde en op welk moment elke status begon.

Eén gerecht heeft meerdere ingrediënten, en één ingrediënt kan in meerdere gerechten zitten. Het schema staat in het bestand `datamodel.md`.

## Gebruikte techniek
Node.js met Express, SQLite als database, gewone HTML, CSS en JavaScript.
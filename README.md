# Yamie Pastabar

Een website voor een pastarestaurant op de Dam in Amsterdam. Klanten bestellen, de keuken maakt het klaar en een bezorger brengt het op de fiets weg.

Deze repository heeft een branch per stap:
- `stap-1`: het menu en inloggen per rol
- `stap-2`: bestellen en bezorgen (deze branch bouwt voort op stap 1)

## Hoe start je de website
Installeer Node.js, voer `npm install` uit en start met `node server.js`.
Open daarna http://localhost:3000 in de browser. Voor het zoeken van adressen en het uitrekenen van de afstand is internet nodig.

## Testaccounts
Eigenaar: eigenaar1 / eigenaar123. Keuken: keuken1 / keuken123. Bezorger: bezorger1 / bezorger123. Een klant maakt zelf een account op de beginpagina.

## Wat kan de klant?
- Het menu bekijken, ook zonder in te loggen. Gerechten staan in groepen (Pasta, Drinken), met naam, prijs en plaatje.
- Zelf een account maken, inloggen en uitloggen.
- **Nieuw in stap 2:** gerechten in de winkelmand zetten, het aantal aanpassen en het totaal zien.
- **Nieuw in stap 2:** een postcode en huisnummer invullen. De website zoekt zelf de straat en de plaats erbij, zodat er geen typfouten in het adres komen.
- **Nieuw in stap 2:** de bezorgkosten zien. Die hangen af van de afstand op de fiets vanaf het restaurant. Tot 3 km kost bezorgen € 2,50, tot 6 km € 3,50. Verder weg bezorgen we niet en dat staat dan netjes in beeld.
- **Nieuw in stap 2:** bestellen en daarna bij "Mijn bestellingen" de status volgen: ontvangen, in de keuken, klaar, onderweg of bezorgd. De status ververst vanzelf. Ook oude bestellingen blijven daar staan.

## Wat kan de eigenaar?
- Inloggen en een eigen scherm zien dat alleen voor de eigenaar is.
- Gerechten toevoegen, de naam, prijs, plaatje en groep aanpassen, en een gerecht uitzetten. Een gerecht dat uit staat, ziet de klant niet meer.
- Accounts maken voor medewerkers in de keuken en bezorgers.

## Wat doet de keuken? (nieuw in stap 2)
- Ziet nieuwe bestellingen met de gerechten en aantallen.
- Zet een bestelling eerst op "in de keuken" en daarna op "klaar". Daarna verdwijnt hij uit het scherm van de keuken.

## Wat doet de bezorger? (nieuw in stap 2)
- Ziet de bestellingen die klaar zijn, met adres, afstand en gerechten.
- Zet een bestelling op "onderweg" en daarna op "bezorgd".

## Hoe gaat een bestelling?
1. De klant kiest gerechten en vult een adres in.
2. De bestelling krijgt de status "ontvangen" en verschijnt bij de keuken.
3. De keuken maakt hem klaar en zet hem op "klaar". Dan ziet de bezorger hem.
4. De bezorger brengt hem weg en zet hem op "bezorgd". De klant ziet elke stap.

## Koppelingen met andere diensten (nieuw in stap 2)
- **PDOK Locatieserver** (gratis, van de overheid) zoekt het adres bij een postcode en huisnummer.
- **OSRM** (gratis, op basis van OpenStreetMap) rekent de afstand op de fiets uit tussen het restaurant en de klant.

Er is voor beide diensten geen account nodig.

## Wat als er iets misgaat?
- **Postcode bestaat niet of is verkeerd getypt:** de klant ziet een duidelijke melding en kan niet bestellen tot het adres klopt. Er is geen foutpagina of wit scherm.
- **Een koppeling werkt even niet:** de klant krijgt een vriendelijke melding om het zo nog eens te proberen. De website blijft werken.
- **Een gerecht gaat uit het menu terwijl het in een winkelmand zit:** bij het bestellen haalt de website het gerecht uit de winkelmand en laat dat weten. De bestelling wordt dan niet geplaatst met een gerecht dat er niet meer is.
- **Te ver weg:** de klant ziet "Wij bezorgen hier niet" met het aantal kilometers.

## Veiligheid
- Wachtwoorden worden nooit als gewone tekst bewaard, maar versleuteld (gehasht).
- De server controleert bij elke pagina en actie wie je bent en welke rol je hebt. Een klant die het adres van het eigenaarsscherm intypt, krijgt de melding "Hier mag je niet komen." Hetzelfde geldt voor de schermen van keuken en bezorger.
- Prijzen, totaal en bezorgkosten worden altijd op de server uitgerekend, nooit alleen in de browser. Een klant kan dus niet sjoemelen met prijzen.
- Na het verversen van de pagina blijft iemand ingelogd, omdat de server dit onthoudt in een sessie.
- Bij een mislukte login zie je een duidelijke foutmelding, zonder te verraden of de gebruikersnaam of het wachtwoord fout was.

## Datamodel
We bewaren de gegevens in een SQLite-database:
- **Gebruikers:** naam, gebruikersnaam, versleuteld wachtwoord en rol (klant, eigenaar, keuken of bezorger).
- **Groepen:** de naam, bijvoorbeeld Pasta of Drinken.
- **Gerechten:** naam, prijs, plaatje, of het gerecht aan staat, en bij welke groep het hoort.
- **Bestellingen (stap 2):** van welke klant, het adres, de afstand, de bezorgkosten, het totaal, de status en het moment van bestellen.
- **Bestelregels (stap 2):** welke gerechten in een bestelling zitten en hoeveel. De naam en prijs worden op het moment van bestellen bewaard, zodat een oude bestelling niet verandert als de eigenaar later een prijs aanpast.

Eén groep heeft meerdere gerechten. Eén klant kan meerdere bestellingen hebben. Eén bestelling heeft meerdere bestelregels. Het schema staat in het bestand `datamodel.md`.

## Gebruikte techniek
Node.js met Express, SQLite als database, gewone HTML, CSS en JavaScript.
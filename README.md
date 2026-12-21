# Yamie Pastabar

Een website voor een pastarestaurant. Dit is stap 1: het menu en inloggen per rol.

## Hoe start je de website
Installeer Node.js, voer `npm install` uit en start met `node server.js`.
Open daarna http://localhost:3000 in de browser.

## Wat kan de klant?
- Het menu bekijken, ook zonder in te loggen. Gerechten staan in groepen (Pasta, Drinken), met naam, prijs en plaatje.
- Zelf een account maken en inloggen en uitloggen.
- Na het inloggen ziet de klant een eigen scherm met een begroeting ("Hoi Sara") en het menu. Bestellen komt in stap 2.

## Wat kan de eigenaar?
- Inloggen en een eigen scherm zien dat alleen voor de eigenaar is.
- Gerechten toevoegen, de naam, prijs, plaatje en groep aanpassen, en een gerecht uitzetten. Een gerecht dat uit staat, ziet de klant niet meer.
- Accounts maken voor medewerkers in de keuken en bezorgers.

## Wat kunnen keuken en bezorger?
- Inloggen met het account dat de eigenaar voor ze heeft gemaakt.
- Ze zien hun eigen scherm. Dat is nog leeg, want het vullen volgt in stap 2.

## Veiligheid
- Wachtwoorden worden nooit als gewone tekst bewaard, maar versleuteld (gehasht).
- De server controleert bij elke pagina en actie wie je bent en welke rol je hebt. Een klant die het adres van het eigenaarscherm intypt, krijgt de melding "Hier mag je niet komen."
- Na het verversen van de pagina blijft iemand ingelogd, omdat de server dit onthoudt in een sessie.
- Bij een mislukte login zie je een duidelijke foutmelding, zonder te verraden of de gebruikersnaam of het wachtwoord fout was.

## Datamodel
We bewaren drie soorten gegevens in een SQLite-database:
- **Gebruikers**: naam, gebruikersnaam, versleuteld wachtwoord en rol (klant, eigenaar, keuken of bezorger).
- **Groepen**: de naam, bijvoorbeeld Pasta of Drinken.
- **Gerechten**: naam, prijs, plaatje, of het gerecht aan staat, en bij welke groep het hoort.

Eén groep heeft meerdere gerechten. Elk gerecht hoort bij precies één groep.

## Gebruikte techniek
Node.js met Express, SQLite als database, gewone HTML, CSS en JavaScript.

## Testaccounts
Eigenaar: eigenaar1 / eigenaar123. Keuken: keuken1 / keuken123. Bezorger: bezorger1 / bezorger123.
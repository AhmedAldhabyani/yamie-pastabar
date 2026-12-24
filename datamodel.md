# Datamodel Yamie Pastabar

```mermaid
erDiagram
    CATEGORIES ||--o{ DISHES : bevat
    USERS ||--o{ ORDERS : plaatst
    USERS ||--o{ PASSWORD_RESETS : vraagt
    ORDERS ||--|{ ORDER_ITEMS : bevat
    DISHES ||--o{ ORDER_ITEMS : "wordt besteld in"
    DISHES ||--o{ DISH_INGREDIENTS : bevat
    INGREDIENTS ||--o{ DISH_INGREDIENTS : "zit in"

    USERS {
        int id
        text name
        text username
        text password_hash
        text role
    }
    CATEGORIES {
        int id
        text name
    }
    DISHES {
        int id
        text name
        real price
        text image_url
        int category_id
        int active
    }
    ORDERS {
        int id
        int user_id
        text postcode
        text huisnummer
        text straat
        text plaats
        real distance_km
        real delivery_cost
        real total
        text status
        text created_at
    }
    ORDER_ITEMS {
        int id
        int order_id
        int dish_id
        text name
        real price
        int quantity
    }
    OPENING_HOURS {
        int weekday
        int closed
        text open_time
        text close_time
    }
    DAY_OVERRIDES {
        text date
        text kind
        int closed
        text open_time
        text close_time
        text reason
    }
    INGREDIENTS {
        int id
        text name
        text barcode
        int stock
    }
    DISH_INGREDIENTS {
        int dish_id
        int ingredient_id
        int quantity
        text when_out
    }
    PASSWORD_RESETS {
        int id
        int user_id
        text code_hash
        text expires_at
        int tries
        int used
    }
```

- **USERS**: iedereen die kan inloggen. De rol is klant, eigenaar, keuken of bezorger.
- **CATEGORIES**: de groepen op het menu, zoals Pasta en Drinken.
- **DISHES**: de gerechten. Elk gerecht hoort bij één groep (`category_id`). Met `active` zet de eigenaar een gerecht aan of uit.
- **ORDERS**: een bestelling van een klant (`user_id`), met het adres, de afstand, de bezorgkosten, het totaal en de status (ontvangen, in_keuken, klaar, onderweg of bezorgd).
- **ORDER_ITEMS**: de regels van een bestelling. De naam en prijs worden bewaard zoals ze waren op het moment van bestellen. Het `dish_id` wordt ook gebruikt voor "opnieuw bestellen" (bonus stap 2).
- **OPENING_HOURS** (stap 3): de gewone tijden, één rij per dag van de week (`weekday`: 1 is maandag, 7 is zondag). Is `close_time` vroeger dan `open_time`, dan sluit het restaurant na middernacht.
- **DAY_OVERRIDES** (stap 3): een afwijkende datum. `kind` is `aangepast` (de eigenaar zette die dag zelf anders, met een reden) of `feestdag` (keuze voor een feestdag).
- **INGREDIENTS** (stap 4): een ingrediënt met de voorraad (`stock`, nooit onder 0) en optioneel de streepjescode (`barcode`, uniek). "Bijna op" (10 of minder) wordt uitgerekend en niet bewaard.
- **DISH_INGREDIENTS** (stap 4): de koppeling tussen gerecht en ingrediënt. `quantity` is hoeveel er voor één portie nodig is. `when_out` zegt wat er gebeurt als het ingrediënt op is: `dish` (het hele gerecht is uitverkocht, de standaard) of `ingredient` (alleen dit ingrediënt is weg, het gerecht kan nog besteld worden). Een gerecht heeft meerdere ingrediënten, en een ingrediënt kan in meerdere gerechten zitten.
- **PASSWORD_RESETS** (bonus stap 1): een aanvraag van een klant om een nieuw wachtwoord. `code_hash` is de versleutelde code van 6 cijfers (de code zelf wordt niet bewaard), `expires_at` is het moment waarop de code verloopt (15 minuten), `tries` telt de foute pogingen (na 5 werkt de code niet meer) en `used` zegt of de code al gebruikt is.
- Eén groep heeft meerdere gerechten. Eén klant heeft meerdere bestellingen. Eén bestelling heeft meerdere bestelregels.
- De voorraad gaat omlaag zodra een bestelling op `bezorgd` gaat, op basis van de bestelregels en de ingrediënten van het gerecht.
- Het weer (bonus stap 3) wordt niet bewaard. Het wordt opgehaald bij Open-Meteo en 10 minuten onthouden in het geheugen van de server.

## Stap 5: rooster

```mermaid
erDiagram
    USERS ||--o{ AVAILABILITY : "geeft door"
    USERS ||--o{ FIXED_DAYS_OFF : "heeft"
    USERS ||--o{ SHIFTS : "werkt"
    USERS ||--o{ ORDERS : "maakt klaar of bezorgt"

    AVAILABILITY {
        int id
        int user_id
        text date
        text start_time
        text end_time
    }
    FIXED_DAYS_OFF {
        int user_id
        int weekday
        text reason
    }
    SHIFTS {
        int id
        text date
        int user_id
        text role
        text start_time
        text end_time
    }
    ORDERS {
        int kitchen_by
        int courier_by
        text in_keuken_at
        text klaar_at
        text onderweg_at
        text bezorgd_at
    }
```

- **AVAILABILITY**: wanneer een medewerker op een bepaalde datum van volgende week kan werken, van `start_time` tot `end_time`. Eén rij per persoon per dag (`user_id` en `date` samen zijn uniek). Geen rij betekent: kan niet.
- **FIXED_DAYS_OFF**: een weekdag (1 is maandag, 7 is zondag) waarop iemand nooit kan, met een verplichte `reason`. Eén rij per persoon per weekdag.
- **SHIFTS**: het rooster. Een dienst voor één persoon op één datum, met de rol waarmee hij of zij werkt (keuken of bezorger) en de tijden. Eén persoon heeft maximaal één dienst per dag.
- **ORDERS** heeft bij stap 5 nieuwe kolommen: wie de bestelling in de keuken maakte (`kitchen_by`), wie hem bezorgde (`courier_by`) en het moment waarop elke status begon (`in_keuken_at`, `klaar_at`, `onderweg_at`, `bezorgd_at`). Daaruit rekent het rooster de snelheid van elke medewerker uit.
- Eén medewerker heeft meerdere beschikbaarheden, vaste vrije dagen en diensten.
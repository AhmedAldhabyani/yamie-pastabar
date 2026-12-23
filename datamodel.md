# Datamodel Yamie Pastabar

```mermaid
erDiagram
    CATEGORIES ||--o{ DISHES : bevat
    USERS ||--o{ ORDERS : plaatst
    ORDERS ||--|{ ORDER_ITEMS : bevat
    DISHES ||--o{ ORDER_ITEMS : "wordt besteld in"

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
```

- **USERS**: iedereen die kan inloggen. De rol is klant, eigenaar, keuken of bezorger.
- **CATEGORIES**: de groepen op het menu, zoals Pasta en Drinken.
- **DISHES**: de gerechten. Elk gerecht hoort bij één groep (`category_id`). Met `active` zet de eigenaar een gerecht aan of uit.
- **ORDERS**: een bestelling van een klant (`user_id`), met het adres, de afstand, de bezorgkosten, het totaal en de status (ontvangen, in_keuken, klaar, onderweg of bezorgd).
- **ORDER_ITEMS**: de regels van een bestelling. De naam en prijs worden bewaard zoals ze waren op het moment van bestellen.
- **OPENING_HOURS** (stap 3): de gewone tijden, één rij per dag van de week (`weekday`: 1 is maandag, 7 is zondag). Is `close_time` vroeger dan `open_time`, dan sluit het restaurant na middernacht.
- **DAY_OVERRIDES** (stap 3): een afwijkende datum. `kind` is `aangepast` (de eigenaar zette die dag zelf anders, altijd met een `reason`) of `feestdag` (keuze voor een feestdag, met de naam van de feestdag als `reason`). Is `closed` aan, dan is het die dag dicht. Zijn er geen tijden ingevuld bij een feestdag waarvoor open is gekozen, dan gelden de gewone tijden.
- Eén groep heeft meerdere gerechten. Eén klant heeft meerdere bestellingen. Eén bestelling heeft meerdere bestelregels.
- OPENING_HOURS en DAY_OVERRIDES hebben geen koppeling met andere tabellen. Ze worden bij elke bestelling gecontroleerd.
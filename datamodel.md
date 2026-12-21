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
```

- **USERS**: iedereen die kan inloggen. De rol is klant, eigenaar, keuken of bezorger.
- **CATEGORIES**: de groepen op het menu, zoals Pasta en Drinken.
- **DISHES**: de gerechten. Elk gerecht hoort bij één groep (`category_id`). Met `active` zet de eigenaar een gerecht aan of uit.
- **ORDERS**: een bestelling van een klant (`user_id`), met het adres, de afstand, de bezorgkosten, het totaal en de status (ontvangen, in_keuken, klaar, onderweg of bezorgd).
- **ORDER_ITEMS**: de regels van een bestelling. De naam en prijs worden bewaard zoals ze waren op het moment van bestellen.
- Eén groep heeft meerdere gerechten. Eén klant heeft meerdere bestellingen. Eén bestelling heeft meerdere bestelregels.
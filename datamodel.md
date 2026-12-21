# Datamodel Yamie Pastabar

```mermaid
erDiagram
    CATEGORIES ||--o{ DISHES : bevat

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
```

- **USERS**: iedereen die kan inloggen. De rol is klant, eigenaar, keuken of bezorger.
- **CATEGORIES**: de groepen op het menu, zoals Pasta en Drinken.
- **DISHES**: de gerechten. Elk gerecht hoort bij één groep (`category_id`). Met `active` zet de eigenaar een gerecht aan of uit.
- Eén groep heeft meerdere gerechten.
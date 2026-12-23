# TOP500 Explorer

A web application for exploring the TOP500 supercomputer lists from June 2018 to November 2026.

## E-R model

```mermaid
erDiagram
    continents ||--o{ countries : contains
    regions ||--o{ countries : groups
    countries ||--o{ sites : hosts
    lists ||--o{ list_sites : includes
    sites ||--o{ list_sites : "appears as"
    segments ||--o{ list_sites : classifies
    list_sites ||--o{ entries : runs
    lists ||--o{ entries : ranks
    systems ||--o{ entries : "is ranked in"
    computers ||--o{ entries : describes
    manufacturers ||--o{ entries : builds

    continents {
        INTEGER id PK
        TEXT name UK
    }
    regions {
        INTEGER id PK
        TEXT name UK
    }
    countries {
        INTEGER id PK
        TEXT name UK
        INTEGER region_id FK
        INTEGER continent_id FK
    }
    segments {
        INTEGER id PK
        TEXT name UK
    }
    manufacturers {
        INTEGER id PK
        TEXT name UK
    }
    computers {
        INTEGER id PK
        TEXT name UK
    }
    lists {
        INTEGER id PK
        INTEGER year "unique with month"
        INTEGER month "unique with year"
    }
    sites {
        INTEGER id PK
        INTEGER country_id FK
    }
    systems {
        INTEGER id PK
    }
    list_sites {
        INTEGER list_id PK, FK
        INTEGER site_id PK, FK
        TEXT name
        INTEGER segment_id FK
    }
    entries {
        INTEGER list_id PK, FK
        INTEGER rank PK
        INTEGER system_id FK "unique with list_id"
        INTEGER site_id FK
        INTEGER computer_id FK
        INTEGER manufacturer_id FK
        REAL rmax_gflops
        REAL rpeak_gflops
        INTEGER total_cores
        INTEGER year_appear
    }
```

There are no many-to-many relationships. `list_sites` and `entries` turn them into one-to-many relationships.

## Normalization

**First normal form.** Every column holds one value, there are no repeating groups, and every table has a primary key.

**Second normal form.** Only `list_sites` and `entries` have a primary key made of two columns. Their other columns need both parts of the key. For example, the year and month depend only on the list, so they are stored in `lists`.

**Third normal form.** No column depends on another column that is not a key.

- Region and continent depend on the country, so they are linked from `countries`. They do not decide each other: Europe and North America share a region, and Asia has several regions.
- The country depends on the site, so it is linked from `sites`.
- The name and segment of a site can change between lists, but they are fixed for one site in one list. They are stored in `list_sites` and not in `entries`.
- The computer description, manufacturer, speed and core count of a system can change between lists, so they are stored in `entries`.
- The same computer description can come from different manufacturers, so neither one decides the other.

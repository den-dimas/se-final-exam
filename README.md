# TOP500 Explorer

A web application for exploring the TOP500 supercomputer lists from June 2018 to November 2026.

## Run

You need Docker with Compose. The database is built while the image builds.

```sh
docker-compose up
```

Then open http://localhost:3000. To use another port, set `APP_PORT`, for example `APP_PORT=8080 docker-compose up`.

To run without Docker you need Node.js 24 and `sqlite3`.

```sh
cd app
npm ci
npm test
npm start
```

## Pages

| Page | What it shows |
| --- | --- |
| `/` | Totals and links |
| `/regions` | Average peak speed by region and list |
| `/continents` | Number of systems on each continent in one list |
| `/countries` | Countries of one continent |
| `/segments` | Total cores by segment for one country and list |
| `/search` | Systems of one list between two ranks |
| `/systems/:id` | One system across all lists |
| `/compare` | New, dropped and moved systems between two lists |
| `/trends` | System count and total speed of one country over time |

## How it works

The browser talks to an Express server, and the server reads a SQLite database. Routes check the input, files in `app/src/queries` hold the SQL, and templates only show the results. HTMX swaps the results in place. Every page also works without JavaScript.

## Safety

- The database is opened for reading only.
- All values are passed to SQL as parameters.
- Text is escaped before it is shown.
- A strict content security policy only allows files from this site.
- The container runs as a normal user with a read-only file system.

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

## Data loading

`db/build.sh` runs the SQL files below in order. The build stops if any check fails.

### Data cleaning

- The four oldest lists store the segment as a number. 1 is Academic, 3 is Government, 4 is Industry, 5 is Others, 6 is Research and 7 is Vendor. Systems that appear in both forms confirm this.
- `Korea, South` becomes `South Korea`, and `Czech Republic` becomes `Czechia`.
- Spaces at the start and end of text are removed.
- The column headers say TFlop/s, but the values are GFlop/s. They are stored as GFlop/s and shown as PFlop/s.

### Kept as given

- List numbers 60 to 43 run opposite to time. Lists are sorted by date and shown as "June 2018 (list 60)".
- `Eastern and South-Eastern Asia` without the UN label covers only Taiwan. It stays a separate region, so the averages match the source.
- Two entries have a measured speed (Rmax) above the peak speed (Rpeak): list 57 rank 244 and list 56 rank 291.
- One entry has a first year that is later than the year of its list.

## SQL

### db/01_schema.sql

```sql
-- Turn on foreign key checks for this connection.
PRAGMA foreign_keys = ON;

-- Continents, for example Asia or Europe.
CREATE TABLE continents (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name <> '')
) STRICT;

-- World regions. A region can span continents, so it does not point to one.
CREATE TABLE regions (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name <> '')
) STRICT;

-- Countries. Each country belongs to one region and one continent.
CREATE TABLE countries (
  id           INTEGER PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE CHECK (name <> ''),
  region_id    INTEGER NOT NULL REFERENCES regions (id),
  continent_id INTEGER NOT NULL REFERENCES continents (id)
) STRICT;

-- Segments, for example Academic or Industry.
CREATE TABLE segments (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name <> '')
) STRICT;

-- Manufacturer names as printed in the lists.
CREATE TABLE manufacturers (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name <> '')
) STRICT;

-- Computer model descriptions as printed in the lists.
CREATE TABLE computers (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name <> '')
) STRICT;

-- Published lists. The id is the list number from the source data.
CREATE TABLE lists (
  id    INTEGER PRIMARY KEY,
  year  INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  UNIQUE (year, month)
) STRICT;

-- Sites that host supercomputers. The id is SiteID from the source data.
CREATE TABLE sites (
  id         INTEGER PRIMARY KEY,
  country_id INTEGER NOT NULL REFERENCES countries (id)
) STRICT;

-- Supercomputers. The id is SystemID from the source data.
CREATE TABLE systems (
  id INTEGER PRIMARY KEY
) STRICT;

-- Name and segment of a site in one list, because both can change over time.
CREATE TABLE list_sites (
  list_id    INTEGER NOT NULL REFERENCES lists (id),
  site_id    INTEGER NOT NULL REFERENCES sites (id),
  name       TEXT    NOT NULL CHECK (name <> ''),
  segment_id INTEGER NOT NULL REFERENCES segments (id),
  PRIMARY KEY (list_id, site_id)
) STRICT, WITHOUT ROWID;

-- One ranked supercomputer in one list, with its measurements at that time.
CREATE TABLE entries (
  list_id         INTEGER NOT NULL REFERENCES lists (id),
  rank            INTEGER NOT NULL CHECK (rank BETWEEN 1 AND 500),
  system_id       INTEGER NOT NULL REFERENCES systems (id),
  site_id         INTEGER NOT NULL,
  computer_id     INTEGER NOT NULL REFERENCES computers (id),
  manufacturer_id INTEGER NOT NULL REFERENCES manufacturers (id),
  rmax_gflops     REAL    NOT NULL CHECK (rmax_gflops > 0),
  rpeak_gflops    REAL    NOT NULL CHECK (rpeak_gflops > 0),
  total_cores     INTEGER NOT NULL CHECK (total_cores > 0),
  year_appear     INTEGER NOT NULL,
  PRIMARY KEY (list_id, rank),
  UNIQUE (list_id, system_id),
  FOREIGN KEY (list_id, site_id) REFERENCES list_sites (list_id, site_id)
) STRICT, WITHOUT ROWID;

-- Speed up finding the countries of a continent.
CREATE INDEX idx_countries_continent ON countries (continent_id);

-- Speed up finding the sites of a country.
CREATE INDEX idx_sites_country ON sites (country_id);

-- Speed up joining entries to their site within a list.
CREATE INDEX idx_entries_list_site ON entries (list_id, site_id);

-- Speed up showing the history of one system.
CREATE INDEX idx_entries_system ON entries (system_id);
```

### db/02_extract.sql

```sql
-- Staging table that holds the source file exactly as text.
CREATE TEMP TABLE raw (
  list_id         TEXT,
  year            TEXT,
  month           TEXT,
  rank            TEXT,
  system_id       TEXT,
  manufacturer    TEXT,
  computer        TEXT,
  rmax            TEXT,
  rpeak           TEXT,
  country         TEXT,
  year_appear     TEXT,
  total_cores     TEXT,
  segment         TEXT,
  site_id         TEXT,
  site            TEXT,
  region          TEXT,
  continent       TEXT
);

-- Read the tab separated file. ASCII mode keeps quote marks inside site names.
.mode ascii
.separator "\t" "\n"
.import --skip 1 --schema temp data/data.tsv raw
```

### db/03_transform_load.sql

```sql
-- Load everything in one transaction.
BEGIN;

-- Clean the text: trim spaces, unify country names, replace old segment codes.
CREATE TEMP TABLE clean AS
SELECT
  CAST(list_id AS INTEGER)     AS list_id,
  CAST(year AS INTEGER)        AS year,
  CAST(month AS INTEGER)       AS month,
  CAST(rank AS INTEGER)        AS rank,
  CAST(system_id AS INTEGER)   AS system_id,
  TRIM(manufacturer)           AS manufacturer,
  TRIM(computer)               AS computer,
  CAST(rmax AS REAL)           AS rmax_gflops,
  CAST(rpeak AS REAL)          AS rpeak_gflops,
  CASE TRIM(country)
    WHEN 'Korea, South' THEN 'South Korea'
    WHEN 'Czech Republic' THEN 'Czechia'
    ELSE TRIM(country)
  END                          AS country,
  CAST(year_appear AS INTEGER) AS year_appear,
  CAST(total_cores AS INTEGER) AS total_cores,
  CASE TRIM(segment)
    WHEN '1' THEN 'Academic'
    WHEN '3' THEN 'Government'
    WHEN '4' THEN 'Industry'
    WHEN '5' THEN 'Others'
    WHEN '6' THEN 'Research'
    WHEN '7' THEN 'Vendor'
    ELSE TRIM(segment)
  END                          AS segment,
  CAST(site_id AS INTEGER)     AS site_id,
  TRIM(site)                   AS site,
  TRIM(region)                 AS region,
  TRIM(continent)              AS continent
FROM temp.raw;

-- Fill the lookup tables with each distinct name once.
INSERT INTO continents (name) SELECT DISTINCT continent FROM clean ORDER BY continent;
INSERT INTO regions (name) SELECT DISTINCT region FROM clean ORDER BY region;
INSERT INTO segments (name) SELECT DISTINCT segment FROM clean ORDER BY segment;
INSERT INTO manufacturers (name) SELECT DISTINCT manufacturer FROM clean ORDER BY manufacturer;
INSERT INTO computers (name) SELECT DISTINCT computer FROM clean ORDER BY computer;

-- Add each country with its region and continent.
INSERT INTO countries (name, region_id, continent_id)
SELECT DISTINCT c.country, r.id, k.id
FROM clean AS c
JOIN regions AS r ON r.name = c.region
JOIN continents AS k ON k.name = c.continent
ORDER BY c.country;

-- Add each list, site and system once, keeping the ids from the source.
INSERT INTO lists (id, year, month) SELECT DISTINCT list_id, year, month FROM clean;
INSERT INTO sites (id, country_id)
SELECT DISTINCT c.site_id, k.id
FROM clean AS c
JOIN countries AS k ON k.name = c.country;
INSERT INTO systems (id) SELECT DISTINCT system_id FROM clean;

-- Add the name and segment of each site for each list.
INSERT INTO list_sites (list_id, site_id, name, segment_id)
SELECT DISTINCT c.list_id, c.site_id, c.site, s.id
FROM clean AS c
JOIN segments AS s ON s.name = c.segment;

-- Add the ranked entries, one for each source row.
INSERT INTO entries (
  list_id, rank, system_id, site_id, computer_id, manufacturer_id,
  rmax_gflops, rpeak_gflops, total_cores, year_appear
)
SELECT
  c.list_id, c.rank, c.system_id, c.site_id, p.id, m.id,
  c.rmax_gflops, c.rpeak_gflops, c.total_cores, c.year_appear
FROM clean AS c
JOIN computers AS p ON p.name = c.computer
JOIN manufacturers AS m ON m.name = c.manufacturer;

COMMIT;
```

### db/04_verify.sql

```sql
-- Any failed check breaks this constraint and stops the build.
CREATE TEMP TABLE checks (ok INTEGER NOT NULL CHECK (ok = 1));

-- The source file has 9,000 rows.
INSERT INTO checks SELECT COUNT(*) = 9000 FROM temp.raw;

-- Every source row became one entry.
INSERT INTO checks SELECT COUNT(*) = 9000 FROM entries;

-- There are 18 lists and each one has 500 systems.
INSERT INTO checks SELECT COUNT(*) = 18 FROM lists;
INSERT INTO checks
SELECT COUNT(*) = 0
FROM (SELECT list_id FROM entries GROUP BY list_id HAVING COUNT(*) <> 500);

-- No foreign key points to a missing row.
INSERT INTO checks SELECT COUNT(*) = 0 FROM pragma_foreign_key_check;

-- Joining all tables gives back every source row, with nothing lost.
INSERT INTO checks
SELECT COUNT(*) = 9000
FROM entries AS e
JOIN lists AS l ON l.id = e.list_id
JOIN systems AS y ON y.id = e.system_id
JOIN computers AS p ON p.id = e.computer_id
JOIN manufacturers AS m ON m.id = e.manufacturer_id
JOIN list_sites AS ls ON ls.list_id = e.list_id AND ls.site_id = e.site_id
JOIN segments AS s ON s.id = ls.segment_id
JOIN sites AS st ON st.id = e.site_id
JOIN countries AS c ON c.id = st.country_id
JOIN regions AS r ON r.id = c.region_id
JOIN continents AS k ON k.id = c.continent_id;

-- Collect table statistics so searches pick good indexes.
ANALYZE;
```

### app/src/queries/lists.sql

```sql
-- All published lists, newest first.
SELECT id, year, month
FROM lists
ORDER BY year DESC, month DESC;
```

### app/src/queries/summary.sql

```sql
-- Totals shown on the home page.
SELECT
  (SELECT COUNT(*) FROM lists)     AS lists,
  (SELECT COUNT(*) FROM systems)   AS systems,
  (SELECT COUNT(*) FROM sites)     AS sites,
  (SELECT COUNT(*) FROM countries) AS countries;
```

### app/src/queries/region-averages.sql

```sql
-- Average peak speed of the systems in each region, for every list or for one list.
-- Newest list first, and the fastest region first inside each list.
SELECT
  l.id,
  l.year,
  l.month,
  r.name                  AS region,
  COUNT(*)                AS systems,
  AVG(e.rpeak_gflops)     AS avg_rpeak_gflops
FROM entries AS e
JOIN lists AS l ON l.id = e.list_id
JOIN sites AS s ON s.id = e.site_id
JOIN countries AS c ON c.id = s.country_id
JOIN regions AS r ON r.id = c.region_id
WHERE @listId IS NULL OR e.list_id = @listId
GROUP BY l.id, r.id
ORDER BY l.year DESC, l.month DESC, avg_rpeak_gflops DESC;
```

### app/src/queries/continent-counts.sql

```sql
-- Number of systems on each continent in one list, largest first.
SELECT k.name AS continent, COUNT(*) AS systems
FROM entries AS e
JOIN sites AS s ON s.id = e.site_id
JOIN countries AS c ON c.id = s.country_id
JOIN continents AS k ON k.id = c.continent_id
WHERE e.list_id = @listId
GROUP BY k.id
ORDER BY systems DESC, k.name;
```

### app/src/queries/continents.sql

```sql
-- All continents for the drop-down list.
SELECT id, name
FROM continents
ORDER BY name;
```

### app/src/queries/continent-countries.sql

```sql
-- Countries of one continent, in alphabetical order.
SELECT c.name AS country, r.name AS region
FROM countries AS c
JOIN regions AS r ON r.id = c.region_id
WHERE c.continent_id = @continentId
ORDER BY c.name;
```

### app/src/queries/countries.sql

```sql
-- All countries for the drop-down list.
SELECT id, name
FROM countries
ORDER BY name;
```

### app/src/queries/segment-cores.sql

```sql
-- Total cores of each segment for one country in one list, largest first.
SELECT g.name AS segment, COUNT(*) AS systems, SUM(e.total_cores) AS total_cores
FROM entries AS e
JOIN sites AS s ON s.id = e.site_id
JOIN list_sites AS ls ON ls.list_id = e.list_id AND ls.site_id = e.site_id
JOIN segments AS g ON g.id = ls.segment_id
WHERE e.list_id = @listId AND s.country_id = @countryId
GROUP BY g.id
ORDER BY total_cores DESC, g.name;
```

### app/src/queries/rank-search.sql

```sql
-- Systems of one list with a rank inside the chosen range.
SELECT
  e.rank,
  e.system_id,
  p.name           AS computer,
  m.name           AS manufacturer,
  ls.name          AS site,
  c.name           AS country,
  e.total_cores,
  e.rmax_gflops,
  e.rpeak_gflops
FROM entries AS e
JOIN computers AS p ON p.id = e.computer_id
JOIN manufacturers AS m ON m.id = e.manufacturer_id
JOIN list_sites AS ls ON ls.list_id = e.list_id AND ls.site_id = e.site_id
JOIN sites AS s ON s.id = e.site_id
JOIN countries AS c ON c.id = s.country_id
WHERE e.list_id = @listId AND e.rank BETWEEN @min AND @max
ORDER BY e.rank;
```

### app/src/queries/system-history.sql

```sql
-- Every appearance of one system across the lists, newest first.
SELECT
  l.id,
  l.year,
  l.month,
  e.rank,
  p.name           AS computer,
  m.name           AS manufacturer,
  ls.name          AS site,
  c.name           AS country,
  e.total_cores,
  e.rmax_gflops,
  e.rpeak_gflops
FROM entries AS e
JOIN lists AS l ON l.id = e.list_id
JOIN computers AS p ON p.id = e.computer_id
JOIN manufacturers AS m ON m.id = e.manufacturer_id
JOIN list_sites AS ls ON ls.list_id = e.list_id AND ls.site_id = e.site_id
JOIN sites AS s ON s.id = e.site_id
JOIN countries AS c ON c.id = s.country_id
WHERE e.system_id = @systemId
ORDER BY l.year DESC, l.month DESC;
```

### app/src/queries/compare-new.sql

```sql
-- Systems that are in the second list but not in the first one.
SELECT b.system_id, p.name AS computer, b.rank AS new_rank
FROM entries AS b
JOIN computers AS p ON p.id = b.computer_id
WHERE b.list_id = @toId
  AND NOT EXISTS (
    SELECT 1 FROM entries AS a WHERE a.list_id = @fromId AND a.system_id = b.system_id
  )
ORDER BY b.rank;
```

### app/src/queries/compare-dropped.sql

```sql
-- Systems that are in the first list but not in the second one.
SELECT a.system_id, p.name AS computer, a.rank AS old_rank
FROM entries AS a
JOIN computers AS p ON p.id = a.computer_id
WHERE a.list_id = @fromId
  AND NOT EXISTS (
    SELECT 1 FROM entries AS b WHERE b.list_id = @toId AND b.system_id = a.system_id
  )
ORDER BY a.rank;
```

### app/src/queries/compare-moved.sql

```sql
-- Systems in both lists with a different rank. A positive change means it moved up.
SELECT
  b.system_id,
  p.name             AS computer,
  a.rank             AS old_rank,
  b.rank             AS new_rank,
  a.rank - b.rank    AS change
FROM entries AS a
JOIN entries AS b ON b.system_id = a.system_id AND b.list_id = @toId
JOIN computers AS p ON p.id = b.computer_id
WHERE a.list_id = @fromId AND a.rank <> b.rank
ORDER BY b.rank;
```

### app/src/queries/country-trend.sql

```sql
-- System count and total measured speed of one country in every list, oldest first.
-- Lists where the country has no system are kept and show zero.
SELECT
  l.id,
  l.year,
  l.month,
  COUNT(e.rank)          AS systems,
  TOTAL(e.rmax_gflops)   AS rmax_gflops
FROM lists AS l
LEFT JOIN (
  entries AS e
  JOIN sites AS s ON s.id = e.site_id AND s.country_id = @countryId
) ON e.list_id = l.id
GROUP BY l.id
ORDER BY l.year, l.month;
```

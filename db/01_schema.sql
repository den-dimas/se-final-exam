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

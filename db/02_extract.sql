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

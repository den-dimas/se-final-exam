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

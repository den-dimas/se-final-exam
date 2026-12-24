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

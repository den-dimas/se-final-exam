-- Countries of one continent, in alphabetical order.
SELECT c.name AS country, r.name AS region
FROM countries AS c
JOIN regions AS r ON r.id = c.region_id
WHERE c.continent_id = @continentId
ORDER BY c.name;

-- Number of systems on each continent in one list, largest first.
SELECT k.name AS continent, COUNT(*) AS systems
FROM entries AS e
JOIN sites AS s ON s.id = e.site_id
JOIN countries AS c ON c.id = s.country_id
JOIN continents AS k ON k.id = c.continent_id
WHERE e.list_id = @listId
GROUP BY k.id
ORDER BY systems DESC, k.name;

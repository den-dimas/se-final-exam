-- Total cores of each segment for one country in one list, largest first.
SELECT g.name AS segment, COUNT(*) AS systems, SUM(e.total_cores) AS total_cores
FROM entries AS e
JOIN sites AS s ON s.id = e.site_id
JOIN list_sites AS ls ON ls.list_id = e.list_id AND ls.site_id = e.site_id
JOIN segments AS g ON g.id = ls.segment_id
WHERE e.list_id = @listId AND s.country_id = @countryId
GROUP BY g.id
ORDER BY total_cores DESC, g.name;

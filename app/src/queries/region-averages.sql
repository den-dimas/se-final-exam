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

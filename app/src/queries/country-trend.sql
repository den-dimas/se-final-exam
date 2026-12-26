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

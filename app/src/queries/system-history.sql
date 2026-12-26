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

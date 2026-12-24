-- Totals shown on the home page.
SELECT
  (SELECT COUNT(*) FROM lists)     AS lists,
  (SELECT COUNT(*) FROM systems)   AS systems,
  (SELECT COUNT(*) FROM sites)     AS sites,
  (SELECT COUNT(*) FROM countries) AS countries;

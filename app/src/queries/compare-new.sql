-- Systems that are in the second list but not in the first one.
SELECT b.system_id, p.name AS computer, b.rank AS new_rank
FROM entries AS b
JOIN computers AS p ON p.id = b.computer_id
WHERE b.list_id = @toId
  AND NOT EXISTS (
    SELECT 1 FROM entries AS a WHERE a.list_id = @fromId AND a.system_id = b.system_id
  )
ORDER BY b.rank;

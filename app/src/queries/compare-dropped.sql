-- Systems that are in the first list but not in the second one.
SELECT a.system_id, p.name AS computer, a.rank AS old_rank
FROM entries AS a
JOIN computers AS p ON p.id = a.computer_id
WHERE a.list_id = @fromId
  AND NOT EXISTS (
    SELECT 1 FROM entries AS b WHERE b.list_id = @toId AND b.system_id = a.system_id
  )
ORDER BY a.rank;

-- Systems in both lists with a different rank. A positive change means it moved up.
SELECT
  b.system_id,
  p.name             AS computer,
  a.rank             AS old_rank,
  b.rank             AS new_rank,
  a.rank - b.rank    AS change
FROM entries AS a
JOIN entries AS b ON b.system_id = a.system_id AND b.list_id = @toId
JOIN computers AS p ON p.id = b.computer_id
WHERE a.list_id = @fromId AND a.rank <> b.rank
ORDER BY b.rank;

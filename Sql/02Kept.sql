-- What did the log say about the changes Wikipedia kept?
-- The same test is sometimes logged twice, so repeats and second measures are left out.
SELECT outcome, count(*) AS changes
FROM results
WHERE repeat IS NULL
GROUP BY outcome
ORDER BY changes DESC;

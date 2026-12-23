-- If no change made any difference, a test would still "win" 2.5% of the time.
-- And a bar strict enough for this many tests is 0.05 divided by the number of tests.
WITH n AS (SELECT count(*) AS tests FROM tests),
wins AS (
  SELECT banner, change, min(p) AS p
  FROM results
  WHERE outcome = 'better' AND (repeat IS NULL OR repeat = 'second measure')
  GROUP BY banner, change, test
)
SELECT any_value(tests)                              AS tests,
       round(any_value(tests) * 0.025, 1)            AS wins_from_luck_alone,
       round(0.05 / any_value(tests), 6)             AS strict_bar,
       count(*)                                      AS logged_wins,
       count(*) FILTER (p <= 0.05 / tests)           AS wins_past_the_strict_bar
FROM wins, n;

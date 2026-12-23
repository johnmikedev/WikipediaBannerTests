-- The new wording went live on both big banners on 18 November 2026, around 20:00 UTC.
-- Compare the average gift before it (1 to 17 November) and after it (20 to 29 November), every year since 2020.
-- 18 and 19 November are left out as the changeover. These are all of Wikipedia's gifts, emails included.
WITH days AS (
  SELECT year(date) AS year, "sum" AS dollars, donations,
         CASE WHEN strftime(date, '%m-%d') BETWEEN '11-01' AND '11-17' THEN 'before'
              WHEN strftime(date, '%m-%d') BETWEEN '11-20' AND '11-29' THEN 'after' END AS part
  FROM daily
)
SELECT year,
       round(sum(dollars) FILTER (part = 'before') / sum(donations) FILTER (part = 'before'), 2) AS before,
       round(sum(dollars) FILTER (part = 'after')  / sum(donations) FILTER (part = 'after'), 2)  AS after,
       round(100 * ((sum(dollars) FILTER (part = 'after') / sum(donations) FILTER (part = 'after'))
                  / (sum(dollars) FILTER (part = 'before') / sum(donations) FILTER (part = 'before')) - 1), 1) AS change_pct
FROM days
WHERE part IS NOT NULL
GROUP BY year
ORDER BY year;

-- How many tests did each banner get, and how many in December alone?
SELECT banner,
       count(*)                                        AS tests,
       sum(versions_tried)                             AS versions_tried,
       count(*) FILTER (started >= DATE '2026-12-01')  AS in_december
FROM tests
GROUP BY ROLLUP (banner)
ORDER BY tests DESC;

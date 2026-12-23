-- The average gift in the autumn campaign and the December campaign, for five years.
-- Only banners in the six big English-speaking countries.
WITH labelled AS (
  SELECT *,
         CASE WHEN campaign LIKE '%en6C_m%' THEN 'Mobile' ELSE 'Desktop' END AS device,
         CASE
           WHEN regexp_matches(campaign, '^C2223_en6C_(m|dsk)_FR$')              THEN '2022 autumn'
           WHEN regexp_matches(campaign, '^C2223_en6C_(m|dsk)_FR_12(09|16)$')    THEN '2022 December'
           WHEN regexp_matches(campaign, '^C2324_en6C_(m|dsk)_FR_0725$')         THEN '2023 autumn'
           WHEN regexp_matches(campaign, '^C2324_en6C_(m|dsk)_FR_1128$')         THEN '2023 December'
           WHEN regexp_matches(campaign, '^C2425_en6C_(m|dsk)_FR_0717$')         THEN '2024 autumn'
           WHEN regexp_matches(campaign, '^C2425_en6C_(m|dsk)_FR_120[25]$')      THEN '2024 December'
           WHEN regexp_matches(campaign, '^WMF_FR_C2526_en6C_(m|dsk)_0715$')     THEN '2025 autumn'
           WHEN regexp_matches(campaign, '^WMF_FR_C2526_en6C_(m|dsk)_120[12]$')  THEN '2025 December'
           WHEN regexp_matches(campaign, '^WMF_FR_FY2627_en6C_(m|dsk)_0701$')    THEN '2026 autumn'
           WHEN regexp_matches(campaign, '^WMF_FR_FY2627_en6C_(m|dsk)_1130$')    THEN '2026 December'
         END AS season
  FROM campaigns
),
added AS (
  SELECT device, season[1:4]::INT AS year, season[6:] AS part,
         sum("count") AS gifts, sum("sum") AS dollars,
         -- spread of single gifts, needed for the margin of error
         sqrt(sum("count" * (usdstd ^ 2 + avg ^ 2)) / sum("count") - (sum("sum") / sum("count")) ^ 2) AS spread
  FROM labelled
  WHERE season IS NOT NULL
  GROUP BY ALL
)
SELECT device, year,
       max(gifts)           FILTER (part = 'autumn')   AS autumn_gifts,
       max(gifts)           FILTER (part = 'December') AS december_gifts,
       round(max(dollars / gifts) FILTER (part = 'autumn'), 4)   AS autumn_average,
       round(max(dollars / gifts) FILTER (part = 'December'), 4) AS december_average,
       round(december_average - autumn_average, 4)               AS change,
       round(100 * (december_average / autumn_average - 1), 1)   AS change_pct,
       round(1.96 * sqrt(max(spread ^ 2 / gifts) FILTER (part = 'autumn')
                       + max(spread ^ 2 / gifts) FILTER (part = 'December')), 3) AS give_or_take
FROM added
GROUP BY device, year
ORDER BY device DESC, year;

"""Work the main numbers out again a second way, without the SQL or scipy."""
import csv, json, math, random, re
from pathlib import Path
from statistics import NormalDist

HERE = Path(__file__).resolve().parent.parent
N, ok = NormalDist(), []
def check(what, got, want, slack=0):
    good = abs(got - want) <= slack
    ok.append(good); print("ok  " if good else "WRONG", what, got if isinstance(got, int) else round(got, 4))

names = set(re.findall(r"B2627_\d{4,6}_en6C_\w+", (HERE / "Data/CampaignLogs.json").read_text()))
controls = {n[:-4] for n in names if n.endswith("_cnt")}
check("tests, counted by their control banners", len(controls), 269)
check("tests started in December", sum(c[6:8] == "12" for c in controls), 82)

log = (HERE / "Data/BannerLog.wikitext").read_text()
results = list(csv.DictReader(open(HERE / "Data/Results.csv")))
check("p-values in the log and in my table", len(re.findall(r"p\s?[=<]\s?[\d.]+", log)), sum(r["p"] != "" for r in results))
for r in results:
    if r["p"]:
        lift = r["lift_pct"]
        if not re.search(re.escape(lift) + r"%, ''p [=<] " + re.escape(r["p"]), log):
            print("WRONG not in the log as written:", r["change"], lift, r["p"]); ok.append(False)
once = [r for r in results if not r["repeat"]]
check("changes kept with a result", len(once), 67)
for o, n in (("better", 23), ("no clear difference", 42), ("worse", 2)):
    check(o, sum(r["outcome"] == o for r in once), n)
check("wins expected from luck", len(controls) * .025, 6.7, .05)

camp = {r["campaign"]: r for r in csv.DictReader(open(HERE / "Data/DonationsByCampaign.csv"))}
def average(*keys):
    rows = [camp[k] for k in keys]; return sum(float(r["sum"]) for r in rows) / sum(int(r["count"]) for r in rows)
a, b = average("WMF_FR_FY2627_en6C_m_0701"), average("WMF_FR_FY2627_en6C_m_1130")
check("average mobile gift, July to November", a, 14.54, .005); check("average mobile gift, December", b, 17.29, .005); check("rise in dollars", b - a, 2.75, .005)
check("rise on desktop, %", 100 * (average("WMF_FR_FY2627_en6C_dsk_1130") / average("WMF_FR_FY2627_en6C_dsk_0701") - 1), 15.4, .05)
check("2024 mobile, %", 100 * (average("C2425_en6C_m_FR_1202", "C2425_en6C_m_FR_1205") / average("C2425_en6C_m_FR_0717") - 1), 12.4, .05)

days = {r["date"]: r for r in csv.DictReader(open(HERE / "Data/DonationsByDay.csv"))}
def november(year, first, last):
    rows = [days[f"{year}-11-{d:02}"] for d in range(first, last + 1)]; return sum(float(r["sum"]) for r in rows) / sum(int(r["donations"]) for r in rows)
moves = {y: 100 * (november(y, 20, 29) / november(y, 1, 17) - 1) for y in range(2020, 2027)}
check("November 2026, before and after the 18th, %", moves.pop(2026), 13.9, .05); check("lowest of the six years before, %", min(moves.values()), -5.0, .05); check("highest, %", max(moves.values()), 7.1, .05)

# The September test: shuffle the same 481 gifts between two equal banners and see how often luck does this
random.seed(28); share, gap, far = 316240 / 633050, abs(268 / 316240 - 213 / 316810), 0
for _ in range(40000):
    left = sum(random.random() < share for _ in range(481)) if _ < 4000 else round(random.gauss(481 * share, math.sqrt(481 * share * (1 - share))))
    far += abs(left / 316240 - (481 - left) / 316810) >= gap - 1e-12
check("how often luck gives a gap that big", far / 40000, .0115, .002)

# A banner that's really 5% better, 2,000 gifts a side, tested 200,000 times
se, wins = math.sqrt(2 / 2000), []
for _ in range(200000):
    e = random.gauss(math.log(1.05), se)
    if e / se > 1.96: wins.append(e)
check("tests that spot a real 5%", len(wins) / 200000, .338, .005); check("what those winners claim, %", 100 * (math.exp(sum(wins) / len(wins)) - 1), 8.7, .1)
money = 1.382 * .86
check("money per reader after the $2.75 change, %", 100 * (money - 1), 18.9, .05)
print(sum(ok), "of", len(ok), "right"); raise SystemExit(not all(ok))

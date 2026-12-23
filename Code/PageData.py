"""Pack the numbers the page needs into docs/Data.js."""
import csv, json
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
n = json.load(open(HERE / "Outputs/Numbers.json"))
BANNERS = ["Large mobile", "Small mobile", "Large desktop", "Small desktop"]
wins = {(m["test"], m["banner"]): m for m in sorted((m for m in n["measured"] if m["outcome"] == "better"), key=lambda m: -m["p"])}
tests = []
for t in csv.DictReader(open(HERE / "Data/Tests.csv")):
    y, m, d = map(int, t["started"].split("-"))
    w = wins.get((f"{t['started']} {t['hour']} {t['code']}", t["banner"]))
    row = [t["started"][5:], (date(y, m, d) - date(2026, 7, 13)).days // 7, BANNERS.index(t["banner"]), t["kind"], t["what"], t["was"], t["now"]]
    if w:
        row.append([w["lift"], w["measure"], w["p"], int(w["below"]), int(w["p"] <= n["strict"])])
    tests.append(row)
gifts = {r["device"]: [] for r in n["sql"]["04AverageGift"]}
for r in n["sql"]["04AverageGift"]:
    gifts[r["device"]].append([r["year"], r["autumn_average"], r["december_average"], r["give_or_take"]])
days = [[r["date"][5:], round(float(r["avg"]), 2)] for r in csv.DictReader(open(HERE / "Data/DonationsByDay.csv")) if "2026-10-25" <= r["date"] <= "2026-11-29"]
data = dict(days=days, banners=BANNERS, tests=tests, gifts=gifts, example=n["example"], money=n["money"],
            measured=[[m["change"], m["banner"], m["measure"], m["lift"], m["p"], int(m["below"]), m["low"], m["high"]] for m in n["measured"]])
(HERE / "docs/Data.js").write_text("const DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(tests), "tests,", sum(len(t) > 7 for t in tests), "wins,", sum(t[7][4] for t in tests if len(t) > 7), "past the strict bar,", (HERE / "docs/Data.js").stat().st_size, "bytes")

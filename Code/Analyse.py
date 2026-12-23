"""Run the SQL, work out the statistics and write the numbers the page uses."""
import csv, json, math
from pathlib import Path
import duckdb
from scipy import stats

HERE = Path(__file__).resolve().parent.parent
db = duckdb.connect()
db.execute(f"CREATE TABLE tests AS SELECT * FROM read_csv('{HERE}/Data/Tests.csv', types={{'hour': 'VARCHAR'}})")
db.execute(f"CREATE TABLE results AS SELECT * FROM read_csv('{HERE}/Data/Results.csv', nullstr='')")
db.execute(f"CREATE TABLE campaigns AS SELECT * FROM read_csv('{HERE}/Data/DonationsByCampaign.csv')")
db.execute(f"CREATE TABLE daily AS SELECT * FROM read_csv('{HERE}/Data/DonationsByDay.csv')")
answers, printed = {}, []
for f in sorted((HERE / "Sql").glob("*.sql")):
    out = db.sql(f.read_text())
    answers[f.stem] = [dict(zip(out.columns, r)) for r in out.fetchall()]
    printed.append(f"{f.name}\n{out}")

# One test by hand. Small desktop banner, 14 September, a rewrite suggested by an editor.
# Wikipedia published the counts: gifts, then how many times the banner was shown.
old, old_views, new, new_views = 268, 316_240, 213, 316_810
a, b = old / old_views, new / new_views
both = (old + new) / (old_views + new_views)
z = (b - a) / math.sqrt(both * (1 - both) * (1 / old_views + 1 / new_views))
p = 2 * stats.norm.sf(abs(z))
log_change, wobble = math.log(b / a), math.sqrt(1 / old - 1 / old_views + 1 / new - 1 / new_views)
pct = lambda x: 100 * (math.exp(x) - 1)
example = dict(old=old, old_views=old_views, new=new, new_views=new_views, old_rate=100 * a, new_rate=100 * b,
               change=pct(log_change), low=pct(log_change - 1.96 * wobble), high=pct(log_change + 1.96 * wobble), z=z, p=p)

# The log gives a change and a p-value. Working backwards gives the range around the change.
def spread(change_pct, p):
    return abs(math.log(1 + change_pct / 100)) / stats.norm.isf(p / 2)
measured = []
for r in db.sql("SELECT * FROM results WHERE p IS NOT NULL").fetchall():
    r = dict(zip([c[0] for c in db.sql("SELECT * FROM results LIMIT 0").description], r))
    s, c = spread(r["lift_pct"], r["p"]), math.log(1 + r["lift_pct"] / 100)
    measured.append(dict(logged=str(r["logged"]), banner=r["banner"], change=r["change"], measure=r["measure"], lift=r["lift_pct"],
                         p=r["p"], below=bool(r["p_is_below"]), low=round(pct(c - 1.96 * s), 1), high=round(pct(c + 1.96 * s), 1),
                         outcome=r["outcome"], test=r["test"]))
strict = 0.05 / len(db.sql("SELECT 1 FROM tests").fetchall())
rates = sorted(2 / spread(m["lift"], m["p"]) ** 2 for m in measured if m["measure"] == "Donation rate" and not m["below"])
typical = rates[len(rates) // 2]

# The $2.75 change: fewer gifts, bigger gifts. What does it do to the money?
fewer, bigger = math.log(0.86), math.log(1.382)
s_fewer = spread(-14, 0.0002)
gifts_a_side = 2 / s_fewer ** 2
mobile = [r for r in csv.DictReader(open(HERE / "Data/DonationsByCampaign.csv")) if r["campaign"] == "WMF_FR_FY2627_en6C_m_0701"][0]
s_bigger = math.sqrt(2) * float(mobile["usdstd"]) / float(mobile["avg"]) / math.sqrt(gifts_a_side)
s_money = math.hypot(s_fewer, s_bigger)
money = dict(change=pct(fewer + bigger), low=pct(fewer + bigger - 1.96 * s_money), high=pct(fewer + bigger + 1.96 * s_money),
             gifts_a_side=gifts_a_side, p_average_gift=2 * stats.norm.sf(bigger / s_bigger))

# Why winners look too good: a change that's really worth 5%, tested on 2,000 gifts a side.
def winners(true_pct, gifts):
    t, s = math.log(1 + true_pct / 100), math.sqrt(2 / gifts)
    k = 1.96 - t / s
    chance = stats.norm.sf(k)
    return dict(true=true_pct, gifts=gifts, chance_of_winning=100 * chance, average_winner=pct(t + s * stats.norm.pdf(k) / chance))
bigger_than_true = winners(5, 2000)

out = dict(sql=answers, example=example, strict=strict, typical_gifts=typical, money=money, winners=bigger_than_true, measured=measured)
(HERE / "Outputs/Numbers.json").write_text(json.dumps(out, indent=1, default=str))
text = "\n".join(printed) + "\n" + "\n".join(f"{k}: {json.dumps(v, default=str)}" for k, v in out.items() if k not in ("sql", "measured"))
(HERE / "Outputs/Numbers.txt").write_text(text + "\n")
if __name__ == "__main__":
    print(text)

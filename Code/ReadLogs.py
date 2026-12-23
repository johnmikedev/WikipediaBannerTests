"""Turn Wikipedia's public campaign logs into a list of banner tests.

Every banner name says what it is. B2627_100816_en6C_m_p1_lg_hdr_333 is a
2026-27 banner that started on 8 October at 16:00 UTC, for the six big
English-speaking countries, on mobile (m), large (lg), testing a headline
(hdr), version 333. The one ending in cnt is the control.
"""
import csv, json, re
from collections import OrderedDict, Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
logs = json.load(open(HERE / "Data/CampaignLogs.json"))

NAME = re.compile(r"^B2627_(\d{4})(\d{2})?_en6C_(m|dsk)_(p1_lg|p2_sm)_([a-z]+)_(.+)$")
KIND = {"txt": "Wording", "hdr": "Headline", "fix": "Small fix", "dsn": "Design", "bkg": "Background colour",
        "acr": "Suggested amount", "amt": "Suggested amount", "frm": "Donation form", "cvt": "Monthly or yearly gifts",
        "frq": "Monthly or yearly gifts", "cad": "Monthly or yearly gifts", "cta": "Button", "pwk": "Other",
        "twn": "Other"}

tests, seen, odd = OrderedDict(), set(), []
for campaign, entries in logs["logs"]:
    for e in entries:
        for name in (e["a"] or {}):
            if name in seen:
                continue
            seen.add(name)
            m = NAME.match(name)
            if not m:
                odd.append(name)
                continue
            day, hour, dev, size, kind, version = m.groups()
            key = (day, hour or "", dev, size, kind)
            tests.setdefault(key, []).append(version)

rows, twins, alone = [], 0, []
for (day, hour, dev, size, kind), versions in tests.items():
    versions = sorted(set(versions))
    if set(versions) <= {"twin1", "twin2"}:
        twins += 1
        continue
    changed = [v for v in versions if v != "cnt"]
    if "cnt" not in versions or not changed:
        alone.append((day, hour, dev, size, kind, versions))
        continue
    rows.append(dict(started=f"2026-{day[:2]}-{day[2:]}", hour=hour,
                     banner=("Large " if size == "p1_lg" else "Small ") + ("mobile" if dev == "m" else "desktop"),
                     kind=KIND[kind], code=kind, versions_tried=len(changed), versions=" ".join(changed)))
rows.sort(key=lambda r: (r["started"], r["hour"], r["banner"]))
with open(HERE / "Data/Tests.csv", "w", newline="") as f:
    w = csv.DictWriter(f, rows[0].keys()); w.writeheader(); w.writerows(rows)

if __name__ == "__main__":
    print(len(seen), "banner names;", len(rows), "tests;", sum(r["versions_tried"] for r in rows), "versions tried;", twins, "times it ran two identical twins")
    print("not matched:", odd); print("no control:", alone)
    print(Counter(r["banner"] for r in rows)); print(Counter(r["kind"] for r in rows)); print(Counter(r["code"] for r in rows))
    print(Counter(r["started"][:7] for r in rows)); print(rows[0], rows[-1])

"""Say in a few plain words what each test changed, by comparing the two banner texts."""
import csv, difflib, json, re
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
changes = json.load(open(HERE / "Data/BannerChanges.json"))
FILL = {"%amount%": "$2.75", "%weekday%": "[day]", "%date%": "[date]", "%country%": "[country]", "%in-country%": "in [country]", "%average%": "[average]"}

# Tests where the wording stays the same, so the banner's own name has to say it
NAMED = {
    "bgColorAqua": "Three background colours: aqua, peach and rose", "randomColour": "A random background colour each time", "randomizedBG": "A random background colour each time",
    "bgColorPeach": "Three background colours: aqua, peach and rose", "limePale": "Pale lime background", "Amber": "Three background colours: amber, pine and plum",
    "burgundyBG": "Three background colours: burgundy, chocolate and teal", "aquaSplashBg": "Aqua background",
    "freqFirst": "Pick how often before how much", "FrequencyFirstStepTwo": "How often to give comes first", "freqFirstV2": "How often to give comes first", "recurringFirst": "Monthly gifts listed first",
    "dialogForm": "Donation form in a pop-up", "dialogForm_7amt": "Donation form in a pop-up", "matchaDialog": "Donation form in a green pop-up", "matchaDialogv2": "A new style for the pop-up",
    "dialogPeach": "Pop-up in peach", "dialogPeachLighter": "Pop-up in lighter peach", "colorDialog": "Pop-up in the banner's colour",
    "jimmage": "A new photo beside the appeal", "sheetalImage": "A new photo beside the appeal", "ericaImage": "A new photo beside the appeal", "graphicImage": "A drawing in place of the photo", "imageInBanner": "A photo inside the banner",
    "designSystem": "Restyled to match Wikipedia", "designSystemUpdate": "Restyled to match Wikipedia", "designSystemMatch": "Restyled to match Wikipedia", "designSystemFonts": "Wikipedia's own fonts",
    "monthlyPitchVariant": "A nudge towards monthly gifts", "prePaymentMCUpdate": "Reworded offer to give monthly", "annualConvert": "An offer to give yearly", "initialMonthly": "Monthly gift offered in the first step",
    "preferredAmount": "One amount marked as preferred", "amount3Ask": "Asks for the third amount", "13anchorAmt": "Suggested amount raised to $13", "750Anchor": "Suggested amount raised to $7.50", "5anchorDbl25": "Suggested amount raised to $5",
    "10anchor": "Suggested amount raised to $10", "25softer": "Softer wording around $25", "325amount1": "Suggested amount raised to $3.25", "325Anchor": "Suggested amount raised to $3.25", "amt1Is5": "Smallest amount raised to $5",
    "annualDiffAmounts": "Different amounts for yearly gifts", "NoAmount1": "Smallest amount taken off the form", "removeAnchors": "Fewer mentions of $2.75", "removeAnchor": "Fewer mentions of $2.75",
    "swapButton": "The two buttons swapped", "flipButtons": "Button says \"Donate now\" instead of $2.75", "removeButton": "The $2.75 button taken out", "moveSmallPrint": "Small print taken out",
    "animateHandwriting": "Handwriting that draws itself", "formIconHeart": "A heart on the $25 button", "giftEmojiButton": "A gift in place of the heart", "pinkMini": "Pink mini banner", "combo": "A combined change, not explained in its name",
}
HEADLINES = {("09-22", "Large mobile"): ("Wikipedia still can't be sold.", "The internet's changing."), ("09-22", "Large desktop"): ("We owe you an explanation.", "The internet's changing."),
             ("09-23", "Large desktop"): ("We owe you an explanation.", "The internet's changing."), ("10-08", "Large desktop"): ("The internet's changing.", "The internet is changing."),
             ("10-09", "Large mobile"): ("The internet's changing.", "The internet is changing."), ("10-13", "Large desktop"): ("The internet is changing.", "The internet is still changing."),
             ("10-13", "Large mobile"): ("The internet is changing.", "The internet is still changing.")}

def tidy(s):
    for k, v in FILL.items():
        s = s.replace(k, v)
    s = re.sub(r"\{\{\{.*?\}\}\}|%[\w-]+%", "", s).replace("—", ", ").replace("–", ", ").replace("“", '"').replace("”", '"').replace("’", "'")
    return re.sub(r"\s+", " ", s).replace(" ,", ",").strip(" ,")

def short(s, n=13):
    w = s.split()
    return s.rstrip(" ,;:") if len(w) <= n else " ".join(w[:n]).rstrip(",.;:") + "..."

def wording(v):
    """The biggest single change of words between the old text and the new one."""
    old, new = [tidy(x) for x in v["gone"]], [tidy(x) for x in v["new"]]
    old, new = [x for x in old if x], [x for x in new if x]
    pairs, used = [], set()
    for a in old:
        r, b = max(((difflib.SequenceMatcher(None, a.split(), b.split(), autojunk=False).ratio(), b) for b in new if b not in used), default=(0, ""))
        if r > .35:
            used.add(b)
            A, B = a.split(), b.split()
            for op, i, j, k, l in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
                if op != "equal":
                    # a few words either side, so a one-word change still makes sense
                    pad = 2 if max(j - i, l - k) < 4 else 0
                    pairs.append((" ".join(A[max(0, i - pad):j + pad]) if j > i or pad else "", " ".join(B[max(0, k - pad):l + pad]) if l > k or pad else ""))
        else:
            pairs.append((a, ""))
    pairs += [("", b) for b in new if b not in used]
    if not pairs:
        return None
    if len(pairs) >= 2 and pairs[0][1] == "" and pairs[-1][0] == "" and len(old) == 1:
        pairs = [(pairs[0][0], pairs[-1][1])]
    return max(pairs, key=lambda p: len(p[0]) + len(p[1]))

rows = list(csv.DictReader(open(HERE / "Data/Tests.csv")))
for r in rows:
    day = r["started"][5:]
    dev, size = ("m" if "mobile" in r["banner"] else "dsk"), ("p1_lg" if "Large" in r["banner"] else "p2_sm")
    v = changes[f"B2627_{day.replace('-', '')}{r['hour']}_en6C_{dev}_{size}_{r['code']}"]
    first = r["versions"].split()[0]
    was = now = what = ""
    if (day, r["banner"]) in HEADLINES and r["code"] == "hdr":
        was, now = HEADLINES[(day, r["banner"])]
    elif first in NAMED:
        what = NAMED[first]
    else:
        w = wording(v[first])
        if w:
            was, now = short(w[0]), short(w[1])
        else:
            what = "A small change to the headline"
    r.update(what=what, was=was, now=now)
with open(HERE / "Data/Tests.csv", "w", newline="") as f:
    w = csv.DictWriter(f, rows[0].keys()); w.writeheader(); w.writerows(rows)

if __name__ == "__main__":
    for r in rows:
        print(r["started"][5:], r["banner"][0] + r["banner"].split()[1][0], r["code"], r["what"] or f"{r['was']} >> {r['now']}")

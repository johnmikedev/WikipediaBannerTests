# 269 ways to ask for money

If you opened Wikipedia this month, you probably saw the banner asking for money. That banner is tested all year. Some readers get the usual one, some get a changed one, and whichever brings in more stays up.

Wikipedia publishes the changes it keeps, and its campaign logs are public too. In this project I put the two together and checked how many of the wins hold up. It covers the English banners in six countries (US, UK, Canada, Australia, New Zealand, Ireland) from 15 July to 23 December 2026.

The page: https://johnmikedev.github.io/WikipediaBannerTests/

![The old wording asks for $2.75 and the average gift was $14.54. The new one says donate and it was $17.29](docs/Cover.jpg)

## Data

- [Banner log](https://en.wikipedia.org/wiki/Wikipedia:Fundraising/Fundraising_Hub/Banner_log): what was kept, with the lift and p-value where there was a clear result
- [Campaign logs](https://meta.wikimedia.org/wiki/Special:CentralNoticeLogs): the name of every banner that ran. The name has the date, the screen and what was being tried
- [Donation files](https://frdata.wikimedia.org/): gifts per day and per campaign
- The text of each banner, also on Meta-Wiki

Collected on 24 December 2026. Banner wording is CC BY-SA 4.0.

## Tools

SQL (DuckDB), Python, and plain JavaScript for the page.

## Process

830 banner names go in and 269 tests come out. A test is a control banner plus whatever ran against it. `Code/Labels.py` then compares the two texts to say what changed, because a name like `txt_351` doesn't tell you much.

The banner log is written for people to read, so its results are typed out in `Data/Results.csv`. `Code/Check.py` looks every one of them up in the original again.

Each query in `Sql/` answers one question.

## Findings

269 tests, 23 clear wins. The log also has 42 changes that made no clear difference. Two did worse and stayed anyway.

About 7 of those wins could be luck. A useless change still wins 1 time in 40, and 269 / 40 is just under 7. With a stricter bar (0.05 divided by 269) six are left. Three of the six took $2.75 out of something, two are the headline "The internet's changing.", and one is a heart on the $25 button.

![Every test stacked by the week it started. The clear wins are pink](Outputs/Wall.jpg)

My favourite is an apostrophe. Changing "internet's" to "internet is" brought in 6% more gifts on the large mobile banner. It was tried on the other three banners as well and did nothing you could measure.

The big one is $2.75. On the large mobile banner, taking that number out of the message meant 14% fewer gifts, but the gifts were 38% bigger. That works out at about 19% more money, although the range on that is huge (almost nothing up to 41%).

So does it show up in real donations? The average mobile gift was $14.54 in the July to November campaign and $17.29 in December. A rise of $2.75.

![Average mobile gift before and during the December campaign, 2022 to 2026](Outputs/Money.jpg)

The timing fits too. The new wording went live on 18 November. The average of all gifts went from $18.45 (1 to 17 November) to $21.01 (20 to 29 November), up 14%. Over the same days in the six years before, it moved between -5% and +7%.

## What I'm not sure about

- How much of the rise is the wording. In December 2024 the average went up 12% without it, and I don't know why.
- In December 2026 about 30% of readers were shown banners. In the summer it was 8%. Different readers might give different amounts.
- The smallest amount on the form went from $2.75 to $3.25 around the same time.
- $2.75 stayed on the little follow-up banner for a while, so it never fully went away.
- Which of the 23 wins are the lucky ones. Nobody can tell from this data.

Most tests have no published result, because the log only covers what was kept. I matched the wins to their tests by hand. Where the log says p < 0.0001 my range is too wide.

A designer who worked on these banners from 2019 to 2023 [says 13.4% of tests were wins](https://sadok.mx/projects/wikipedia-banners/). I get 23 out of 269, about 9%, so some wins may be missing from the log.

## Files

- `Data/` everything collected, plus the tables made from it
- `Sql/` five queries
- `Code/` collecting, labelling, statistics, checks
- `Outputs/Numbers.txt` all the results in one place
- `docs/` the page

`./Run.sh` rebuilds it all.

I have no link to Wikipedia or the Wikimedia Foundation.

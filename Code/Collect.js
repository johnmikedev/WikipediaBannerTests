// Paste this into the browser console on any page of meta.wikimedia.org.
// It reads public pages only and offers three files to save.
// The two money files are from https://frdata.wikimedia.org/. DonationsByCampaign.csv is campaign-vs-amount.csv
// cut down to the "sitenotice" rows with en6C in the name. DonationsByDay.csv is donationdata-vs-day.csv from 2020 on.

const CAMPAIGNS = ["WMF_FR_FY2627_en6C_m_0701", "WMF_FR_FY2627_en6C_dsk_0701", "WMF_FR_FY2627_en6C_m_1130", "WMF_FR_FY2627_en6C_dsk_1130"];
const ask = async (host, params) => (await fetch(`https://${host}/w/api.php?origin=*`, { method: "POST", body: new URLSearchParams({ format: "json", formatversion: 2, ...params }) })).json();

// 1. Every change made to the four campaigns, newest first
async function campaignLogs() {
  const logs = [];
  for (const campaign of CAMPAIGNS) {
    const entries = [];
    for (let offset = 0; ; offset += 50) {
      const page = (await ask("meta.wikimedia.org", { action: "query", list: "centralnoticelogs", campaign, limit: 50, offset })).query.centralnoticelogs.logs;
      entries.push(...page.map(e => ({ a: e.added?.banners ?? null, r: e.removed?.banners ? Object.keys(e.removed.banners) : null })));
      if (page.length < 50) break;
    }
    logs.push([campaign, entries]);
  }
  return { fetched: new Date().toISOString(), logs };
}

// 2. The log of changes Wikipedia kept
const bannerLog = async () => (await ask("en.wikipedia.org", { action: "parse", page: "Wikipedia:Fundraising/Fundraising Hub/Banner log", prop: "wikitext" })).parse.wikitext;

// 3. What each test changed: the lines in one banner that aren't in the other
const BLOCK = /^(P|DIV|H1|H2|H3|H4|LI|UL|LABEL|BUTTON|FORM|FIELDSET)$/;
function lines(source) {
  const page = new DOMParser().parseFromString(source.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi, ""), "text/html");
  return [...new Set([...page.querySelectorAll("p,h1,h2,h3,h4,button,label,li,div,span,a")]
    .filter(e => ![...e.children].some(c => BLOCK.test(c.tagName)))
    .map(e => e.textContent.replace(/\s+/g, " ").trim()).filter(Boolean))];
}
async function bannerChanges(logs) {
  const names = [...new Set(logs.logs.flatMap(([, es]) => es.flatMap(e => Object.keys(e.a ?? {}))))].filter(n => n.startsWith("B2627_") && !/twin[12]$/.test(n));
  const tests = {}, changes = {};
  for (let i = 0; i < names.length; i += 16) {
    const titles = names.slice(i, i + 16).map(n => "MediaWiki:Centralnotice-template-" + n).join("|");
    for (const p of (await ask("meta.wikimedia.org", { action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles })).query.pages) {
      const [, test, version] = p.title.replace(/ /g, "_").match(/template-(B2627_\d{4,6}_en6C_(?:m|dsk)_p[12]_(?:lg|sm)_[a-z]+)_(.+)$/);
      (tests[test] ??= {})[version] = lines(p.revisions[0].slots.main.content);
    }
    await new Promise(done => setTimeout(done, 300)); // be kind to the server
  }
  for (const [test, { cnt, ...others }] of Object.entries(tests)) {
    changes[test] = {};
    for (const [version, text] of Object.entries(others)) changes[test][version] = { gone: cnt.filter(s => !text.includes(s)).slice(0, 8), new: text.filter(s => !cnt.includes(s)).slice(0, 8) };
  }
  return changes;
}

function save(name, text) {
  const link = Object.assign(document.createElement("a"), { download: name, href: URL.createObjectURL(new Blob([text])) });
  link.click();
}
async function collect() {
  const logs = await campaignLogs(), changes = await bannerChanges(logs);
  return { "CampaignLogs.json": JSON.stringify(logs), "BannerLog.wikitext": await bannerLog(), "BannerChanges.json": JSON.stringify(changes) };
}
// collect().then(files => Object.entries(files).forEach(([name, text]) => save(name, text)));
